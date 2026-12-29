import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const expected='tbZNuJrLwGUp3zshBtdy4W+ORxZuIh8a5ilyIEQDC5rY1f3U20JMry0Ll3WBzU58EZKsEuJFXhb5gwv8CsPvgA=='
const lock=readFileSync('harness/pnpm-lock.yaml','utf8')
const dep='fflate-0.8.3.tgz'
if (!lock.includes('sha512-'+expected)||createHash('sha512').update(readFileSync(dep)).digest('base64')!==expected) throw new Error('Dependency lock mismatch')
mkdirSync('node_modules/fflate',{recursive:true})
execFileSync('tar',['-xzf',dep,'-C','node_modules/fflate','--strip-components','1'])
console.log('Verified pinned fflate 0.8.3 and extracted the package without lifecycle scripts.')
