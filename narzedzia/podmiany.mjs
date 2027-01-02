// Kod bety łączy się ze starymi serwerami i ma stare logowanie, a kod claude/ z serwerem próbnym.
// Wydania dla graczy dostają prawdziwy serwer dopiero przy budowaniu.
// Każdy fragment musi wystąpić dokładnie raz. Inaczej budowanie się zatrzyma, zamiast wydać grę z częścią starych adresów.
const stary='https://dryftem-top20.captivatingbug32.chatgpt.site',staryDuo='https://dryftem-duo.captivatingbug32.chatgpt.site'
const proba='https://dryftem-serwer.dryftem.workers.dev'
const listy={beta:serwer=>({
 'driver-profile.js':[
  ["const api='"+stary+"/beta/profile'","import {przygotuj} from '../narzedzia/klient/haslo.js'\nconst api='"+serwer+"/beta/profile'"],
  ['const result=await request(op,{nick:fields.nick.value,password:fields.password.value,remember,','const nick=fields.nick.value,klucz=await przygotuj(op,nick,fields.password.value,request)\n  const result=await request(op,{nick,...klucz,remember,'],
 ],
 'records.js':[["const url='"+stary+"/scores'","const url='"+serwer+"/scores'"]],
 'duo.js':[["const endpoint='"+staryDuo+"/duo'","const endpoint='"+serwer+"/duo'"]],
}),claude:serwer=>({
 'serwer.js':[["export const serwer='"+proba+"'","export const serwer='"+serwer+"'"]],
 'driver-profile.js':[['garaż i postępy w becie.','garaż i postępy.']],
 'index.html':[['<title>BETA · ','<title>'],['#DRYFTEM / BETA · OPCJE','#DRYFTEM · OPCJE'],
  ['</b>DRYFTEM <small>BETA</small>','</b>DRYFTEM'],['#DRYFTEM &nbsp; / &nbsp; BETA · FIZYKA','#DRYFTEM &nbsp; / &nbsp; FIZYKA'],
  ['#DRYFTEM / BETA · TOP 100','#DRYFTEM · TOP 100'],['<small class="lime">#DRYFTEM / BETA</small>','<small class="lime">#DRYFTEM</small>']],
})}
export function podmien(zrodlo,plik,kod,serwer){
 for(const [z,na] of listy[zrodlo](serwer)[plik]??[]){
  if(kod.split(z).length!==2)throw Error('Podmiana serwera nie pasuje do '+plik+': '+z.slice(0,60))
  kod=kod.replace(z,()=>na)
 }
 return kod
}
export const podmieniane=zrodlo=>Object.keys(listy[zrodlo](''))
