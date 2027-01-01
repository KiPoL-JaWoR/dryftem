// Beta i główna na GitHub Pages łączą się ze starymi serwerami i mają stare logowanie.
// Na Cloudflare te same pliki dostają nowy serwer i nowe logowanie dopiero przy budowaniu.
// Każdy fragment musi wystąpić dokładnie raz. Inaczej budowanie się zatrzyma, zamiast wydać grę z częścią starych adresów.
const stary='https://dryftem-top20.captivatingbug32.chatgpt.site',staryDuo='https://dryftem-duo.captivatingbug32.chatgpt.site'
const lista=serwer=>({
 'driver-profile.js':[
  ["const api='"+stary+"/beta/profile'","import {przygotuj} from '../narzedzia/klient/haslo.js'\nconst api='"+serwer+"/beta/profile'"],
  ['const result=await request(op,{nick:fields.nick.value,password:fields.password.value,remember,','const nick=fields.nick.value,klucz=await przygotuj(op,nick,fields.password.value,request)\n  const result=await request(op,{nick,...klucz,remember,'],
 ],
 'records.js':[["const url='"+stary+"/scores'","const url='"+serwer+"/scores'"]],
 'duo.js':[["const endpoint='"+staryDuo+"/duo'","const endpoint='"+serwer+"/duo'"]],
})
export function podmien(plik,kod,serwer){
 for(const [z,na] of lista(serwer)[plik]??[]){
  if(kod.split(z).length!==2)throw Error('Podmiana serwera nie pasuje do '+plik+': '+z.slice(0,60))
  kod=kod.replace(z,()=>na)
 }
 return kod
}
export const podmieniane=Object.keys(lista(''))
