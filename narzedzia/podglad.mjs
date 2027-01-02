// Podgląd zbudowanej wersji z tymi samymi nagłówkami co na Cloudflare: node podglad.mjs claude [port]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const typy={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',txt:'text/plain; charset=utf-8',mp3:'audio/mpeg',mp4:'video/mp4',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',json:'application/json',woff2:'font/woff2',bin:'application/octet-stream'}
export function podglad(katalog,port=0){
 const reguly=[]
 for(const l of fs.readFileSync(path.join(katalog,'_headers'),'utf8').split('\n')){
  if(l.startsWith('/'))reguly.push([l,[]])
  else if(l.trim())reguly.at(-1)[1].push([l.slice(0,l.indexOf(':')).trim(),l.slice(l.indexOf(':')+1).trim()])
 }
 const s=http.createServer((q,o)=>{
  let u=decodeURIComponent(new URL(q.url,'http://x').pathname);if(u.endsWith('/'))u+='index.html'
  const p=path.join(katalog,path.normalize(u))
  if(!p.startsWith(katalog+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()||u==='/_headers'){o.writeHead(404).end();return}
  const n=fs.statSync(p).size,h={'Content-Type':typy[p.split('.').pop()],'Accept-Ranges':'bytes','Cache-Control':'public, max-age=0, must-revalidate'}
  for(const [w,l] of reguly)if(w==='/*'||w===u)for(const [k,v] of l)h[k]=v
  const r=q.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
  const a=r?+r[1]:0,b=r&&r[2]?Math.min(+r[2],n-1):n-1
  if(r)h['Content-Range']=`bytes ${a}-${b}/${n}`
  h['Content-Length']=b-a+1
  o.writeHead(r?206:200,h);fs.createReadStream(p,{start:a,end:b}).pipe(o)
 })
 return new Promise(ok=>s.listen(port,'127.0.0.1',()=>ok(s)))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const n=process.argv[2]||'claude',s=await podglad(path.join(path.dirname(fileURLToPath(import.meta.url)),'wydanie',n),+process.argv[3]||8200)
 console.log('http://localhost:'+s.address().port+'/')
}
