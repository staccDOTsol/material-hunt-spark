import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {deliverableProblem} from './harness/packages/core/src/policy/delivery-check.js'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const harness = 'c0a82c0daec68be692b8feb52cf0c1d5a4240a30'
if (existsSync('harness/.git')) {
  assert.equal(execFileSync('git',['-C','harness','rev-parse','HEAD'],{encoding:'utf8'}).trim(),harness)
  assert.equal(execFileSync('git',['-C','harness','status','--porcelain'],{encoding:'utf8'}).trim(),'')
}
for(const line of readFileSync('HARNESS.sha256','utf8').trim().split('\n')){
  const [digest,name]=line.split('  ')
  assert.equal(sha(readFileSync(name)),digest)
}
const sourceName='met-2026-12-28T063545.json'
const source=readFileSync(sourceName)
assert.equal(sha(source),'9a013aef64c582faeec672d21c578130b711ee38fb8583b9db9147b031683e66')
const {records}=JSON.parse(source)
assert.equal(records.length,24)
assert.equal(new Set(records.map(x=>x.id)).size,records.length)
for(const r of records){
  assert.equal(r.url,'https://www.metmuseum.org/art/collection/search/'+r.id)
  assert.equal(r.source,'https://collectionapi.metmuseum.org/public/collection/v1/objects/'+r.id)
  assert(r.title.trim() && r.medium.trim())
}
const prompts={
  OIL:'Look at the edges of a leaf, a roof or a fruit. Where has the painter softened an edge? Where is it sharp?',
  METAL:'Find the smallest raised detail on each object. Which would you notice first if you turned the object in your hand?',
  CERAMIC:'Trace the pattern with a finger in the air. Does each line seem cut into the surface or painted onto it? Check the museum label.',
  STONE:'What shapes suggest the tools used to carve these surfaces?',
  WOOD:'Follow the grain. Does it support the shape of the object or cut across it?',
  TEXTILE:'Which pattern repeats? Count the smallest repeating unit you can see.'
}
function assess(s){
  if(/\bor\b/i.test(s))return ['REVIEW','The identification is uncertain.']
  if(/transferred/i.test(s))return ['REVIEW','The support changed. Check the history.']
  if(/^Oil on (canvas|oak|panel)$/i.test(s))return ['OIL','Oil is the process. The support may differ.']
  if(/^(Porcelain|Stoneware)\b/i.test(s))return ['CERAMIC','The ceramic body carries a surface treatment.']
  if(/^(Gold|Bronze|Silver|Iron|Copper)$/i.test(s))return ['METAL','Single metal.']
  if(/^(Oak|Boxwood|Wood|Cypress)$/i.test(s))return ['WOOD','Single wood.']
  if(/^(Aeolian sandstone|Sandstone|Limestone|Marble)$/i.test(s))return ['STONE','Single stone.']
  if(/^(Cotton|Wool|Silk|Linen)$/i.test(s))return ['TEXTILE','Single fiber.']
  if(/,|\band\b/i.test(s))return ['REVIEW','Multiple components or surface treatments.']
  return ['REVIEW','Outside the workshop list.']
}
const mode=process.argv[2]
assert(['prep','spark'].includes(mode),'Choose prep or spark')
const live=mode==='spark'
const output=live?'inference':'prep'
if(live&&existsSync(output+'/inference.json'))throw Error('An inference run exists. Preserve the record and do not repeat it.')
const started=performance.now()
const run=live?await (await import('./spark.mjs')).infer(records,[...Object.keys(prompts),'REVIEW']):null
const rows=records.map((r,i)=>{
  let [group,note]=assess(r.medium)
  if(live){
    const trial=run.outputs[i]
    assert.equal(r.id,trial.id)
    if(trial.label!==group){
      group='REVIEW'
      note=(trial.label?'Spark and the medium check disagree. ':'No valid Spark label. ')+note
    }
  }
  return {...r,group,note}
})
for(const id of [446081,469960])assert.equal(rows.find(x=>x.id===id).group,'REVIEW')
const link=r=>'['+r.title.replace(/([\[\]\\])/g,'\\$1')+']('+r.url+')'
const accepted=rows.filter(x=>x.group!=='REVIEW')
const holds=rows.filter(x=>x.group==='REVIEW')
const pairs=Object.entries(prompts).map(([k,question])=>({k,question,items:accepted.filter(x=>x.group===k).slice(0,2)})).filter(p=>p.items.length===2)
const lesson=['# Material Hunt','',pairs.length+' pairs · '+pairs.length*2+' works · The Metropolitan Museum of Art','',
 'Open both objects in each pair. Look closely before reading the museum label. Record one shared feature and one difference. Then check your prediction.','']
const key=['# Material Hunt · Teacher key','',accepted.length+' objects available · '+holds.length+' for review · '+pairs.length+' pairs','',live?'Local Spark suggestions checked against the catalogue medium.':'Catalogue preparation only. No model predictions.','',
 'The first two works in each question form a pair. Use the remaining approved objects as swaps. Review the museum pages before teaching.','']
let num=0
for(const p of pairs){
  const heading='## '+(++num)+' · '+p.items.map(x=>x.id).join(' + ')
  lesson.push(heading,'',p.items.map(link).join(' and '),'',p.question,'')
  key.push(heading+' · '+p.k,'')
  for(const r of p.items) key.push('- '+link(r)+' — '+r.medium)
  key.push('')
}
const used=new Set(pairs.flatMap(p=>p.items.map(x=>x.id)))
key.push('## Reserve objects','')
for(const r of accepted.filter(x=>!used.has(x.id)))key.push('- '+r.group+' · '+link(r)+' — '+r.medium)
key.push('','## Teacher review','')
for(const r of holds)key.push('- '+link(r)+' — '+r.medium+' · '+r.note)
const credit='[The Met Open Access](https://github.com/metmuseum/openaccess) · CC0 collection facts · Independent activity · No museum endorsement.'
for(const doc of [key,lesson])doc.push('',credit,'')
mkdirSync(output,{recursive:true})
const write=(name,data)=>writeFileSync(output+'/'+name,data)
if(live)write('inference.json',JSON.stringify(run,null,2)+'\n')
if(pairs.length<2)throw Error('Insufficient confirmed pairs for hand-in')
const summary={mode,harness,source_sha256:sha(source),records:rows.length,accepted:accepted.length,review:holds.length,pairs:pairs.length,comparisons:pairs.map(x=>x.items.map(y=>y.id)),checks:[],utc:new Date().toISOString()}
if(live)Object.assign(summary,{agreement:run.outputs.filter((x,i)=>x.label===assess(records[i].medium)[0]).length,no_valid_label:run.outputs.filter(x=>!x.label).length})
for(const [name,parts] of [['hunt.md',lesson],['teacher.md',key]]){
  const path=output+'/'+name
  write(name,parts.join('\n'))
  const problem=deliverableProblem(path)
  assert.equal(problem,null)
  const text=readFileSync(path,'utf8')
  for(const r of rows){
    assert.equal(text.split(']('+r.url+')').length-1,name==='teacher.md'||used.has(r.id)?1:0)
    if(name==='teacher.md')assert(text.includes(link(r)+' — '+r.medium))
  }
  summary.checks.push({name,sha256:sha(text),bytes:Buffer.byteLength(text),harness_delivery:'passed'})
}
summary.elapsed_ms=Number((performance.now()-started).toFixed(3))
write('checks.json',JSON.stringify(summary,null,2)+'\n')
console.log(JSON.stringify(summary,null,2))
