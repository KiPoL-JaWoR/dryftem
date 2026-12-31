import {condition,repair,summary} from './impact.js'

const key='dryftem_beta_career_v1'
const cash=x=>x.toLocaleString('pl-PL')+' zł'
const cars=[
 [0,'E36 Compact',190,0,0],[3,'E36 Touring',192,1,1450],[6,'E36 Kameleon',250,2,2100],
 [1,'E46 Coupé',310,3,3000],[4,'Szerszeń Mańka',320,4,3500],[2,'E46 ZUZMAT',420,5,4400]
]
// Rival scores are fixed targets. Each heat also checks the actual jury card.
export const events=[
 ['Ziomek','Odbiór techniczny',350,'',0,900,'Ma cztery koła. Piąte jest u mnie na grillu. Dojedź do mety, zanim sos wystygnie.','Dobra, przechodzisz. Oddam ci koło, tylko zdejmę kiełbasę.'],
 ['Skrzatu','Na szerokość parapetu',900,'line',20,1300,'Traf w zonę oboma tylnymi kołami. Ja ci jej drugi raz nie będę osadzał na piankę.','Pion uciekł, poziom też. Za to linia jak od sznurka!'],
 ['Maciek','D jak drift',1600,'angle',10,1700,'Złap kąt. I pamiętaj, że P w automacie to parking, a nie „pełna moc”.','Ty naprawdę umiesz jeździć. Szkoda. Już zamówiłem ci skrzynię.'],
 ['Japczan','Zdolność do poślizgu',2350,'style',12,2150,'W banku pytali o płynność. Pokaż im jeden porządny, długi bok.','Wniosek przyjęty. Poręczycielem został lewy tylny błotnik.'],
 ['Maniek','Klocki w komplecie',3400,'line',40,2800,'Jak trafisz w dwie zony, zdradzę ci, gdzie jest ręczny. Sam go szukam od wtorku.','Znalazłem ręczny. Był pod fakturą za ręczny.'],
 ['Wójt','Finał o puchar ASPAL',4800,'total',65,4200,'Na sesji rady uchwaliliśmy, że masz jechać prosto. Masz jeden przejazd na skuteczne odwołanie.','Odwołanie przyjęte. Podium jest twoje. Tylko zaparkuj równolegle, bo tu jeszcze autobus zawraca.']
]
const judges={line:'Linia',angle:'Kąt',style:'Styl',total:'Jury'}
const parts=[
 ['fresh','Prawie nowe',480,'Więcej przyczepności z tyłu. Jeszcze widać napis.'],
 ['pro','Gałgany nalewatory pro',950,'Największa przyczepność. Nawet cena się trzyma.'],
 ['lsd','Szpera 80%',680,'Oba koła wreszcie pracują na jednej zmianie.'],
 ['angle','Skręt 53°',550,'Więcej miejsca na kontrę. Mniej na wymówki.'],
 ['turbo','Turbo',1500,'Do 32% więcej mocy. Gwarancja do pierwszego „patrz teraz”.']
]
const initialCar=()=>({parts:[],gear:0})
const fresh=()=>({money:2000,rep:0,stage:0,car:0,garage:{0:initialCar()},debt:0,sponsor:0,bests:[],runs:0,receipt:''})
const valid=n=>Number.isSafeInteger(n)&&n>=0
const validSave=d=>d&&[d.money,d.rep,d.stage,d.debt,d.runs,d.sponsor].every(valid)&&d.sponsor<=2&&d.stage<=events.length&&
 Array.isArray(d.bests)&&d.bests.every(valid)&&typeof d.receipt==='string'&&cars.some(([id])=>id===d.car)&&d.garage?.[0]&&d.garage[d.car]&&Object.values(d.garage).every(c=>valid(c?.gear)&&c.gear<=100&&Array.isArray(c.parts)&&c.parts.every(k=>parts.some(p=>p[0]===k)))
const vehicle=d=>d.garage[d.car]
const carInfo=d=>cars.find(r=>r[0]===d.car)
const power=d=>Math.round(carInfo(d)[2]*(vehicle(d).parts.includes('turbo')?1.32:1)*(1-vehicle(d).gear*.0025))
const next=d=>Math.min(events.length-1,d.stage)
const goal=e=>e[2]+' pkt'+(e[3]?' · '+judges[e[3]]+' ≥ '+e[4]:'')
const damageKey=id=>'career_v1_'+id
const paintCost=id=>Math.ceil(condition(damageKey(id))?.total||0)*8
const gearCost=c=>c.gear*6

export function settle(d,index,score,marks){
 const e=events[index],ok=score>=e[2]&&(!e[3]||marks[e[3]]>=e[4])
 const win=ok&&index===d.stage
 const prize=win?e[5]:ok?500:200
 const bonus=d.sponsor===1&&marks.line>=20?350:d.sponsor===2&&marks.style>=10?450:0
 const pay=Math.min(d.debt,300,Math.floor((prize+bonus)/2))
 const rep=win?25:ok?6:2
 d.money+=prize+bonus-pay;d.debt-=pay;d.rep+=rep;d.runs++
 if(win)d.stage++
 d.bests[index]=Math.max(d.bests[index]||0,score)
 const car=vehicle(d)
 car.gear=Math.min(100,car.gear+6+Math.min(14,Math.floor(score/900)))
 d.receipt=(win&&d.stage===6?'🏆 MISTRZ ASPAL! ':win?'Wygrana! ':ok?'Udana powtórka! ':'Startowe za metę. ')+
  '+'+cash(prize)+(bonus?' · sponsor +'+cash(bonus):'')+(pay?' · rata −'+cash(pay):'')+' · +'+rep+' REP. '+e[0]+' — „'+(ok?e[7]:'Jeszcze raz. Tym razem udawaj, że mnie nie znasz.')+'”'
 return {win,ok}
}

export function career(launch){
 const $=id=>document.getElementById(id),panel=$('career'),content=$('careerBody')
 let d=fresh(),tab='start',warning='',msg='',heat=null,selected=0
 try{
  const saved=localStorage.getItem(key)
  if(saved!==null){
   const data=JSON.parse(saved)
   if(!validSave(data))throw Error()
   d=data
  }
 }catch{warning='Nie udało się odczytać zapisu. Sesja tymczasowa, bez nadpisywania danych.'}
 function save(){
  if(warning)return
  try{localStorage.setItem(key,JSON.stringify(d))}catch{warning='Brak miejsca na zapis. Postęp zostaje tylko do odświeżenia strony.'}
 }
 const button=(id,label,off=false)=>'<button type="button" data-do="'+id+'" '+(off?'disabled':'')+'>'+label+'</button>'
 const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const row=(name,detail,action)=>'<div class="crRow"><div><strong>'+name+'</strong><p>'+esc(detail)+'</p></div>'+action+'</div>'
 const tabs={start:'Zawody',cars:'Auta',parts:'Warsztat',bank:'Bank i sponsorzy'}
 function draw(){
  const car=vehicle(d),info=carInfo(d),e=events[selected],body=condition(damageKey(d.car))
  $('careerCash').textContent=cash(d.money)
  $('careerRep').textContent=d.rep+' REP'
  $('careerSave').textContent=warning||(document.body.dataset.driver==='member'?'Zapis automatyczny na koncie':'Zapis automatyczny na tym urządzeniu')
  $('careerNote').textContent=msg||d.receipt
  $('careerNote').hidden=!(msg||d.receipt)
  $('careerTabs').innerHTML=Object.entries(tabs).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')
  $('careerCar').textContent=info[1]+' · '+power(d)+' KM · '+(car.parts.includes('pro')?'Nalewatory pro':car.parts.includes('fresh')?'Prawie nowe':'Z rzeki')
  $('careerHealth').textContent='Skrzynia '+(100-car.gear)+'% · '+(body?summary(body):'Blachy całe')+(d.debt?' · Dług '+cash(d.debt):'')
  if(tab==='start'){
   const prize=selected<d.stage?500:e[5]
   content.innerHTML='<div class="crRace"><small>'+(d.stage===6?'🏆 MISTRZ ASPAL':'ASPAL ORYGINALNY · 576 M')+' / '+d.stage+' Z 6 WYGRANYCH</small><h2>'+e[0]+' · '+e[1]+'</h2><p>„'+e[6]+'”</p><strong>'+goal(e)+'</strong><p>Przejedź oba nawroty, na rozwidleniu w prawo. Meta za drugą czerwoną zoną.</p>'+
    button(body?.dead?'fixTab':'race',body?.dead?'Auto na lawecie · Warsztat':'START  ❯  '+cash(prize))+'</div>'+
    '<p>Zdobądź co najmniej tyle punktów, ile wskazuje cel. Za samą metę dostajesz 200 zł. Kariera ma osobne wyniki.</p>'+
    events.map(([name,title],i)=>row((i<d.stage?'✓ ':'')+(i+1)+'. '+name,title+' · Rekord '+(d.bests[i]||0)+' pkt',button('heat'+i,i>next(d)?'Zablokowane':i===selected?'Wybrano':'Wybierz',i>next(d)||i===selected))).join('')
  }else if(tab==='cars'){
   content.innerHTML='<h2>Parking ekipy</h2><p>Każde auto ma własne części i zużycie. Kluczyków szukaj w stacyjce. Albo u Mańka.</p>'+cars.map(([id,n,h,l,c])=>row(n,h+' KM w serii · '+(d.garage[id]?'Twoje auto':'Po '+l+'. wygranej'),button('car'+id,d.car===id?'Za kółkiem':d.garage[id]?'Wybierz':l>d.stage?'🔒 '+cash(c):'Kup · '+cash(c),d.car===id||l>d.stage))).join('')
  }else if(tab==='parts'){
   const bill=paintCost(d.car)
   content.innerHTML='<h2>Classic Customs Garage</h2>'+row('Blachy i mechanika',body?summary(body):'Ziomek już wyjął młotek. Nie dawaj mu powodu.',button('fix','Napraw · '+cash(bill),!body))+
   row('ZUZMAT · regeneracja skrzyni','Zużycie skrzyni obniża moc maksymalnie o 25%. Maciek liczy po 6 zł za procent.',button('gear','Regeneruj · '+cash(gearCost(car)),!car.gear))+
   parts.map(([id,n,c,txt])=>{const done=car.parts.includes(id)||id==='fresh'&&car.parts.includes('pro');return row(n,txt,button(id,done?'Założone':'Kup · '+cash(c),done))}).join('')+
   (body?.dead&&bill>d.money?row('Pomoc ekipy','Odpracuj naprawę przy zmianie kół. Kosztuje cały dostępny budżet.',button('help','Odpracuj')):'')
  }else{
   content.innerHTML='<h2>Bank Japczana</h2><p>„Wkład własny? Może być lewarek. Tylko tym razem z rączką.”</p>'+
   row(d.debt?'Do spłaty '+cash(d.debt):'Kredyt w grze · 2 000 zł','Łącznie oddajesz 2 200 zł. Po mecie potrącam do 300 zł, najwyżej połowę wypłaty.',button(d.debt?'pay':'loan',d.debt?'Spłać całość':'Weź kredyt'))+
   '<h2>Sponsorzy</h2><p>Jeden kontrakt naraz. Zmiana nic nie kosztuje.</p>'+
   [ ['Okna Skrzata',25,'+350 zł za linię ≥ 20'],['ZUZMAT',60,'+450 zł za styl ≥ 10'] ].map(([n,r,txt],i)=>row(n,txt+' · od '+r+' REP',button('deal'+(i+1),d.sponsor===i+1?'Aktywny':d.rep<r?'🔒 '+r+' REP':'Podpisz',d.sponsor===i+1||d.rep<r))).join('')
  }
 }
 function open(){tab='start';selected=next(d);msg='';draw();panel.showModal();panel.scrollTop=0}
 function spend(n){
  if(n>d.money){msg='Brakuje '+cash(n-d.money)+'. Japczan już grzeje kalkulator.';return false}
  d.money-=n;return true
 }
 function act(id){
  const c=vehicle(d),item=parts.find(p=>p[0]===id)
  msg=''
  if(id==='race'){
   if(heat||condition(damageKey(d.car))?.dead)return
   heat={index:selected,settled:false}
   panel.close();launch(d.car);return
  }
  if(id==='fixTab')tab='parts'
  if(id.startsWith('heat'))selected=Number(id.slice(4))
  if(id.startsWith('car')){
   const [car,n,,stage,cost]=cars.find(a=>a[0]===+id.slice(3))
   if(d.stage>=stage&&(d.garage[car]||spend(cost))){
    d.garage[car]??=initialCar();d.car=car;msg=n+' gotowe. Dokumenty w schowku, schowek w bagażniku.'
   }
  }
  if(item&&!c.parts.includes(id)&&spend(item[2])){c.parts.push(id);msg=item[1]+' zamontowane. Ziomek twierdzi, że te dwie śruby były zapasowe.'}
  if(id==='fix'&&spend(paintCost(d.car))){repair(damageKey(d.car));msg='Geometria zrobiona. Obie strony samochodu mają teraz tę samą długość.'}
  if(id==='help'&&condition(damageKey(d.car))?.dead&&paintCost(d.car)>d.money){d.money=0;repair(damageKey(d.car));msg='Wymieniłeś 204 opony. Ziomek oddał auto i numer do fizjoterapeuty.'}
  if(id==='gear'&&spend(gearCost(c))){c.gear=0;msg='Maciek znalazł wszystkie biegi. Jeden był w kieszeni kombinezonu.'}
  if(id==='loan'&&!d.debt){d.money+=2000;d.debt=2200;msg='Przelew poszedł. Japczan dodał cię do rodziny. W aplikacji bankowej.'}
  if(id==='pay'&&spend(d.debt)){d.debt=0;msg='Spłacone. Japczan odpiął lokalizator z twojej lodówki.'}
  if(id.startsWith('deal')){d.sponsor=+id.slice(4);msg='Kontrakt podpisany. Miejsce na masce zajęte, kanapki przeniesione na dach.'}
  save();draw()
  if(id.startsWith('heat')||id==='fixTab'||msg)panel.scrollTop=0
 }
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.id==='careerClose'){panel.close();return}
  if(b.dataset.tab){tab=b.dataset.tab;msg='';draw();panel.scrollTop=0}
  if(b.dataset.do)act(b.dataset.do)
 }
 return {open,get active(){return !!heat},get key(){return damageKey(d.car)},
  get target(){const e=events[heat.index];return e[0]+' · '+goal(e)},
  setup(base){
   const p=vehicle(d).parts,starter=d.car===0
   return {...base,rearTyre:p.includes('pro')?'pro':p.includes('fresh')?'fresh':'river',diffLock:p.includes('lsd')?80:starter?70:40,steerDeg:p.includes('angle')?53:starter?48:40,turbo:p.includes('turbo'),careerHP:carInfo(d)[2]*(1-vehicle(d).gear*.0025)}
  },
  finish(score,marks,done){
   if(!heat||heat.settled)return ''
   heat.settled=true
   if(!done)return 'Bez mety nie ma wypłaty. Skrzatu też kiedyś pomylił wjazd z wyjazdem. Wstawił tam drzwi.'
   const result=settle(d,heat.index,score,marks)
   save()
   return (result.ok?'':'Cel · '+goal(events[heat.index])+' / ')+d.receipt+' Saldo '+cash(d.money)+'.'+(result.win&&d.stage<6?' Odblokowano '+cars[d.stage][1]+'.':'')
  },
  leave(){heat=null}
 }
}
