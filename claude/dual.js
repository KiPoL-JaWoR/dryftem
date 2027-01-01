const lines={"original":[6,"Złota felga! Dajcie jeszcze trzy, to wrócę na kołach!","Ja mu dałem wygrać. Muszę mu przecież coś pospawać!","Remis? To ja biorę felgę, a ty powietrze!"],"maciek":[3,"Automat sam wygrał! Ja tylko trzymałem kebaba!","Skrzynia miała sześć biegów. Ja znalazłem dwa!","No pięknie! Nawet skrzynia nie wie, co wybrać!"],"skrzatu":[4,"Takiego kąta to ja nawet w oknach nie robię!","Przegrałem o włos! A mierzyłem laserem!","Remis? Panowie, trzeba jeszcze raz wymierzyć!"],"japczan":[2,"Złoto jest moje! Raty możecie sobie zostawić!","Ja go dogonię! Tylko bank musi zatwierdzić przyspieszenie!","Pół pucharu? To resztę rozłożymy na raty!"],"maniek":[1,"Bez ręcznego! A mówią, że trzeba mieć hamulce!","Kto mi znowu założył klocki odwrotnie?","Remis? I to na jednym komplecie klocków!"],"wojt":[0,"Ogłaszam jutro dniem wolnym od jazdy na wprost!","Składam protest! Ten zakręt był poza granicą gminy!","Remis! Gmina ufunduje po pół ziemniaka!"]}
import {serviceArt} from './workshop.js'
import {sceneLips} from './sound.js'
import {HERO,Roadside} from './src/cartoon/Roadside.js'
const pilots=['Wójt','Maniek','Japczan','Maciek','Skrzatu','','Ziomek']
const by=id=>document.getElementById(id)
export function makeDual(request,room,models,voice=()=>{}){
 const bar=by('cupBar'),btn=by('cupBtn'),panel=by('cupOps'),pod=by('cupPod'),list=by('cupList'),flag=by('cupFlag')
 let race,peer,ready=false,busy=false,last=0,seen='',time=0,stamp=0,alarm,talk,again,notice=''
 const close=d=>{if(d.open)d.close()}
 const stop=()=>{clearTimeout(talk);voice('stop')}
 // The podium itself: drawn while the window is open, see Roadside.js.
 const scene=by('cupScene'),show=new Roadside(serviceArt.logo)
 let cast=null,raf=0,painted=0
 function paintPodium(now){
  if(!pod.open||!cast)return
  raf=requestAnimationFrame(paintPodium)
  if(document.hidden||now-painted<15)return
  const dt=painted?Math.min(.1,(now-painted)/1000):0
  painted=now;cast.age+=dt
  show.fit(scene);show.step(dt)
  show.podium(scene.getContext('2d'),cast.age,{pair:cast.pair,tie:cast.tie,speaker:pod.dataset.speaker===''?'':+pod.dataset.speaker,lips:sceneLips()})
 }
 pod.onclose=()=>{stop();cancelAnimationFrame(raf);cast=null;show.release()}
 by('cupReturn').onclick=()=>close(pod)
 by('cupHide').onclick=()=>close(list)
 async function top(){
  const target=by('cupRows')
  target.textContent='Wczytuję wyniki…'
  if(!list.open)list.showModal()
  try{
   const {items}=await request({action:'dualTop',key:crypto.randomUUID()})
   target.textContent=items.length?'':'Jeszcze pusto. Kto zgarnie pierwszą felgę?'
   for(const [i,v] of items.entries()){
    const row=document.createElement('div')
    const pair=[[v.a,v.x,v.ca],[v.b,v.y,v.cb]].sort((a,b)=>b[1]-a[1])
    const label=document.createElement('small')
    label.textContent='#'+(i+1)+'   /   '+new Date(v.end).toLocaleDateString('pl-PL')+(v.x===v.y?'   •   REMIS':'')
    row.append(label)
    for(const [nick,pts,car] of pair){
     const el=document.createElement('p'),score=document.createElement('b')
     el.textContent=nick+' · '+(models[car]?.name||'Auto')
     score.textContent=pts+' pkt';el.append(score);row.append(el)
    }
    target.append(row)
   }
  }catch{target.textContent='Tabela chwilowo niedostępna. Spróbuj ponownie.'}
 }
 by('cupTop').onclick=by('cupBoard').onclick=top
 function podium(){
  const pair=room().guest?[peer,room().me]:[room().me,peer]
  const tie=race.x===race.y
  let order=pair.map((p,i)=>({...p,i,pts:i?race.y:race.x})).sort((a,b)=>b.pts-a.pts)
  close(list);panel.hidden=true
  by('cupTitle').textContent=tie?'REMIS • FELGA NA PÓŁ!':'ZŁOTA FELGA ASPAL-U'
  order.forEach((p,i)=>{
   by('cupP'+i).textContent=(tie?'= ':i?'2. ':'1. ')+p.nick+' · '+p.pts+' pkt'
  })
  const table=by('cupJury')
  table.replaceChildren()
  if(race.jury){
   for(const p of order){
    const s=race.jury[p.i]
    const row=document.createElement('div')
    const who=document.createElement('strong')
    who.textContent=p.nick
    const points=document.createElement('b')
    points.textContent='+'+s.total+' / 200'
    const detail=document.createElement('small')
    detail.textContent='LINIA '+s.line+'  ·  KĄT '+s.angle+'  ·  STYL '+s.style
    row.append(who,points,detail);table.append(row)
   }
  }
  const say=i=>{
   const p=order[i],role=tie?2:i,who=p.pilot||'original',line=lines[who]
   by('cupQuote').textContent=pilots[line[0]]+' „'+line[1+role]+'”'
   pod.dataset.speaker=i
   voice('play',Object.keys(lines).indexOf(who)*15+role*5)
  }
  by('cupQuote').textContent='Noty jury doliczone do wyniku.'
  if(race.jury){
   const s=race.jury[+room().guest]
   const ratios=[s.line/100,s.angle/50,s.style/50]
   const high=Math.max(...ratios)
   voice('judge',high>=.62?[6,14,22][ratios.indexOf(high)]:[7,15,23][ratios.indexOf(Math.min(...ratios))])
  }
  pod.dataset.speaker='';pod.classList.toggle('tie',tie)
  pod.showModal();pod.scrollTop=0
  cast={pair:order.map(p=>HERO[p.pilot]||'Z'),tie,age:0};painted=0
  show.begin(null,'','original',Date.now()%97)
  raf=requestAnimationFrame(paintPodium)
  talk=setTimeout(()=>{say(0);talk=setTimeout(()=>say(1),5100)},race.jury?4250:1100)
 }
 function draw(){
  if(!room())return
  const live=race?.phase==='live'
  const diff=time-performance.now()
  bar.hidden=false
  btn.disabled=busy||(!live&&!ready)
  btn.textContent=notice||(live?'⚑ DUAL   '+(room().guest?race.y:race.x)+' : '+(room().guest?race.x:race.y)+'  ▾':ready?'▶ START DUAL':'DUAL · CZEKAJ')
  by('cupFinish').disabled=busy||!ready||diff>0
  by('cupRestart').disabled=busy||!ready
  by('cupCancel').disabled=busy
  flag.hidden=!live||diff< -800
  if(!flag.hidden)flag.textContent=diff>0?Math.ceil(diff/1000):'BOKIEM!'
  if(!live)panel.hidden=true
 }
 function flash(msg){
  notice=msg;clearTimeout(again);again=setTimeout(()=>{notice='';draw()},2200);draw()
 }
 function receive(data,delay=0){
  if(data.now&&data.now<last)return
  if(data.now)last=data.now
  if(data.profile)peer=data.profile
  ready=!!data.ready
  const old=race
  race=data.race
  if(race?.phase==='live'){
   if(old?.id!==race.id){voice('load');close(list);close(pod);notice=''}
   time=performance.now()+race.start-data.now-Math.min(2500,delay/2)
  }
  if(race?.phase==='done'&&seen!==race.id&&peer){seen=race.id;podium()}
  if(old?.phase==='live'&&race?.phase!=='live'&&race?.phase!=='done')flash('DUAL anulowany')
  if(!ready&&data.profile&&!data.profile.dual&&!notice&&peer)btn.title='Obaj gracze muszą otworzyć najnowszą betę'
  stamp=performance.now()
  clearTimeout(alarm);alarm=setTimeout(()=>{if(performance.now()-stamp>8900){ready=false;draw()}},9000)
  draw()
 }
 async function act(op){
  const r=room()
  if(!r||busy)return
  busy=true;draw()
  const t=performance.now()
  try{
   const data=await request({action:'race',op,id:race?.id||'',code:r.code,guest:r.guest,key:r.key})
   if(room()===r)receive(data,performance.now()-t)
  }catch{if(room()===r)flash('Sprawdź połączenie 2/2')}
  finally{if(room()===r){busy=false;panel.hidden=true;draw()}}
 }
 btn.onclick=()=>{if(race?.phase==='live')panel.hidden=!panel.hidden;else act('start')}
 by('cupFinish').onclick=()=>act('finish')
 by('cupRestart').onclick=()=>act('restart')
 by('cupCancel').onclick=()=>act('cancel')
 return {receive,get contest(){
  if(race?.phase!=='live')return null
  return {id:race.id,mark:race.jury?.[+room().guest]||{line:0,angle:0,style:0,total:0}}
 },get running(){return race?.phase==='live'&&ready&&performance.now()>=time?race.id:null},get celebrating(){return pod.open},paint(){if(!flag.hidden)draw()},reset(){
  clearTimeout(alarm);clearTimeout(again);close(list);close(pod);stop()
  last=0;race=peer=null;notice=seen='';ready=busy=false;bar.hidden=panel.hidden=flag.hidden=true
 }}
}
