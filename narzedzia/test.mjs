import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {buduj,dozwolone} from './buduj.mjs'
import {podmien} from './podmiany.mjs'
import {serwerGraczy,wycofane} from './wersje.mjs'
import {zbierz,sprawdz,zapisz,paczka,znany,FORMAT} from './postepy/zapisy.js'

class Magazyn{
 constructor(d={},max=Infinity){this.m=new Map(Object.entries(d));this.max=max}
 get length(){return this.m.size} key(i){return [...this.m.keys()][i]??null}
 getItem(k){return this.m.get(k)??null} removeItem(k){this.m.delete(k)}
 setItem(k,v){if(this.m.size>=this.max&&!this.m.has(k))throw Error('QuotaExceededError');this.m.set(k,String(v))}
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'dryftem-'))
test.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))

for(const n of ['claude','wspolna','beta','glowna'])test('wydanie '+n,async()=>{
 const r=await buduj(n,{cel:path.join(tmp,n),przerwa:false}),czytaj=p=>fs.readFileSync(path.join(r.cel,p),'utf8')
 const html=czytaj('index.html'),js=r.pliki.filter(([p])=>p.endsWith('.js')).map(([p])=>czytaj(p)).join('\n')
 assert.ok(r.pliki.every(([p])=>dozwolone.test(p)))
 if(n!=='wspolna')assert.ok(!r.pliki.some(([p])=>wycofane.test(p)))
 assert.ok(!r.pliki.some(([p])=>/tests|docs|readmeAi|\.md$|\.map$|wydanie-/.test(p)))
 // Stary adres może wystąpić tylko raz: w linku do przenoszenia postępów gości.
 const czesci=html.split('href="https://kipol-jawor.github.io/dryftem/przenosiny/"')
 assert.equal(czesci.length,n==='wspolna'?1:2)
 assert.ok(!/importmap|github\.io|<!--/.test(czesci.join('')))
 if(n==='glowna'){
  assert.ok(!/\bBETA\b|noindex|wersja\.js/.test(html)&&!/noindex/i.test(czytaj('_headers')))
  assert.ok(html.includes('<link rel="canonical" href="https://dryftem.pl/">'))
  assert.ok(!js.includes('postępy w becie'))
 }
 assert.ok(!/sourceMappingURL/.test(js))
 // Gra musi używać dźwięku online, a nie pliku, który mapa importów podmienia.
 const wejscia=Object.keys(r.wynik.metafile.inputs)
 assert.ok(wejscia.some(p=>p.endsWith('/duo-sound.js')))
 const robocza=n==='claude'||n==='wspolna'
 // Beta i główna na Cloudflare: tylko prawdziwy serwer i żadnego wysyłania hasła.
 if(n==='beta'||n==='glowna'){
  const razem=js+html+czytaj('_headers')
  assert.ok(!/chatgpt\.site|dryftem-serwer\b/.test(razem))
  for(const p of ['/beta/profile','/scores','/duo'])assert.ok(js.includes(p)&&js.includes(serwerGraczy),p)
  assert.ok(!/password:\w+\.password\.value/.test(js))
  assert.ok(czytaj('licencje.txt').includes('bcryptjs'))
 }else assert.ok(!js.includes(serwerGraczy))
 assert.equal(html.includes('data-wersja="'+n+'"'),robocza)
 assert.equal(r.pliki.some(([p])=>p==='postepy.html'),!robocza)
 assert.equal(r.pliki.some(([p])=>p==='prywatnosc.html'),n!=='wspolna')
 // Każdy plik wpisany w HTML i CSS istnieje w wydaniu.
 for(const [,u] of html.matchAll(/(?:src|href)="(\.\/[^"?]+)/g))assert.ok(fs.existsSync(path.join(r.cel,u)),u)
})
test('beta i główna to ten sam kod',async()=>{
 const [b,g]=await Promise.all(['beta','glowna'].map(n=>buduj(n,{cel:path.join(tmp,'para-'+n),przerwa:false})))
 const moduly=r=>Object.keys(r.wynik.metafile.inputs).sort(),media=r=>r.pliki.filter(([p])=>!/\.(js|html)$|_headers/.test(p)).map(([p,n])=>p+n).sort()
 assert.deepEqual(moduly(b),moduly(g));assert.deepEqual(media(b).filter(p=>!/^beta\/((ziomek-film|ziomek-phone|tandem|kipol-2)\.mp4|korespondent)/.test(p)),media(g))
 assert.ok(media(b).some(p=>p.startsWith('beta/ziomek-film.mp4'))&&!media(g).some(p=>/\.mp4|korespondent/.test(p)))
 const caly=r=>r.pliki.filter(([p])=>/\.(js|html|css)$/.test(p)).map(([p])=>fs.readFileSync(path.join(r.cel,p),'utf8')).join('')
 assert.match(caly(b),/Stanowski/);assert.doesNotMatch(caly(g),/Stanowsk|Kanału Zero|zero\.pl/i)
 assert.match(fs.readFileSync(path.join(g.cel,'index.html'),'utf8'),/<html lang="?pl"? data-publiczna/)
 assert.match(fs.readFileSync(path.join(b.cel,'index.html'),'utf8'),/noindex.*<title>BETA/s)
})
test('strona „Trwają prace” nie zawiera gry',async()=>{
 const r=await buduj('glowna',{cel:path.join(tmp,'prace'),przerwa:true}),czytaj=p=>fs.readFileSync(path.join(r.cel,p),'utf8')
 assert.deepEqual(r.pliki.map(([p])=>p).sort(),['_headers','auto.bin','auto.json','index.html','licencje.txt','napis.svg','postepy.html','postepy.js','prace.css','prace.js','prywatnosc.html','tekst.woff2','tlo.webp','tytul.woff2'])
 assert.ok(!/dryftem-konta|dryftem-serwer|online-game/.test(czytaj('prace.js')+czytaj('index.html')))
 for(const [,u] of (czytaj('index.html')+czytaj('prace.css')).matchAll(/(?:src|href)=?["(](\.\/[^"?)]+)/g))assert.ok(fs.existsSync(path.join(r.cel,u)),u)
 assert.equal(JSON.parse(fs.readFileSync(path.join(tmp,'glowna.wrangler.json'),'utf8')).name,'dryftem')
})
test('przenoszenie postępów',()=>{
 const stary=new Magazyn({beta_dryftemCar:'4',dryftem_beta_career_v1:'{"rep":5}','rozne':'x','driver-beta-ticket-v1':'{"token":"t"}','claude:beta_dryftemCar':'2','beta_rozwałka_v1_a':'1'})
 const p=JSON.parse(JSON.stringify(paczka(zbierz(stary))))
 assert.deepEqual(Object.keys(p.dane).sort(),['beta_dryftemCar','beta_rozwałka_v1_a','dryftem_beta_career_v1'])
 const nowy=new Magazyn({inne:'1'});zapisz(nowy,sprawdz(p))
 assert.equal(nowy.getItem('dryftem_beta_career_v1'),'{"rep":5}');assert.equal(nowy.getItem('inne'),'1')
})
test('zły plik niczego nie zmienia',()=>{
 for(const z of [null,{},[],{format:FORMAT},{format:FORMAT,dane:[]},{format:FORMAT,dane:{obcy:'1'}},{format:FORMAT,dane:{beta_dryftemCar:3}},{format:FORMAT,dane:{beta_dryftemSettings:'x'.repeat(2e6+1)}}])assert.throws(()=>sprawdz(z))
 assert.throws(()=>sprawdz({format:FORMAT,dane:{dryftem_beta_career_v1:'{zepsute'}}))
 const m=new Magazyn({beta_dryftemCar:'1'},2)
 assert.throws(()=>zapisz(m,{beta_dryftemCar:'2',beta_summer:'1',beta_steering:'1'}))
 assert.deepEqual([...m.m],[['beta_dryftemCar','1']])
 assert.ok(!znany('driver-beta-ticket-v1')&&!znany('dryftem_pending_rank_v1'))
})
test('kopie dla starego adresu są aktualne',()=>{
 for(const f of ['zapisy.js','styl.css'])assert.equal(fs.readFileSync(new URL('./postepy/'+f,import.meta.url),'utf8'),fs.readFileSync(new URL('../przenosiny/'+f,import.meta.url),'utf8'))
})
test('zmieniony kod zatrzymuje podmianę serwera',()=>{
 assert.throws(()=>podmien('beta','serwer.js',"export const serwer='https://inny.example'",'https://x'))
 assert.equal(podmien('beta','game.js','kod','https://x'),'kod')
})
