// Prawdziwe konta i TOP 100 graczy (Worker dryftem-konta, baza dryftem-baza).
export const serwerGraczy='https://dryftem-konta.dryftem.workers.dev'
// Wersje gry, które umiemy zbudować.
// prywatna: wymaga logowania (Cloudflare Access). izolacja: osobne zapisy z wersja.js.
// serwer: budowanie podmienia stare adresy i logowanie (podmiany.mjs), a gra może łączyć się tylko z nim.
export const wersje={
 claude:{kod:'claude',worker:'dryftem-claude',prywatna:true,izolacja:true},
 chatgpt:{kod:'chatgpt',worker:'dryftem-chatgpt',prywatna:true,izolacja:true},
 wspolna:{kod:'wspolna',worker:'dryftem-wspolna',prywatna:true,izolacja:true},
 beta:{kod:'beta',worker:'dryftem-beta',prywatna:true,serwer:serwerGraczy},
 glowna:{kod:null,worker:'dryftem',serwer:serwerGraczy}, // katalog odczytujemy z <base> w głównym index.html
}
export const staryAdres='https://kipol-jawor.github.io'
export const serwery=['https://dryftem-serwer.dryftem.workers.dev','https://dryftem-top20.captivatingbug32.chatgpt.site','https://dryftem-duo.captivatingbug32.chatgpt.site']
