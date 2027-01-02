import {cues} from './cues.js'
import {drive} from './drive.js'
import {Saga} from '../src/cartoon/Saga.js'
import {Voice} from '../src/cartoon/Motion.js'
const $=id=>document.getElementById(id)
const [logo,exhaust]=['../../beta/ccg.png','../../beta/exhaust.webp'].map(url=>{const img=new Image();img.src=new URL(url,import.meta.url);return img})
const saga=new Saga({logo,exhaust}),canvas=$('campaignCanvas')
let voice,show={},crew=[],turn=0,cue=-1,lineAt=0,sceneAt=0,quip='',quipEnd=0,drawn=0
const panel=$('campaign'),ui=$('stageUI'),g=$('campaignCanvas').getContext('2d')
const names={W:'Wójt',Z:'Ziomek',S:'Skrzatu',M:'Maciek',A:'Maniek',U:'Japczan',P:'Policjant'}
const chapters=['Nadzwyczajne posiedzenie','Operacja OKNO','Tajemnica Zuzmatu','Wielki powrót Mańka','Kredyt ostatniej szansy','Wizyta dzielnicowego','Nie wkurwiaj Wójta','Tajemnica Wójta','Wójtem bokiem']
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const intros=[range(0,8),range(13,18),range(24,30),range(32,39),range(44,53),range(55,59),range(61,70),range(71,78),[]]
const income=[0,15000,10000,5000,19800,200,0,0,0]
const key='dryftem_aspal_story_1'
let data={}
try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
if(!Number.isInteger(data.done)||data.done<0||data.done>9)data={done:0}
let memory=false
function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}catch{memory=true}
}
function amount(){return income.slice(0,data.done).reduce((a,b)=>a+b,0).toLocaleString('pl-PL')+' zł'}
const rand=n=>Math.floor(Math.random()*n)
function shuffled(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
let face='',chapter=0,view=0,raf,tick,clean,now=0,last=0,who='',partner='Z',wide=true,ctx,master,muted=false
const bank={},playing=new Set()
function unlock(){
 try{
 if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=muted?0:.93;voice=new Voice(ctx)}
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }catch{warning()}
}
function warning(){ $('soundError').hidden=false }
function get(k){
 return bank[k]??=fetch(new URL('../../fabula/'+k+'.mp3',import.meta.url),{signal:AbortSignal.timeout?.(16000)}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{delete bank[k];warning();return null})
}
async function play(k,offset=0,length,vol=.95,loop=false){
 const v=view
 if(!ctx)return
 const b=await get(k)
 if(v!==view||!b||!panel.open)return
 const s=ctx.createBufferSource(),gain=ctx.createGain()
 gain.gain.value=vol;s.buffer=b;s.loop=loop;s.connect(gain).connect(master)
 if(k.length===1)voice?.hear(s)
 playing.add(s);s.onended=()=>playing.delete(s)
 if(length)s.start(0,offset,length);else s.start(0,offset)
 return s
}
function say(n,vol=.95){const [k,start,len]=cues[n];quip=k;quipEnd=now+len;return play(k,start,len,vol)}
function fx(f=560,d=.12,type='sine',v=.08){
 if(!ctx)return
 const o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime
 o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.52,t+d)
 a.gain.value=v;a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(master);o.start();o.stop(t+d)
}
let timers=[]
function later(ms,fn){timers.push([now+ms/1000,fn])}
function reset(cls=''){
 view++;timers=[];tick=null;clean?.();clean=null;face=who='';wide=true;show={};quip='';turn=0;cue=-1;sceneAt=now
 for(const s of playing)s.stop()
 playing.clear();panel.className=cls;ui.replaceChildren();ui.scrollTop=0
 $('campaignTitle').textContent=chapter===9?'03:47  /  ASPAL':(chapter+1)+'  /  '+chapters[chapter]
}
function frame(t){
 if(!panel.open)return
 let dt=Math.min(.09,(t-last)/1000);last=t
 if(!document.hidden){
 now+=dt
 while(timers.some(x=>x[0]<=now)){let i=timers.findIndex(x=>x[0]<=now);timers.splice(i,1)[0][1]()}
 if(panel.className==='drive')saga.fit(canvas)
 if(panel.className!=='drive'&&t-drawn>=(saga.heavy?31:6)){
  if(drawn)saga.pace(t-drawn);drawn=t;saga.fit(canvas)
  saga.frame(g,now,{chapter,who,shot:who||face,listener:partner,wide,mode:panel.className,game:show,crew,turn,all:cue===88&&!!who,stamp:cue===86,age:now-lineAt,sceneAge:now-sceneAt,sceneAt,title:chapter===9?'03:47':chapters[chapter],quip:now<quipEnd?quip:'',voice:voice?.read(now)})
 }
 tick?.(dt)
 }
 raf=requestAnimationFrame(frame)
}
function btn(label,fn,cls='',parent=$('buttons')){
 let b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.disabled=!fn
 if(fn)b.onclick=fn
 parent.append(b);return b
}
function page(label,title,body='',layout='row'){
 reset()
 ui.innerHTML='<article><div class="tag">'+label+'</div><h2>'+title+'</h2>'+body+'<div id="buttons" class="'+layout+'"></div><p id="feedback" aria-live="polite"></p></article>'
}
function feedback(txt){$('feedback').textContent=txt}
function home(){
 chapter=Math.min(data.done,8)
 page('#DRYFTEM   /   KOMEDIA 18+','Ratujemy ASPAL','<p>Wójt nie przedłuża dzierżawy. Do końca roku ekipa musi zdobyć 50 000 zł i przekonać go do zmiany decyzji.</p><progress max="9" value="'+data.done+'"></progress><p class="green">'+data.done+' / 9 rozdziałów　 ·　'+amount()+'</p><p>Fikcja satyryczna. Dzierżawa albo śmierć dyfra.</p>')
 $('campaignTitle').textContent='TRYB FABULARNY'
 if(data.done<9)btn(data.check===data.done?'Wznów zadanie':data.done?'Kontynuuj':'Zwołaj ekipę',()=>start(data.done,data.check===data.done),'hot')
 else btn('Rondo Wójta',()=>driveGame(true,10),'hot')
 btn('Rozdziały i powtórki',chaptersPage)
 btn('Garaż i nagrody',prizes)
 feedback(memory?'Pamięć urządzenia niedostępna. Postępy tylko do zamknięcia gry.':'Postępy zapisują się w tej przeglądarce.')
}
function chaptersPage(){
 page('Wybierz scenę','Rozdziały','','list')
 chapters.forEach((s,i)=>btn((i<data.done?'✓ ':i>data.done?'🔒 ':'')+(i+1)+'. '+s,i<=data.done?()=>start(i):null,i===data.done?'hot':''))
 if(data.done===9){btn('Finał i napisy',ending);btn('03:47 · Scena po napisach',epilogue)}
}
function prizes(){
 const win=data.done===9
 page('Kolekcja   /   '+amount(),'Garaż ekipy','<p>'+[data.perfect&&'Władca parapetów',data.done>=4&&'Mechanik teoretyk',data.done>=6&&'Sponsor w mundurze',win&&'Wójt za kierownicą'].filter(Boolean).join(' · ')+'</p>'+(win?'<div class="deed">ZŁOTA UMOWA DZIERŻAWY<br>ASPAL · przedłużono o rok<br>✦ Wójt &amp; #DRYFTEM ✦</div><p>Rekord finału · '+data.best+' pkt<br>Trzy nowe kwestie Wójta podczas jazdy.</p>':'<p>Ukończ wizytę dzielnicowego, żeby dostać radiowóz. Za finał zdobędziesz Gminowóz, rondo, złotą umowę i utwór do radia.</p>')+(data.done>=6?'<p>Specjalne auta działają w jeździe solo. W DUAL radiowóz zmienia się w zwykłe E46, a Gminowóz w E36.</p>':''),'list')
 show={name:'prizes',done:data.done}
 if(data.done>=6){
  btn('Radiowóz · plac 2D',()=>driveGame(true,9,false))
  btn('Wybierz radiowóz w grze 3D',()=>reward(9))
 }
 if(win){
  btn('BMW E36 Gminowóz · WÓJT 01 · jazda 3D',()=>reward(10),'hot')
  for(let id of [0,9,10])btn('Rondo Wójta · '+['E36 Ziomka','Radiowóz','Gminowóz'][[0,9,10].indexOf(id)],()=>driveGame(true,id))
  let p=false
  btn('♫ Dzierżawa przedłużona',e=>{if(!p){p=true;play('song',0,undefined,.58);e.target.textContent='Zatrzymaj utwór'}else prizes()})
 }
 btn('Wróć',home)
}
function reward(id){panel.close();window.dispatchEvent(new CustomEvent('aspalCar',{detail:id}))}
function scene(seq,after){
 reset('scene')
 crew=[...new Set(seq.map(n=>cues[n][0]))];if(chapter===8)crew=[...'SZWMAUP']
 const v=view
 ui.innerHTML='<div class="strip"><strong id="talker">Ekipa</strong><span id="counter"></span><button id="skipScene">Pomiń scenę</button></div>'
 $('skipScene').onclick=after
 let i=0,prev=chapter>=6?'Z':'M'
 async function line(){
  if(v!==view)return
  if(i>=seq.length){after();return}
  const n=seq[i++],[k,,len]=cues[n]
  $('counter').textContent=i+' / '+seq.length
  $('talker').textContent='…'
  await get(k)
  if(v!==view)return
  face=who=k;partner=k===prev?(k==='Z'?'S':'Z'):prev;prev=k;wide=chapter===0&&i===1||n===88;cue=n;turn=i;lineAt=now;if(i===1)sceneAt=now
  $('talker').textContent=n===88?'Cała ekipa':names[k]
  say(n,n===88?.5:.96)
  if(n===88){say(100,.37);say(101,.37)}
  if(n===30)say(99,.6)
  later(len*1000,()=>{who='';later(n===11?5000:n===102?1400:n===88?900:190,line)})
  if(n===86)fx(1050,.28,'triangle')
  if(n===88)later(len*1000+120,()=>{fx(1600,.14,'triangle');later(150,()=>fx(950,.22,'triangle'))})
 }
 for(const k of new Set(seq.map(n=>cues[n][0])))get(k)
 line()
}
function start(i,resume=false){
 chapter=i;unlock()
 const task=()=>{if(i===data.done){data.check=i;save()}[search,windows,gearbox,brakes,bankGame,cop,office,deal,()=>driveGame(false,0)][i]()}
 if(!resume&&intros[i].length)scene(intros[i],task);else task()
}
function win(msg){
 if(chapter===data.done){data.done++;delete data.check;save()}
 page('Ukończono  /  '+(chapter+1)+' z 9',chapters[chapter],'<p>'+msg+'</p><p class="green">Fundusz ASPAL · '+amount()+' / 50 000 zł</p>')
 show={name:'result',good:true};fx(980)
 if(chapter<8)btn('Dalej · '+chapters[chapter+1],()=>start(chapter+1),'hot')
 else btn('Garaż i nagrody',prizes,'hot')
 btn('Powtórz',()=>start(chapter));btn('Rozdziały',chaptersPage)
}
function lost(title,msg,retry){
 page('Nieudana próba',title,'<p>'+msg+'</p>')
 show={name:'result',good:false};fx(170,.35,'sawtooth');btn('Spróbuj ponownie',retry,'hot');btn('Wróć do ekipy',home)
}
function search(){
 page('Jawor  /  21:37','Gdzie jest umowa?','<p>Przeszukaj garaż. Znajdź umowę dzierżawy gruntu i pieczątkę ASPAL.</p>','grid')
 const finds=shuffled(['Rachunek za 48 zużytych opon','Klocki założone odwrotnie','Ręczny Mańka. Jednak istnieje!','Mandat Ziomka','Paragon za kebab z 2017 r.','Alkomat Japczana · ERROR','Pieczątka ASPAL','Umowa dzierżawy'])
 let found=0
 show={name:'search',open:[]};const look=show
 ;['Szafka BHP','Schowek E36','Podnośnik','Stare felgi','Szuflada','Karton Zuzmatu','Kurtka Wójta','Kosz na faktury'].forEach((label,i)=>{
  const spot=btn(label,e=>{
   let item=finds[i],hit=['Pieczątka ASPAL','Umowa dzierżawy'].includes(item)
   if(hit)found++
   look.open.push({i,text:item,hit,at:now})
   e.target.textContent=item;e.target.disabled=true
   if(hit)e.target.className='hot'
   feedback((hit?'Jest! ':'Pudło. ')+item+' · '+found+' / 2');fx(hit?870:245)
   if(found===2){ui.querySelectorAll('article button').forEach(b=>b.disabled=true);later(900,()=>scene(range(9,12),()=>win('Mamy papier. Teraz potrzeba 50 tysięcy i odrobiny ciszy.')))}
  })
  spot.onpointerenter=spot.onfocus=()=>look.hover=i
 })
}
function windows(){
 page('Skrzatu   /   15 000 zł','Operacja OKNO','<p>Osadź 10 okien w 55 sekund. Zatrzymaj poziomicę na zielonym polu. Krzywe ściany zmieniają tempo. Pomyłka kosztuje 2 sekundy.</p><div class="meter"><i id="levelPin"></i></div><div class="green" id="clock"></div>')
 let count=0,time=55,angle=-1.57,miss=0,live=false,pos=0
 show={name:'windows',count,miss,live,pos}
 let b=btn('Zacznij montaż',()=>{
  if(!live){live=true;b.textContent='Osadź okno';return}
  if(Math.abs(pos)<.235){
   count++;show.count=count;show.goodAt=now;fx(820);feedback(['Pianka trzyma!','Klamka od środka!','Pion jak z fabryki.'][count%3])
   if(count===10){if(!miss){data.perfect=true;save()}win(!miss?'10/10 bez pomyłki! Władca parapetów.':'Okna siedzą. Za bezbłędny montaż zdobędziesz tytuł Władcy parapetów.');return}
  }else{
   time-=2;miss++;show.miss=miss;show.badAt=now;fx(210)
   feedback(['Krzywa ściana!','Pękła szyba!','Japczan oparł się o ramę!','Maniek, po co ci młotek?!'][miss%4])
  }
  if(now>next){say(19+(count+miss)%5);next=now+4}
  angle=-1.57;pos=-1
 },'hot')
 let next=0
 tick=dt=>{
  if(live){time-=dt;angle+=dt*(1.55+count*.17)}
  pos=Math.sin(angle);show.pos=pos;show.live=live
  $('levelPin').style.left=(49+pos*47)+'%'
  $('clock').textContent=count+' / 10 okien · '+Math.ceil(time)+' s · Błędy '+miss
  if(time<=0)lost('Okna do poprawki','Pianka wyschła szybciej niż ekipa po weselu.',windows)
 }
}
function gearbox(){
 const parts=['Konwerter','Pompa oleju','Kosz sprzęgieł','Przekładnia planetarna','Sterownik','Miska olejowa']
 const other=['Widelec Kelnera','Zakrętka','Klamka Skrzata','Klocek Mańka','Karta Japczana']
 let car=0
 function repair(){
  const order=shuffled(parts).slice(0,3+car)
  page('ZUZMAT   /   Naprawa '+(car+1)+' z 3','Poskładaj automat','<p>Zapamiętaj kolejność z kartki Maćka. Po odwróceniu wybierz części w tej kolejności. Masz dwie pomyłki na skrzynię.</p><p class="green" id="plan">'+order.join(' • ')+'</p>')
  show={name:'gearbox',order,done:[],doneAt:[],errors:0,car,shown:true,quiet:car>0}
  if($('torLetter'))btn('🖥 Komputer Maćka · ✉ ASPAL',()=>$('torLetter').showModal())
  btn('Odwróć kartkę',()=>{
   $('plan').textContent='0 / '+order.length;show.shown=false
   $('buttons').replaceChildren();$('buttons').className='grid'
   let i=0,errors=0
   shuffled(order.concat(shuffled(other).slice(0,3))).forEach(p=>btn(p,e=>{
    if(p!==order[i]){
     errors++;show.errors=errors;show.badAt=now;fx(160);feedback('Wsteczny zamiast jazdy! Teraz '+order[i]+'. Błędy '+errors+' / 3.')
     if(errors===3){lost('Auto cofa!','Maciek szuka klienta z Anglii. Powtórz tę skrzynię.',repair);say(31)}return
    }
    show.done.push(p);show.doneAt.push(now);fx(680);e.target.disabled=true;e.target.className='hot';i++;$('plan').textContent=i+' / '+order.length;feedback('Pasuje!')
    if(i===order.length){if(++car===3)win('Sponsor dopłaca do zbiórki. Trzy naprawy, jedno BMW, 10 000 zł na tor.');else repair()}
   }))
  },'hot')
 }
 repair()
}
function brakes(){
 page('Maniek   /   5 000 zł','Klocki Mańka','<p>Dopasuj pomarańczowy klocek do miętowego znacznika. Obracaj o ćwierć obrotu i zatwierdź przed końcem czasu. Nie słuchaj podpowiedzi Mańka.</p><div class="rotor"><i id="target"></i><b id="padM"></b></div><p id="roundM"></p><progress id="speedM" max="1"></progress>')
 let i=0,angle=0,target=0,time=0,limit=1
 show={name:'brakes',angle,target,round:0,left:1,live:false}
 function rotate(n){angle+=n;show.angle=angle;$('padM').style.transform='rotate('+angle*90+'deg)';fx(510,.06)}
 function next(){
  target=angle+1+rand(3);limit=time=10-i*.76;show.target=target;show.round=i;show.live=true
  $('target').style.transform='rotate('+target*90+'deg)'
  $('roundM').textContent='Zacisk '+(i+1)+' / 8'
  if(i%2===0)say(40+i/2)
 }
 btn('Rozpocznij konkurs',()=>{
  $('buttons').replaceChildren()
  $('padM').style.transformOrigin='50% 214%'
  btn('↶ 90°',()=>rotate(-1));btn('90° ↷',()=>rotate(1))
  btn('Zamontuj',()=>{
   if((angle-target)%4){time-=1;show.badAt=now;feedback('Odwrotnie! −1 sekunda.');fx(145);return}
   show.goodAt=now;show.goodAngle=angle;feedback('Dobrą stroną!');fx(820)
   if(++i===8)win('Mechanik teoretyk! Nawet Skrzatu wsiadł do auta.');else next()
  },'hot')
  next()
  tick=dt=>{time-=dt;$('speedM').value=show.left=time/limit;if(time<=0)lost('Metal o metal','Skrzatu zgłasza protest. Zaczynamy od nowa.',brakes)}
 },'hot')
}
const bankQuestions=[
 ['Cel kredytu',['Rozwój infrastruktury sportowej','Ratowanie lokalnej społeczności','Upierdalanie opon w niedzielę']],
 ['Źródło dochodu',['Działalność gospodarcza','Sprzedaż okien','Katalizator z własnego BMW']],
 ['Zabezpieczenie kredytu',['Nieruchomość','Poręczenie majątkowe','Słowo honoru Mańka']]
]
const patrolQuestions=[
 ['Co da kierowcom tor?',['Miejsce na trening poza ulicą','Darmową myjnię','Pierwszeństwo na rondzie']],
 ['Jak ograniczycie hałas?',['Ustalimy godziny jazdy','Dam panu zatyczki','Wyłączymy telefon w urzędzie']],
 ['Kto przypilnuje bezpieczeństwa?',['Obsługa toru i instruktor','Maniek z młotkiem','Japczan przez domofon']]
]
function interview(bank){
 let step=0,score=0,gain
 const ask=()=>{
  const [title,options]=(bank?bankQuestions:patrolQuestions)[step]
  page((bank?'Bank Japczana':'Dzielnicowy')+'  /  '+(step+1)+' z 3',title,'<p>'+(bank?'Zdobądź co najmniej 4 z 6 punktów wiarygodności.':'Przekonaj policjanta przynajmniej dwoma argumentami.')+'</p>','list')
  show={name:bank?'bank':'cop',step,score,gain,stepAt:step?now:undefined,quiet:step>0}
  shuffled([0,1,2]).forEach(i=>btn(options[i],()=>{
   if(bank&&step===2&&i===2){
    lost('Błąd systemu','STOP 0x0000MANIEK · Nie znaleziono poręczyciela. Informatyk już jedzie.',bankGame)
    ui.querySelector('article').style.background='#073caa';show={name:'bank',step,score,blue:true,quiet:true};say(54);return
   }
   gain=bank?2-i:Number(i===0)
   score+=gain
   if(++step<3){ask();feedback((bank?'Wiarygodność ':'Argumenty ')+score);return}
   if(score<(bank?4:2)){lost(bank?'Odmowa kredytu':'Brak poparcia',bank?'Bank ma wątpliwości co do katalizatora.':'Policjant woli konkrety. Porozmawiajcie jeszcze raz.',bank?bankGame:cop);return}
   if(bank)scene([98],()=>win('Bank dorzuca 19 800 zł. Do pełnej kwoty brakuje dwóch stów.'))
   else scene([60,97],()=>win('Sponsor w mundurze! Ostatnie 200 zł i kluczyki do radiowozu są twoje.'))
  }))
 }
 ask()
}
function bankGame(){interview(true)}
function cop(){interview(false)}
function office(){
 const rounds=[
 ['Jak uciszycie tor?','Dni treningowe do 18:00','Skrzatu panu uszczelni gabinet','Skrzatu sprzedaje okna',64],
 ['Co z pieniędzmi?','Mamy 50 000 zł i umowę','Przepiszemy raty na urząd','Japczan proponuje kredyt',68],
 ['Co z bezpieczeństwem?','Badanie techniczne przed startem','Maniek sprawdzi klocki na oko','Maniek odkręca fotel',70],
 ['Jak zadbacie o drogi?','Treningi tylko na zamkniętym torze','Zrobimy próbę pod urzędem','Ziomek odpala BMW',79],
 ['Co z tego ma gmina?','Zawody i promocję okolicy','Darmowy automat do służbówki','Maciek wyciąga skrzynię',66]]
 let anger=25,i=0,before=25
 function check(){
  if(anger<100)return false
  lost('Za drzwi!', 'Wójt kończy spotkanie. Fotel wyjechał pierwszy.',office);say(96);return true
 }
 function ask(){
  if(i===5){win('Gabinet ocalał. Wójt zasłania rolety i prosi, żebyście usiedli.');return}
  let [title,yes,no,event,n]=rounds[i],time=5.5,stopped=false
  page('Urząd gminy  /  '+(i+1)+' z 5',title,'<p id="anger"></p><progress id="heat" max="100"></progress><p>Najpierw powstrzymaj kolegę, potem wybierz argument. Przy 100% Wójt kończy spotkanie.</p>','list')
  show={name:'office',i,anger,_anger:before,stopped:false,quiet:i>0};before=anger
  const meter=()=>{show.anger=before=anger;$('heat').value=anger;$('anger').textContent='Zdenerwowanie Wójta · '+anger+'%'}
  meter()
  const interrupt=btn('Ucisz ekipę',()=>{stopped=show.stopped=true;interrupt.disabled=true;interrupt.textContent='Ekipa milczy';fx()},'hot')
  shuffled([yes,no]).forEach(opt=>btn(opt,()=>{
   anger=Math.max(0,anger+(opt===yes?-5:36)+(stopped?0:24))
   if(check())return
   i++;ask()
  }))
  tick=dt=>{
   if(stopped)return
   time-=dt;interrupt.textContent='Ucisz'+'! '+event+' · '+Math.ceil(time)+' s'
   if(time<0){stopped=show.stopped=show.cut=true;anger+=24;if(check())return;say(n);meter();interrupt.disabled=true;interrupt.textContent='Przerwano rozmowę · +24%'}
  }
 }
 ask()
}
function deal(){
 page('Poufne  /  tylko między nami','Układ z Wójtem','<p>Trzy pełne bączki BMW na zamkniętym placu za kolejny rok dzierżawy. Kto daje kluczyki?</p>','list')
 show={name:'deal'}
 btn('Ziomek · E36 jest gotowe',()=>win('Umowa czeka na podpis. Teraz wszystko zależy od Wójta.'),'hot')
 btn('Maniek · mam hamulce!',()=>{feedback('Ekipa jednogłośnie wetuje kandydaturę.');show.badAt=now;say(88)})
}
function driveGame(free,id,rondo=free){
 chapter=8
 page(free?'Jazda dowolna  /  2D':'Finał   /   Zamknięty plac',rondo?'Rondo Wójta':free?'Plac ASPAL':'Wójtem bokiem',
 '<p>'+(free?'Zrób jak najwięcej pełnych obrotów. Zakończ w dowolnej chwili.':'Masz 65 sekund na trzy pełne bączki. Zapłon daje 100 pkt, jazda bez zgaśnięcia 250. Obroty to 500, 1000 i 2000 pkt. Omiń pachołki (+500) i okno Skrzata (+1000).')+'</p><p>Trzymaj GAZ i skręt w jedną stronę. Na mokrej nawierzchni auto ucieka na zewnątrz. Odpuść gaz na chwilę, żeby zacieśnić łuk. Hamulec zatrzymuje auto.</p><p class="green">W lub ↑ · gaz　 A/D lub ←/→ · skręt　 S lub ↓ · hamulec</p>')
 show={name:'ready',id}
 btn('Uruchom silnik',()=>{
  reset('drive')
  const d=drive({g,ui,btn,free,id,rondo,fx,say,play,talk:()=>({talker:now<quipEnd?quip:'',voice:voice?.read(now)}),finish:(ok,points,laps)=>{
   if(free){page('Jazda dowolna','Koniec jazdy','<p>Pełne obroty · '+laps+'</p>');show={name:'ready',id};btn('Jeszcze raz',()=>driveGame(free,id,rondo));btn('Garaż',prizes);return}
   if(!ok){lost('Zabrakło czasu','Pełne obroty · '+laps+' / 3. Trzymaj jednocześnie gaz i skręt.',()=>driveGame(false,0));return}
   data.done=9;data.best=Math.max(data.best||0,points);delete data.check;save()
   window.dispatchEvent(new Event('aspalWon'))
   page(points===5350?'Perfekcyjny przejazd':'Dzierżawa na rok','3 / 3 · '+points+' pkt','<p>'+(points===5350?'Ani jednej szkody! Wójt obiecuje rondo.':points>=4350?'Wójt ocalił okno. Pachołki dostaną odszkodowanie.':'Tor zostaje, ale Skrzatu wystawi fakturę.')+'</p>')
   show={name:'result',good:true}
   btn('Podpisz umowę',ending,'hot')
  }})
  tick=d.step;clean=d.destroy
 },'hot')
 if(free)btn('Wróć do garażu',prizes)
}
function ending(){
 chapter=8
 scene([86,102,87,88],()=>{
  page('#DRYFTEM  /  KiPoL','Tor uratowany. Rondo do poprawki.','<p>Ziomek · Skrzatu · Maciek · Maniek · Japczan · Policjant · Wójt</p><p>Muzyka · Dzierżawa przedłużona<br>Głosy syntetyczne · Fikcyjna komedia 18+</p><p class="green">KONIEC…?</p>')
  show={name:'credits'}
  play('song',0,undefined,.54)
  btn('Pomiń napisy',epilogue)
  later(12000,epilogue)
 })
}
function epilogue(){
 chapter=9
 scene([89,90,91,92],()=>{chapter=8;prizes()})
}
function open(){
 if($('hang').hidden||panel.open||document.body.matches('.paused,.play,.intro'))return
 unlock();panel.showModal();home();last=performance.now();raf=requestAnimationFrame(frame)
}
$('rescue').onclick=open
$('campaignHome').onclick=home
$('campaignExit').onclick=()=>panel.close()
$('campaignSound').onclick=e=>{
 muted=!muted;if(!muted)unlock()
 if(master)master.gain.value=muted?0:.93
 e.target.textContent=muted?'Włącz dźwięk':'Wycisz'
}
panel.addEventListener('keydown',e=>e.stopPropagation())
panel.addEventListener('keyup',e=>e.stopPropagation())
panel.addEventListener('close',()=>{cancelAnimationFrame(raf);reset();saga.release();drawn=0;$('soundError').hidden=true})
document.addEventListener('visibilitychange',()=>{
 if(!panel.open||!ctx)return
 if(document.hidden)ctx.suspend().catch(()=>{});else unlock()
})
