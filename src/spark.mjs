/** No downloader, external endpoint, or remote inference. Use only locally verified weights. */
import {spawn,spawnSync} from 'node:child_process'
import {randomInt} from 'node:crypto'
import {once} from 'node:events'
import {realpathSync} from 'node:fs'
import {getPriority} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
import {options,locate,model,revision} from './cache.mjs'
import {verifyModelFile} from './harness/packages/core/src/model/model-files.js'
import {createEdgeModelGateway} from './harness/packages/core/src/model/edge-model-gateway.js'

export async function infer(records,labels){
  const nodeNice=getPriority(process.pid)
  if(process.platform==='darwin'&&nodeNice<3)throw Error('Start under nice -n 3 on this Mac')
  const target=options.find(w=>w.name.endsWith('Q4_K_M.gguf'))
  const file=process.env.SPARK_Q4_FILE?realpathSync(process.env.SPARK_Q4_FILE):await locate(target)
  if(!file) throw Error('No verified Spark-X2.6 Q4 weights. Stop before any first download and obtain approval for '+target.size+' bytes.')
  if(process.env.SPARK_Q4_FILE)await verifyModelFile(file,target)
  const versionCheck=spawnSync('llama-server',['--version'],{encoding:'utf8'})
  const version=(versionCheck.stdout??'')+(versionCheck.stderr??'')
  if(versionCheck.status!==0||!version.trim())throw Error('llama-server could not report its version')
  const port=randomInt(30000,60000)
  const args=['--alias',model,'--offline','--no-webui','--host','127.0.0.1','--port',String(port),
    '--ctx-size','2048','--threads','1','--threads-batch','1','--device','none','--n-gpu-layers','0',
    '--no-op-offload','--no-kv-offload',
    '--threads-http','1','--poll','0','--poll-batch','0','--cache-ram','0','--parallel','1',
    '--jinja','--reasoning','off','--no-warmup']
  const threadLimits={OMP_NUM_THREADS:'1',VECLIB_MAXIMUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1'}
  if(process.platform==='darwin'){
    const pressure=spawnSync('sysctl',['-n','kern.memorystatus_vm_pressure_level'],{encoding:'utf8'})
    if(pressure.status!==0||pressure.stdout.trim()!=='1')throw Error('Hold for normal memory pressure before model load')
  }
  const runtime=spawn('llama-server',['--model',file,...args],{stdio:['ignore','ignore','inherit'],env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,...threadLimits}})
  const started=Date.now()
  const endpoint='http://127.0.0.1:'+port
  const question='Choose a workshop from '+labels.join(', ')+'. Use OIL for oil paintings on a simple support, CERAMIC for fired pottery including glazed wares, and METAL, WOOD, STONE or TEXTILE for a single clear material. Use REVIEW for ambiguous, changed, mixed or other media. Use the medium over the title. Return one uppercase label, without explanation.'
  const settings={temperature:0,seed:42,max_tokens:32,stream:false,reasoning_effort:'none',chat_template_kwargs:{enable_thinking:false}}
  let gateway
  const outputs=[]
  try{
    if(!runtime.pid)throw Error('Local runtime did not start')
    const serverNice=getPriority(runtime.pid)
    console.error('Priority check',JSON.stringify({nodeNice,serverNice}))
    if(process.platform==='darwin'&&serverNice<3)throw Error('Runtime priority was not lowered')
    for(;;){
      if(runtime.exitCode!==null||runtime.signalCode)throw Error('Local runtime stopped before loading the model')
      if(Date.now()-started>90000)throw Error('Loading timed out')
      try{
        const check=await fetch(endpoint+'/v1/models',{signal:AbortSignal.timeout(1800)})
        if(check.ok && (await check.json()).data?.some(x=>x.id===model))break
      }catch{ /* local model is still loading */ }
      await delay(500)
    }
    gateway=await createEdgeModelGateway({profile:{baseUrl:endpoint+'/v1'}})
    for(const {id,title,medium} of records){
      if(runtime.exitCode!==null||runtime.signalCode)throw Error('Local runtime stopped')
      if(process.platform==='darwin'&&getPriority(runtime.pid)<3)throw Error('Runtime scheduling priority changed')
      const start=Date.now()
      const messages=[{role:'system',content:question},{role:'user',content:JSON.stringify({title,medium})}]
      try{
        const r=await fetch(gateway.profile.baseUrl+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+gateway.providerKey},signal:AbortSignal.timeout(45000),body:JSON.stringify({model,...settings,messages})})
        if(!r.ok){
          const diagnostic=(await r.json().catch(()=>null))?.error?.message
          throw Error('Local request status '+r.status+' '+(diagnostic||'').slice(0,250))
        }
        const result=await r.json()
        const c=result.choices?.[0]
        const answer=c?.message?.content?.trim()??''
        const label=c?.finish_reason==='stop'&&labels.includes(answer)?answer:null
        outputs.push({id,label,answer,stop:c?.finish_reason,usage:result.usage,ms:Date.now()-start,response_model:result.model})
      }catch(err){
        if(err.name!=='TimeoutError')throw err
        outputs.push({id,label:null,stop:'timeout',ms:Date.now()-start})
      }
      const {label,stop,ms}=outputs.at(-1)
      console.error('Spark result',JSON.stringify({id,label,stop,ms}))
    }
    return {model,revision,gguf:target,server:version.trim(),args,priority:{nodeNice,serverNice},threadLimits,question,settings,elapsed_ms:Date.now()-started,outputs}
  }finally{
    if(gateway)await gateway.close()
    if(runtime.exitCode===null&&!runtime.signalCode){
      const exit=once(runtime,'exit')
      runtime.kill('SIGTERM')
      await exit
    }
  }
}
