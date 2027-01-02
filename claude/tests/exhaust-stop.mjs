// The ignition cut and the shots run in loops. Switching an engine off must end both.
import assert from 'node:assert/strict'
import {makeCut} from '../exhaust.js'
const sources=[],param=()=>({value:0,setTargetAtTime(v){this.value=v}})
const node=()=>({gain:param(),playbackRate:param(),connect(){},disconnect(){this.off=true}})
const ctx={sampleRate:8000,currentTime:1,createGain:node,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),
 createBufferSource(){const s={...node(),start(){},stop(t){this.end=t;this.onended?.()}};sources.push(s);return s}}
const cut=makeCut(ctx,{}, {})
cut.set(true);cut.stop()
assert.equal(sources.length,2)
for(const s of sources){assert.equal(s.loop,true);assert.ok(s.end>1&&s.end<2)}
console.log('exhaust-stop: pętle strzałów kończą się razem z silnikiem')
