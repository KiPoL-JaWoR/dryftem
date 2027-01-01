// Wspólne zasady przenoszenia postępów: które zapisy i w jakiej postaci.
export const FORMAT='dryftem-postepy-1'
export const STARY='https://kipol-jawor.github.io'
const konto=/^(?:beta_(?:dryftem(?:Car|Pilot|Assist|Physics|Pad1|Radio|FX|Voice|Settings|_gfx_v1)|juryLevel|juryVoice|summer|steering|arrowLayout|ccg1_\d+|rozwałka_v1_\w+|aspal(?:920)?Lap(?:Pro|Easy)?|hdCar|fpsOn|vectors|loads|cabinG|driftLook|introOn|sirenOn|fmStyle|fmLevel|fmHost|vipVolume)|dryftem_(?:beta_career_v1|aspal_story_1|master_best1|tune_\d+_[123]|damageLevel|damageDual|damage_(?:career_v1_)?\d+))$/
const reszta=/^(?:beta_(?:lastNick|dryftem3d)|dryftem_screen_v1)$/
// Logowanie i niewysłany wynik celowo zostają na starym adresie.
export const znany=k=>konto.test(k)||reszta.test(k)
export function zbierz(magazyn){
 const dane={}
 for(let i=0;i<magazyn.length;i++){const k=magazyn.key(i);if(znany(k))dane[k]=magazyn.getItem(k)}
 return dane
}
export const paczka=dane=>({format:FORMAT,data:new Date().toISOString(),dane})
export function sprawdz(p){
 if(!p||typeof p!=='object'||p.format!==FORMAT||!p.dane||typeof p.dane!=='object'||Array.isArray(p.dane))throw Error('To nie jest plik z postępami #DRYFTEM.')
 const dane={};let suma=0
 for(const [k,v] of Object.entries(p.dane)){
  if(!znany(k)||typeof v!=='string')continue
  suma+=k.length+v.length
  if(suma>2e6)throw Error('Plik z postępami jest za duży.')
  if(/^\s*[{[]/.test(v))try{JSON.parse(v)}catch{continue}
  dane[k]=v
 }
 if(!Object.keys(dane).length)throw Error('Nie ma tu żadnych postępów do wczytania.')
 return dane
}
// Zapisuje wszystko albo nic, żeby przerwany zapis nie zostawił mieszanki.
export function zapisz(magazyn,dane){
 const przed=new Map(Object.keys(dane).map(k=>[k,magazyn.getItem(k)]))
 try{for(const [k,v] of Object.entries(dane))magazyn.setItem(k,v)}
 catch(e){
  for(const k of przed.keys())magazyn.removeItem(k)
  for(const [k,v] of przed)if(v!==null)magazyn.setItem(k,v)
  throw Error('Brak miejsca w przeglądarce. Nic nie zmieniono.')
 }
}
const json=v=>{try{return JSON.parse(v)}catch{}}
export function opis(dane){
 const k=Object.keys(dane),ile=r=>k.filter(x=>r.test(x)).length,lista=[]
 if(dane.beta_lastNick)lista.push('nick: '+String(json(dane.beta_lastNick)??dane.beta_lastNick).slice(0,30))
 if(dane.dryftem_beta_career_v1)lista.push('kariera')
 if(dane.dryftem_aspal_story_1)lista.push('Ratujemy ASPAL')
 const r=ile(/Lap(?:Pro|Easy)?$|master_best/),t=ile(/ccg1_|_tune_/),z=ile(/rozwałka/)
 if(r)lista.push('rekordy: '+r)
 if(t)lista.push('zapisy tuningu: '+t)
 if(z)lista.push('Rozwałka')
 lista.push('wszystkich zapisów: '+k.length)
 return lista
}
export function pobierz(dane){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(paczka(dane))],{type:'application/json'}))
 a.download='dryftem-postepy.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
