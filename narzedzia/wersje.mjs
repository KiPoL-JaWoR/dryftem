// Wersje gry, które umiemy zbudować. Adresy uzupełnimy po zakupie domeny.
// prywatna: wymaga logowania (Cloudflare Access) i izolacji zapisów z wersja.js.
export const wersje={
 claude:{kod:'claude',worker:'dryftem-claude',prywatna:true,izolacja:true},
 chatgpt:{kod:'chatgpt',worker:'dryftem-chatgpt',prywatna:true,izolacja:true},
 wspolna:{kod:'wspolna',worker:'dryftem-wspolna',prywatna:true,izolacja:true},
 beta:{kod:'beta',worker:'dryftem-beta',prywatna:true},
 glowna:{kod:null,worker:'dryftem'}, // katalog odczytujemy z <base> w głównym index.html
}
export const staryAdres='https://kipol-jawor.github.io'
export const serwery=['https://dryftem-serwer.dryftem.workers.dev','https://dryftem-top20.captivatingbug32.chatgpt.site','https://dryftem-duo.captivatingbug32.chatgpt.site']
