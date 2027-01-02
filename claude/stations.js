// Links to the broadcasters' players. No third-party requests before a click.
const stations=[
 ['Polski rap','Hip-Hop PL','hip-hop-pl'],
 ['Polski rap','Hip-Hop Klasyk','hip-hop-klasyk'],
 ['Polski rap','Hip-Hop Ulica','hip-hop-ulica'],
 ['Polski rap','RMF Polski Hip Hop','rmf-polski-hip-hop'],
 ['Metal','Classic Metal','classic-metal'],
 ['Disco polo','Disco Polo','disco-polo'],
 ['Disco polo','Disco Polo Classic','disco-polo-classic'],
 ['Pop','100% Hits','100-hits'],
 ['Pop','RMF 2 Pop','rmf-2-pop'],
 ['Rock','Polski Rock','polski-rock'],
 ['Rock','Classic Rock','classic-rock'],
 ['Dance','Dance','dance'],
 ['Dance','RMF MAXX Dance','rmf-maxx-dance'],
 ['Trance','Trance','trance'],
 ['Italo disco','Italo Disco','italo-disco']
]
const by=id=>document.getElementById(id)
const dialog=by('airPanel'),genre=by('airGenre'),station=by('airStation'),link=by('airLink'),radio=by('music')
const genres=[...new Set(stations.map(s=>s[0]))]
for(const g of genres)genre.add(new Option(g,g))
let pool=[],bag=[],last=''
function pick(){
 const [g,name,id]=stations.find(s=>s[2]===station.value)
 const rmf=id.startsWith('rmf-')
 link.href=(rmf?'https://www.rmfon.pl/stacja/':'https://open.fm/stacje-muzyczne/')+id
 by('airNow').textContent=g+'  /  '+(rmf?'RMF ON':'Open FM')
 last=id
}
function draw(){
 if(!bag.length)bag=pool.slice()
 const options=bag.filter(s=>s[2]!==last)
 const eligible=options.length?options:bag
 const chosen=eligible[Math.floor(Math.random()*eligible.length)]
 bag.splice(bag.indexOf(chosen),1)
 station.value=chosen[2]
 pick()
}
function tune(){
 pool=stations.filter(s=>!genre.value||genre.value===s[0])
 bag=[]
 station.replaceChildren()
 for(const [,name,id] of pool)station.add(new Option(name,id))
 by('airRandom').disabled=pool.length===1
 draw()
}
genre.onchange=tune
station.onchange=()=>{bag=bag.filter(s=>s[2]!==station.value);pick()}
by('airRandom').onclick=draw
by('airOpen').onclick=()=>{
 if(!pool.length)tune()
 dialog.showModal()
}
by('airBack').onclick=()=>dialog.close()
link.onclick=()=>{
 if(radio.getAttribute('aria-pressed')==='true')radio.click()
 dialog.close()
}
// The mix plays on YouTube, so the game radio goes quiet first.
by('vipLink').addEventListener('click',()=>{if(radio.getAttribute('aria-pressed')==='true')radio.click()})
// Keep game hotkeys away from the native selectors.
for(const el of [by('airOpen'),by('vipLink'),dialog])el.addEventListener('keydown',e=>{
 if(el===dialog||['Space','Enter'].includes(e.code))e.stopPropagation()
})
