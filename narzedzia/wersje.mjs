// Prawdziwe konta i TOP 100 graczy (Worker dryftem-konta, baza dryftem-baza).
export const serwerGraczy='https://dryftem-konta.dryftem.workers.dev'
// Wersje gry, które umiemy zbudować.
// prywatna: wymaga logowania (Cloudflare Access). izolacja: osobne zapisy z wersja.js.
// serwer: budowanie podmienia adres serwera (podmiany.mjs), a gra może łączyć się tylko z nim.
// glowna: gra dla graczy na dryftem.pl. Kod z claude/, ale prawdziwe konta i bez izolacji zapisów.
// Publikujemy ją z gałęzi „glowna”, więc praca w claude/ nie zmienia gry, dopóki właściciel się nie zgodzi.
export const wersje={
 claude:{kod:'claude',worker:'dryftem-claude',prywatna:true,izolacja:true},
 chatgpt:{kod:'chatgpt',worker:'dryftem-chatgpt',prywatna:true,izolacja:true},
 wspolna:{kod:'wspolna',worker:'dryftem-wspolna',prywatna:true,izolacja:true},
 // Beta i główna: ten sam kod i te same konta. Beta idzie za gh-pages, główna czeka na zgodę właściciela.
 beta:{kod:'claude',worker:'dryftem-beta',prywatna:true,serwer:serwerGraczy},
 glowna:{kod:'claude',worker:'dryftem',serwer:serwerGraczy,adres:'https://dryftem.pl',
  // true: dryftem.pl pokazuje stronę „Trwają prace” (prace/) zamiast gry. Żeby otworzyć grę, wpisz false.
  przerwa:false},
}
// Pliki, których nie wydajemy w wersjach z kodu claude/: nie mamy praw do muzyki albo właściciel wycofał film.
export const wycofane=/^beta\/(?:vip\/|kipol-spontan\.mp4$|serce(?:-clean)?\.mp3$)/
// Zostaje w zamkniętej becie. Filmy z cudzą muzyką lub obrazem główna gra otwiera na YouTube i Instagramie,
// a scenki z nazwiskiem prawdziwej osoby (korespondent.mp3) w niej nie ma.
export const tylkoBeta=/^beta\/(?:(?:ziomek-film|ziomek-phone|tandem|kipol-2)\.mp4|korespondent\.mp3)$/
export const staryAdres='https://kipol-jawor.github.io'
export const serwery=['https://dryftem-serwer.dryftem.workers.dev','https://dryftem-top20.captivatingbug32.chatgpt.site','https://dryftem-duo.captivatingbug32.chatgpt.site']
