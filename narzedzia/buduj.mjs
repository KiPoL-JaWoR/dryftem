// Buduje gotową do publikacji wersję gry: node buduj.mjs claude [--adres https://…]
// Wynik trafia do wydanie/<wersja>/. Katalogów źródłowych skrypt nie zmienia.
import {build,transform} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {wersje,wycofane,tylkoBeta,staryAdres,serwery} from './wersje.mjs'
import {podmien,podmieniane} from './podmiany.mjs'

const tu=path.dirname(fileURLToPath(import.meta.url)),repo=path.dirname(tu)
const stop=msg=>{throw Error(msg)}
const skrot=(d,n=10)=>createHash('sha256').update(d).digest('hex').slice(0,n)
const bezWersji=s=>s.split('?')[0]
const media=/\.(mp3|mp4|webp|jpg|png)$/
// Do wydania może trafić tylko to, co pasuje do tej listy.
export const dozwolone=/^(?:index\.html|postepy\.html|prywatnosc\.html|licencje\.txt|_headers|(?:[\w.-]+\/)*[\w.-]+\.(?:js|css|mp3|mp4|webp|jpg|png))$/
export const MAX=25*1024*1024

const ustawieniaCloudflare=(nazwa,wersja,cel)=>fs.writeFileSync(path.join(path.dirname(cel),nazwa+'.wrangler.json'),JSON.stringify({
  name:wersja.worker,compatibility_date:'2026-12-01',workers_dev:true,preview_urls:false,
  assets:{directory:'./'+path.basename(cel),not_found_handling:'none'},
 },null,1)+'\n')
async function stronaPostepow(pisz){
 const przyjmij=(await build({entryPoints:[path.join(tu,'postepy/przyjmij.js')],bundle:true,minify:true,write:false,format:'esm',target:'es2022'})).outputFiles[0].text
 pisz('postepy.js',przyjmij)
 pisz('postepy.html',fs.readFileSync(path.join(tu,'postepy/przyjmij.html'),'utf8').replace('/*STYL*/',()=>fs.readFileSync(path.join(tu,'postepy/styl.css'),'utf8').trim()).replace('przyjmij.js','postepy.js?v='+skrot(przyjmij)))
}
// Gra zamknięta na czas prac: sama strona z prace/ i przyjmowanie postępów gości. Żadnego pliku gry.
async function zamknieta(nazwa,wersja,cel){
 fs.rmSync(cel,{recursive:true,force:true});fs.mkdirSync(cel,{recursive:true})
 const pliki=[],pisz=(p,dane)=>{fs.writeFileSync(path.join(cel,p),dane);pliki.push([p,Buffer.byteLength(dane)])},zrodlo=path.join(tu,'prace')
 const js=(await build({entryPoints:[path.join(zrodlo,'prace.js')],bundle:true,minify:true,write:false,format:'esm',target:'es2022',legalComments:'none'})).outputFiles[0].text
 const css=(await transform(fs.readFileSync(path.join(zrodlo,'prace.css'),'utf8'),{loader:'css',minify:true})).code
 pisz('prace.js',js);pisz('prace.css',css)
 pisz('index.html',fs.readFileSync(path.join(zrodlo,'index.html'),'utf8').replace('./prace.js','./prace.js?v='+skrot(js)).replace('./prace.css','./prace.css?v='+skrot(css)))
 for(const p of ['auto.bin','auto.json','napis.svg','tlo.webp','tytul.woff2','tekst.woff2'])pisz(p,fs.readFileSync(path.join(zrodlo,p)))
 pisz('licencje.txt',['=== Three.js ===',fs.readFileSync(path.join(repo,'three-license.txt'),'utf8'),fs.readFileSync(path.join(zrodlo,'czcionki-OFL.txt'),'utf8')].join('\n'))
 await stronaPostepow(pisz)
 pisz('prywatnosc.html',fs.readFileSync(path.join(repo,wersja.kod,'prywatnosc.html')))
 pisz('_headers',`/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Cache-Control: no-cache
`)
 ustawieniaCloudflare(nazwa,wersja,cel)
 return {nazwa,cel,plikow:pliki.length,suma:pliki.reduce((a,[,n])=>a+n,0),kodu:Buffer.byteLength(js),modulow:2,pliki,wynik:null,podwojne:[]}
}

export async function buduj(nazwa,{adres=wersje[nazwa]?.adres??'',cel=path.join(tu,'wydanie',nazwa),przerwa=wersje[nazwa]?.przerwa}={}){
 const wersja=wersje[nazwa]??stop('Nie ma wersji „'+nazwa+'”. Do wyboru: '+Object.keys(wersje).join(', '))
 if(przerwa)return zamknieta(nazwa,wersja,cel)
 const strona=path.join(repo,wersja.kod,'index.html'),doPodmiany=wersja.serwer?podmieniane(nazwa):[],podmienione=new Set()
 const wczytaj=p=>{
  const s=fs.readFileSync(p,'utf8'),n=path.basename(p)
  if(path.dirname(p)!==path.dirname(strona)||!doPodmiany.includes(n))return s
  podmienione.add(n);return podmien(nazwa,n,s,wersja.serwer)
 }
 let html=wczytaj(strona)
 const kod=path.resolve(path.dirname(strona),html.match(/<base href="([^"]+)">/)?.[1]??'.')
 const zBety=wersja.kod!=='beta'
 fs.rmSync(cel,{recursive:true,force:true});fs.mkdirSync(cel,{recursive:true})
 const pisz=(nazwa,dane)=>{const p=path.join(cel,nazwa);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,dane)}
 // Adres pliku na nowej stronie. Katalog z kodem staje się jej początkiem.
 const naStronie=p=>{
  const r=path.relative(kod,p)
  return (r.startsWith('..')?path.relative(repo,p):r).split(path.sep).join('/')
 }

 // Mapa importów działa jak w przeglądarce: liczy się pełny adres razem z ?v=.
 const pelny=(d,u)=>path.resolve(d,bezWersji(u))+(u.includes('?')?u.slice(u.indexOf('?')):'')
 const mapa=new Map(Object.entries(JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)?.[1]??'{"imports":{}}').imports).map(([a,b])=>[pelny(kod,a),pelny(kod,b)]))
 const adresy=new Map() // plik -> numery ?v=, pod którymi gra go wczytuje

 const worklety=new Set()
 const plugin={name:'dryftem',setup(b){
  b.onResolve({filter:/^\.\.?\//},a=>{
   if(a.kind==='entry-point')return
   const u=mapa.get(pelny(a.resolveDir,a.path))??pelny(a.resolveDir,a.path),p=bezWersji(u)
   adresy.set(p,(adresy.get(p)??new Set()).add(u))
   return {path:p}
  })
  b.onLoad({filter:/\.js$/},a=>{
   let kodJs=wczytaj(a.path)
   // esbuild nie widzi importów, których ścieżka jest w zmiennej.
   kodJs=kodJs.replace(/for\(const path of \[([^\]]+)\]\)import\(path\)\.catch\(([^\n]+)\)\n/,(_,lista,obsluga)=>
    lista.split(',').map(p=>'{const path='+p+';import('+p+').catch('+obsluga+')}').join('\n')+'\n')
   if(!a.path.endsWith('/three.js')&&/\bimport\((?!\s*['"])/.test(kodJs))stop('Import ze zmienną ścieżką w '+naStronie(a.path))
   for(const [,p] of kodJs.matchAll(/addModule\(new URL\('([^']+)'/g))worklety.add(path.resolve(path.dirname(a.path),bezWersji(p)))
   kodJs=kodJs.replaceAll('import.meta.url','new URL('+JSON.stringify(naStronie(a.path))+',document.baseURI)')
   return {contents:kodJs,loader:'js',resolveDir:path.dirname(a.path)}
  })
 }}
 const wynik=await build({
  absWorkingDir:repo,entryPoints:{gra:path.join(kod,'driver-profile.js')},outdir:cel,plugins:[plugin],
  bundle:true,splitting:true,format:'esm',minify:true,target:['es2022','safari16.4'],
  entryNames:'[name]-[hash]',chunkNames:'[name]-[hash]',legalComments:'none',sourcemap:false,metafile:true,logLevel:'warning',
 })
 if(podmienione.size!==doPodmiany.length)stop('Nie podmieniono serwera we wszystkich plikach')
 const wejscie=path.basename(Object.entries(wynik.metafile.outputs).find(([,o])=>o.entryPoint?.endsWith('driver-profile.js'))[0])
 const js=async(p,opcje={})=>(await transform(fs.readFileSync(p,'utf8'),{minify:true,legalComments:'none',target:'es2022',...opcje})).code
 for(const p of worklety)pisz(naStronie(p),await js(p,{format:'esm'}))

 // HTML: jeden moduł wejściowy, style i skrypt w treści zmniejszone, bez komentarzy i mapy importów.
 html=html.replace(/<script type="importmap">.*?<\/script>/s,'').replace(/<base href="[^"]+">/,'').replace(/<!--(?!\[if).*?-->/gs,'')
 html=html.replace(/<link rel="canonical"[^>]*>/,adres?'<link rel="canonical" href="'+adres.replace(/\/$/,'')+'/">':'')
 if(wersja.prywatna&&!/name="robots"/.test(html))html=html.replace('<title>','<meta name="robots" content="noindex"><title>')
 if(!wersja.prywatna)html=html.replace(/<meta name="robots"[^>]*>/,'')
 const moduly=[...html.matchAll(/<script[^>]*type="module"[^>]*>.*?<\/script>/gs)]
 if(moduly.length!==1||!moduly[0][0].includes('driver-profile.js'))stop('Oczekiwano jednego modułu driver-profile.js w index.html')
 html=html.replace(moduly[0][0],'<script type="module" src="./'+wejscie+'"></script>')
 if(wersja.izolacja){
  const izolacja=fs.readFileSync(path.join(kod,'wersja.js'),'utf8')
  // Bez tego wersja robocza pisałaby do prawdziwego rankingu.
  if(!izolacja.includes('dataset.wersja'))stop(nazwa+'/wersja.js nie obsługuje osobnych adresów. Skopiuj nowszy plik z claude/.')
  const kodJs=await js(path.join(kod,'wersja.js'))
  pisz('wersja.js',kodJs)
  const przed=html
  html=html.replace(/<script src="\.\/wersja\.js[^"]*"><\/script>/,'<script src="./wersja.js?v='+skrot(kodJs)+'" data-wersja="'+nazwa+'"></script>')
  if(przed===html)stop('Brak wersja.js w index.html')
 }else html=html.replace(/<script src="\.\/wersja\.js[^"]*"><\/script>/,'')
 for(const [znacznik,href] of [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)]){
  const p=path.resolve(kod,bezWersji(href)),css=(await transform(fs.readFileSync(p,'utf8'),{loader:'css',minify:true,legalComments:'none'})).code
  pisz(naStronie(p),css)
  html=html.replace(znacznik,'<link rel="stylesheet" href="./'+naStronie(p)+'?v='+skrot(css)+'">')
 }
 for(const [calosc,css] of [...html.matchAll(/<style>(.*?)<\/style>/gs)]){
  const maly=(await transform(css,{loader:'css',minify:true})).code.trim()
  html=html.replace(calosc,()=>'<style>'+maly+'</style>')
 }
 const skroty=[]
 for(const [calosc,tresc] of [...html.matchAll(/<script>(.*?)<\/script>/gs)]){
  const maly=(await transform(tresc,{minify:true,target:'es2022'})).code.trim()
  html=html.replace(calosc,()=>'<script>'+maly+'</script>')
  skroty.push("'sha256-"+createHash('sha256').update(maly).digest('base64')+"'")
 }
 pisz('index.html',html)

 // Media
 const kopiuj=(zrodlo,do_)=>{
  for(const e of fs.readdirSync(zrodlo,{withFileTypes:true})){
   if(e.isDirectory()){if(!['tests','docs'].includes(e.name))kopiuj(path.join(zrodlo,e.name),path.posix.join(do_,e.name))}
   else if(media.test(e.name)&&!(wersja.kod==='claude'&&wycofane.test(path.posix.join(do_,e.name)))&&!(nazwa==='glowna'&&tylkoBeta.test(path.posix.join(do_,e.name))))pisz(path.posix.join(do_,e.name),fs.readFileSync(path.join(zrodlo,e.name)))
  }
 }
 kopiuj(kod,'')
 if(zBety)kopiuj(path.join(repo,'beta'),'beta')
 kopiuj(path.join(repo,'fabula'),'fabula')
 // Beta i główna sięgają po pojedyncze pliki ../beta/ z katalogu fabula.
 const zrodla=Object.keys(wynik.metafile.inputs).map(p=>path.join(repo,p))
 for(const p of zrodla)for(const [,m] of fs.readFileSync(p,'utf8').matchAll(/['"`]\.\.\/(?:\.\.\/)?(beta\/[\w./-]+\.(?:mp3|mp4|webp|jpg|png))/g))
  if(!fs.existsSync(path.join(cel,m))&&!(nazwa==='glowna'&&tylkoBeta.test(m)))pisz(m,fs.readFileSync(path.join(repo,m)))

 // Strona z postępami gracza nie ma sensu w wersjach roboczych, bo mają osobne zapisy.
 if(!wersja.izolacja)await stronaPostepow(pisz)
 const prywatnosc=path.join(kod,'prywatnosc.html')
 if(fs.existsSync(prywatnosc))pisz('prywatnosc.html',fs.readFileSync(prywatnosc))

 const licencje=['#DRYFTEM zawiera elementy osób trzecich na ich własnych licencjach.\n','=== Three.js ===',fs.readFileSync(path.join(repo,'three-license.txt'),'utf8')]
 const fsr=path.join(kod,'ASSET_LICENSES.md')
 if(zrodla.some(p=>p.endsWith('/Upscaler.js')))licencje.push('=== AMD FidelityFX Super Resolution 1 ===',fs.readFileSync(fsr,'utf8').split('## AMD FidelityFX Super Resolution 1 (MIT)')[1]?.trim()??stop('Brak noty AMD w ASSET_LICENSES.md'))
 const bcrypt=zrodla.find(p=>p.endsWith('/bcrypt.js'))
 if(bcrypt)licencje.push('=== bcryptjs ===',fs.readFileSync(path.join(path.dirname(bcrypt),'bcrypt-license.txt'),'utf8'))
 pisz('licencje.txt',licencje.join('\n'))

 const csp=["default-src 'self'","script-src 'self' "+skroty.join(' '),"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:",
  "media-src 'self' data: blob:","connect-src 'self' data: blob: "+(wersja.serwer??serwery.join(' ')),'frame-src https://www.instagram.com',
  "object-src 'none'","base-uri 'none'","form-action 'self'","frame-ancestors 'none'"].join('; ')
 pisz('_headers',`/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), geolocation=(), payment=(), usb=(), microphone=(self)
${wersja.prywatna?'  X-Robots-Tag: noindex\n':''}`+Object.keys(wynik.metafile.outputs).map(p=>`/${path.basename(p)}
  Cache-Control: public, max-age=31536000, immutable
`).join(''))

 const pliki=[]
 ;(function spis(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);e.isDirectory()?spis(p):pliki.push([path.relative(cel,p).split(path.sep).join('/'),fs.statSync(p).size])}})(cel)
 for(const [p,n] of pliki){
  if(!dozwolone.test(p))stop('Niedozwolony plik w wydaniu: '+p)
  if(n>MAX)stop('Plik większy niż 25 MiB: '+p)
 }
 if(fs.readFileSync(path.join(cel,'_headers'),'utf8').split('\n').some(l=>l.length>2000))stop('Za długi wiersz w _headers')

 // Ustawienia dla Cloudflare. Podglądy wyłączone, żeby nie było drugiego wejścia obok logowania.
 ustawieniaCloudflare(nazwa,wersja,cel)
 const suma=pliki.reduce((a,[,n])=>a+n,0),kodu=pliki.filter(([p])=>p.endsWith('.js')).reduce((a,[,n])=>a+n,0)
 return {nazwa,cel,plikow:pliki.length,suma,kodu,modulow:zrodla.length,pliki,wynik,podwojne:[...adresy].filter(([,s])=>s.size>1).map(([p,s])=>naStronie(p)+' '+[...s].map(u=>u.split('?')[1]??'-').join(' / '))}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const a=process.argv.slice(2),i=a.indexOf('--adres'),adres=i<0?undefined:a.splice(i,2)[1]
 const MB=n=>(n/1e6).toFixed(1)+' MB'
 for(const n of a.length?a:['claude']){
  // Bez nazwiska administratora polityka prywatności jest niepełna, więc nie wydajemy jej graczom.
  if(wersje[n]?.serwer&&fs.readFileSync(path.join(repo,wersje[n].kod,'prywatnosc.html'),'utf8').includes('<mark>['))stop('Uzupełnij administratora danych w '+wersje[n].kod+'/prywatnosc.html')
  const r=await buduj(n,{adres})
  console.log(`${n}: ${r.plikow} plików, ${MB(r.suma)}, w tym kod ${MB(r.kodu)} z ${r.modulow} modułów -> ${path.relative(process.cwd(),r.cel)}`)
  if(r.podwojne.length)console.log('  Gra wczytuje dziś te pliki dwukrotnie, po zbudowaniu raz:\n   '+r.podwojne.join('\n   '))
 }
}
