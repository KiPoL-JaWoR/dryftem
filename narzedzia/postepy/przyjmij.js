// Nowy adres: przyjmuje postępy ze starej strony albo z pliku.
import {STARY,sprawdz,zapisz,zbierz,opis,pobierz} from './zapisy.js'
const el=id=>document.getElementById(id)
let nowe
const powiedz=(t,zle)=>{el('stan').textContent=t;el('stan').className=zle?'zle':''}
function lista(gdzie,dane){gdzie.replaceChildren(...opis(dane).map(t=>{const li=document.createElement('li');li.textContent=t;return li}))}
function pokaz(paczka){
 try{nowe=sprawdz(paczka)}catch(e){powiedz(e.message,true);return}
 const tu=zbierz(localStorage),zajete=Object.keys(nowe).filter(k=>k in tu&&tu[k]!==nowe[k])
 lista(el('przychodzi'),nowe);el('nowe').hidden=false
 el('kopia').hidden=el('konflikt').hidden=!zajete.length
 if(zajete.length)lista(el('obecne'),tu)
 el('wczytaj').textContent=zajete.length?'Zastąp postępy na tej stronie':'Wczytaj postępy'
 powiedz('Sprawdź, czy to Twoje postępy.')
}
el('wczytaj').onclick=()=>{
 try{zapisz(localStorage,nowe)}catch(e){powiedz(e.message,true);return}
 el('nowe').hidden=true;el('graj').hidden=false
 powiedz('Gotowe. Postępy są na nowej stronie. Jeśli masz konto, zaloguj się ponownie.')
 window.opener?.postMessage({dryftem:'wczytane'},STARY)
}
el('kopia').onclick=()=>pobierz(zbierz(localStorage))
el('plik').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 if(f.size>2e6){powiedz('Plik jest za duży.',true);return}
 try{pokaz(JSON.parse(await f.text()))}catch{powiedz('To nie jest plik z postępami #DRYFTEM.',true)}
 e.target.value=''
}
// Przyjmujemy dane tylko od naszej starej strony, która sama otworzyła to okno.
window.addEventListener('message',e=>{if(e.origin===STARY&&e.source===window.opener&&e.data?.dryftem==='postepy')pokaz(e.data.paczka)})
if(window.opener){powiedz('Czekam na postępy ze starej strony…');window.opener.postMessage({dryftem:'gotowe'},STARY)}
