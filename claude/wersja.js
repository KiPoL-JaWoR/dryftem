// Izolacja wersji roboczych. Ten sam plik działa w claude/, chatgpt/ i wspolna/.
// W beta/ i w wersji głównej nic nie robi, więc można kopiować cały kod bez zmian.
// Pod osobnym adresem nie ma katalogu, więc nazwę wpisuje budowanie: <script data-wersja="claude">.
;(()=>{
 const names={claude:'CLAUDE',chatgpt:'CHATGPT',wspolna:'WSPÓLNA'}
 const id=document.currentScript?.dataset.wersja||location.pathname.split('/').slice(-2)[0]
 const name=names[id]
 if(!name)return

 // Osobne zapisy: garaż, kariera i ustawienia nie mieszają się z betą graczy.
 try{
  const real=window.localStorage,prefix=id+':'
  const keys=()=>Object.keys(real).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))
  const api={
   getItem:k=>real.getItem(prefix+k),
   setItem:(k,v)=>real.setItem(prefix+k,v),
   removeItem:k=>real.removeItem(prefix+k),
   key:i=>keys()[i]??null,
   clear:()=>keys().forEach(k=>real.removeItem(prefix+k)),
  }
  const store=new Proxy({},{
   get:(_,k)=>typeof k!=='string'?undefined:k==='length'?keys().length:Object.hasOwn(api,k)?api[k]:api.getItem(k)??undefined,
   set:(_,k,v)=>{api.setItem(k,v);return true},
   has:(_,k)=>typeof k==='string'&&(k in api||api.getItem(k)!==null),
   deleteProperty:(_,k)=>{api.removeItem(k);return true},
   ownKeys:keys,
   getOwnPropertyDescriptor:(_,k)=>{
    const value=typeof k==='string'?api.getItem(k):null
    return value===null?undefined:{value,writable:true,enumerable:true,configurable:true}
   },
  })
  Object.defineProperty(window,'localStorage',{configurable:true,value:store})
 }catch{}

 // Dotyczy prawdziwego serwera. Wersja Claude łączy się z serwerem próbnym (serwer.js), więc działają w niej konta i zapis wyników.
 // Ranking graczy tylko do odczytu, konta wyłączone. Pokoje online działają normalnie.
 const server='https://dryftem-top20.captivatingbug32.chatgpt.site/'
 const send=window.fetch.bind(window)
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}})
 let details={}
 window.fetch=async(input,init)=>{
  const url=new URL(input instanceof Request?input.url:input,document.baseURI).href
  if(!url.startsWith(server))return send(input,init)
  if(url.includes('/profile'))return reply({error:'W wersji testowej konta są wyłączone. Wybierz „Graj jako gość”.'},503)
  if((init?.method||'GET')==='GET')return send(input,init)
  const data=JSON.parse(init.body)
  if(data.action==='begin'){
   const {track,mode,setup}=data
   details={track,mode,setup}
   return reply({run:'test'})
  }
  // Wynik testowy widać tylko w tej tabeli. Nie trafia na serwer.
  let rows=[]
  try{rows=(await (await send(url,{credentials:'omit',cache:'no-store'})).json()).rows||[]}catch{}
  rows.push({id:'test',nick:data.nick+' · TEST',points:data.points,tune:data.tune,...details})
  rows.sort((a,b)=>b.points-a.points)
  return reply({id:'test',rows:rows.slice(0,100)})
 }

 document.documentElement.dataset.wersja=id
 document.title=document.title.replace('BETA',name)
 document.addEventListener('DOMContentLoaded',()=>{
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
  while(walk.nextNode()){
   const node=walk.currentNode
   if(!/^(SCRIPT|STYLE)$/.test(node.parentNode.nodeName)&&/\bBETA\b/.test(node.data))node.data=node.data.replace(/\bBETA\b/g,name)
  }
 })
})()
