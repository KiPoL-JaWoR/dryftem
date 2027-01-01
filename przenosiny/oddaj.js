// Stary adres: oddaje postępy gościa nowej stronie albo do pliku.
import {zbierz,paczka,opis,pobierz} from './zapisy.js'
import {NOWY} from './adres.js'
const el=id=>document.getElementById(id),powiedz=(t,zle)=>{el('stan').textContent=t;el('stan').className=zle?'zle':''}
let dane={}
try{dane=zbierz(localStorage)}catch{}
if(!Object.keys(dane).length)powiedz('W tej przeglądarce nie ma zapisanych postępów gościa.')
else{
 powiedz('Znalazłem Twoje postępy.')
 el('lista').replaceChildren(...opis(dane).map(t=>{const li=document.createElement('li');li.textContent=t;return li}))
 el('pobierz').hidden=false;el('przenies').hidden=!NOWY
}
el('pobierz').onclick=()=>pobierz(dane)
let okno,czekam
el('przenies').onclick=()=>{
 okno=window.open(NOWY+'/postepy.html','_blank')
 if(!okno){powiedz('Przeglądarka zablokowała nowe okno. Pobierz plik i wczytaj go na nowej stronie.',true);return}
 powiedz('Dokończ w nowym oknie.')
 clearTimeout(czekam);czekam=setTimeout(()=>powiedz('Nowa strona nie odpowiada. Pobierz plik i wczytaj go tam ręcznie.',true),60000)
}
window.addEventListener('message',e=>{
 if(!NOWY||e.origin!==NOWY||e.source!==okno)return
 if(e.data?.dryftem==='gotowe'){clearTimeout(czekam);okno.postMessage({dryftem:'postepy',paczka:paczka(dane)},NOWY)}
 if(e.data?.dryftem==='wczytane')powiedz('Gotowe. Postępy są na nowej stronie.')
})
