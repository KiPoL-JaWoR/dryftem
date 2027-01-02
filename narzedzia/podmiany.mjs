// Kod w claude/ łączy się z serwerem próbnym. Beta i główna to ten sam kod, ale z prawdziwym serwerem,
// który dostają dopiero przy budowaniu. Główna traci też napisy BETA.
// Każdy fragment musi wystąpić dokładnie raz. Inaczej budowanie się zatrzyma, zamiast wydać grę z częścią starych adresów.
const proba='https://dryftem-serwer.dryftem.workers.dev'
const serwer=s=>({'serwer.js':[["export const serwer='"+proba+"'","export const serwer='"+s+"'"]]})
const listy={beta:serwer,glowna:s=>({
 ...serwer(s),
 'driver-profile.js':[['garaż i postępy w becie.','garaż i postępy.']],
 'workshop.js':[[" if($('#report'))reportUI(panel)\n",'']],
 'index.html':[['<html lang="pl">','<html lang="pl" data-publiczna>'],['src="../beta/ziomek-film.mp4" aria-label="Patyk i reakcja Ziomka"','aria-label="Film"'],[' src="../beta/tandem.mp4"',''],['<strong>Drift w tandemie</strong><small>INTRO GRY</small>','<strong>Drift w tandemie</strong><small>INTRO GRY · INSTAGRAM</small>'],['<title>BETA · ','<title>'],['#DRYFTEM / BETA · OPCJE','#DRYFTEM · OPCJE'],
  ['</b>DRYFTEM <small>BETA</small>','</b>DRYFTEM'],['#DRYFTEM &nbsp; / &nbsp; BETA · FIZYKA','#DRYFTEM &nbsp; / &nbsp; FIZYKA'],
  ['#DRYFTEM / BETA · TOP 100','#DRYFTEM · TOP 100'],['<small class="lime">#DRYFTEM / BETA</small>','<small class="lime">#DRYFTEM</small>']],
})}
// Fragmenty index.html, które zostają tylko w zamkniętej becie.
const beta=/<!--tylko beta-->[\s\S]*?<!--\/tylko beta-->/g
export function podmien(wersja,plik,kod,adres){
 if(wersja==='glowna'&&plik==='index.html'){
  if(kod.match(beta)?.length!==2)throw Error('W index.html powinny być dwa fragmenty „tylko beta”')
  kod=kod.replace(beta,'')
 }
 for(const [z,na] of listy[wersja](adres)[plik]??[]){
  if(kod.split(z).length!==2)throw Error('Podmiana dla wersji '+wersja+' nie pasuje do '+plik+': '+z.slice(0,60))
  kod=kod.replace(z,()=>na)
 }
 return kod
}
export const podmieniane=wersja=>Object.keys(listy[wersja](''))
