const stock={turbo:false,lsd:false,hydro:false,angle:false,v8:false,light:false,
 spring:0,pressure:2.2,height:0,paint:'',rim:'',sticker:'',pipe:false,
 rhd:false,wear:false,smoke:true,flame:true,shake:false}
const parts=['turbo','lsd','hydro','angle','v8','light','spring','pressure','height']
const cache=new Map()
export function settings(id){
 if(!cache.has(id)){
  const s={...stock}
  try{
   const data=JSON.parse(localStorage.getItem('beta_ccg1_'+id))
   for(const k in s)if(typeof data?.[k]===typeof s[k])s[k]=data[k]
  }catch{}
  for(const [k,min,max] of [['spring',-2,2],['pressure',1.6,3],['height',-5,2]])
   if(!(s[k]>=min&&s[k]<=max))s[k]=stock[k]
  cache.set(id,s)
 }
 return cache.get(id)
}
export const modified=s=>parts.some(k=>s[k]!==stock[k])
export function spec(s,base,build){
 const mass=base.mass+(s.v8?52:0)+(s.turbo?17:0)-(s.light?110:0)
 const factor=(s.v8?1.26:1)*(s.turbo?1.32:1)
 return {mass,hp:Math.round(build.hp*factor)}
}
export function thermal(c,s,h,gas){
 const heat=Math.min(1,Math.abs(c.speed*Math.sin(c.slip))/10+c.spin*.38+c.circle*.65+c.lock*c.speed*.045)*(c.sandMask?.25:1)
 c.boost=(c.boost||0)+((gas?1:0)-(c.boost||0))*(1-Math.exp(-h*(gas?2.1:5)))
 if(!s.wear)return
 c.temp=(c.temp??24)+h*(heat*9.5-((c.temp??24)-24)*(.039+c.speed*.0015))
 c.wear=Math.min(1,(c.wear||0)+h*heat*(.003+Math.max(0,c.temp-85)*.00014))
 c.water=(c.water??82)+h*(gas?1.65+Number(s.turbo)*.37:0)-h*((c.water??82)-80)*(.035+c.speed*.003)
}
export function dynamics(c,s,base,build){
 if(!modified(s)&&!s.wear)return [base,build]
 const {mass}=spec(s,base,build)
 const power=(s.v8?1.26:1)*(s.turbo?1+.32*c.boost:1)*(c.water>115?.69:1)
 const grip=(1-(s.pressure-2.2)*.105-s.spring*.018)*(c.wear===1?.43:1-(c.wear||0)*.13-Math.max(0,(c.temp||0)-105)*.0015)
 return [{...base,mass,inertia:base.inertia*mass/base.mass*(1-s.spring*.037),grip:base.grip*grip,
  rack:base.rack*(s.angle?1.23:1),response:base.response*(s.v8?1.28:1),hp:base.hp*power,
  thrust:base.thrust*power*(s.v8?1.09:1),spin:base.spin*(s.lsd?1.1:1)},
  {...build,hp:build.hp*power,lag:build.lag*(s.v8?1.28:1)}]
}
export function install(dialog,id,name,base,build,apply){
 const s={...settings(id)}
 const items=(pairs)=>pairs.map(([k,title,detail])=>`<label><input type="checkbox" name="${k}"><span>${title}<small>${detail}</small></span></label>`).join('')
 const slider=(k,title,min,max,step,unit)=>`<label class="ccrange"><span>${title} <output id="out${k}"></output> ${unit}</span><input name="${k}" type="range" min="${min}" max="${max}" step="${step}"></label>`
 const select=(k,title,opts)=>`<label>${title}<select name="${k}"><option value="">Seria</option>${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`
 dialog.innerHTML=`<form><header><small>CLASSIC CUSTOMS GARAGE</small><button type="button" aria-label="Anuluj">×</button></header>
 <h2>${name}</h2><strong></strong><p></p><section>
 ${items([['turbo','Turbo +32%','Moc narasta z opóźnieniem'],['v8','Swap V8 +26%','Mocniejszy dół i bas · +52 kg'],['lsd','Ciaśniejsza szpera','Łatwiej utrzymać bok'],['hydro','Hydro Sport','Szybsze zerwanie przyczepności'],['angle','Większy skręt','Więcej miejsca na kontrę'],['light','Odchudzanie','−110 kg · szybsza reakcja']])}
 ${slider('pressure','Tył · ciśnienie',1.6,3,.1,'bar')}${slider('spring','Sztywność tyłu',-2,2,1,'')}${slider('height','Wysokość',-5,2,1,'cm')}
 </section><h3>Kabina · <span id="ccSide"></span></h3><section>
 ${items([['rhd','Przekładka JDM','Kierownica i fotel kierowcy po prawej']])}
 <small style="align-self:center;line-height:1.45;color:#bfd0e4">Widok zmienisz przyciskiem KABINA lub klawiszem C. Przekładka nie wpływa na ranking.</small>
 </section><h3>Wygląd</h3><section>
 ${select('paint','Lakier',[['#e64415','Lawa'],['#253bea','Kobalt'],['#e9edf4','Perła'],['#16191d','Grafit'],['#95ca19','Limonka']])}
 ${select('rim','Felgi',[['#d49335','Złote'],['#f7f8ff','Białe'],['#34353b','Grafitowe']])}
 ${select('sticker','Naklejka',['#DRYFTEM','ASPAL','BOKIEM!','CCG'].map(v=>[v,v]))}
 ${items([['pipe','Wydech XL','Większe końcówki']])}</section>
 <h3>Symulacja i efekty</h3><section>${items([['wear','Zużycie','Opony i silnik · nowy komplet na starcie'],['smoke','Dym z opon','Zależny od jakości grafiki'],['flame','Ogień i strzały','Przy odjęciu gazu'],['shake','Drgania kamery','Wysokie obroty']])}</section>
 <footer><button type="button" id="ccReset">Seria</button><button type="submit">Zamontuj ✓</button></footer></form>`
 const f=dialog.querySelector('form')
 function update(){
  f.querySelector('#ccSide').textContent=s.rhd?'prawa strona':'lewa strona'
  const stats=spec(s,base,build)
  f.querySelector('strong').textContent=build.hp+' → '+stats.hp+' KM   /   '+stats.mass+' kg'
  f.querySelector('p').textContent=modified(s)?'Trening · poza TOP 20 i rekordami serii':'Ustawienia seryjne · TOP 20'
  for(const k of ['pressure','spring','height'])f.querySelector('#out'+k).textContent=k==='pressure'?s[k].toFixed(1):s[k]
 }
 function fill(){
  for(const k in s){const el=f.elements.namedItem(k);if(el.type==='checkbox')el.checked=s[k];else el.value=s[k]}
  update()
 }
 f.oninput=({target:e})=>{s[e.name]=e.type==='checkbox'?e.checked:e.type==='range'?+e.value:e.value;update()}
 f.querySelector('header button').onclick=()=>dialog.close()
 f.querySelector('#ccReset').onclick=()=>{Object.assign(s,stock);fill();dialog.scrollTop=0}
 f.onsubmit=e=>{
  e.preventDefault();cache.set(id,s)
  try{localStorage.setItem('beta_ccg1_'+id,JSON.stringify(s))}catch{}
  apply();dialog.close()
 }
 fill();dialog.showModal();dialog.scrollTop=0
}
