import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {findReusableModelFile,verifyModelFile} from './harness/packages/core/src/model/model-files.js'
const root = path.dirname(fileURLToPath(import.meta.url))
const meta = JSON.parse(fs.readFileSync(path.join(root,'weights-metadata.json')))
export const model = meta.id, revision = meta.sha
export const options = meta.siblings.filter(r=>r.rfilename.endsWith('.gguf')).map(r=>({name:r.rfilename,path:r.rfilename,size:r.size,sha256:r.lfs.sha256}))
export async function locate(definition) {
  const match = await findReusableModelFile({repository:model,definition,home:os.homedir(),env:process.env})
  if (match) {
    const actual=fs.realpathSync(match)
    await verifyModelFile(actual,definition)
    return actual
  }
  return null
}
if (import.meta.main) {
  const weights=[]
  for (const definition of options) weights.push({...definition,verified_in_cache:!!(await locate(definition))})
  const disk=fs.statfsSync(root)
  console.log(JSON.stringify({utc:new Date().toISOString(),host:os.platform(),cpu:os.arch(),node:process.version,total_ram:os.totalmem(),free_disk:disk.bavail*disk.bsize,model,revision,weights},null,2))
}
