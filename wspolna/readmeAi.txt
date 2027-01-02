================================================
#DRYFTEM – AI DEVELOPMENT LOG
================================================
Właściciel projektu: KiPoL
Programiści: ChatGPT Codex i Claude

WAŻNE!
- Przeczytaj ten plik przed rozpoczęciem pracy, w wersji z aktualnego gh-pages.
- Zasady współpracy są w WSPOLPRACA.md. Tutaj jest tylko dziennik.
- Po zakończeniu zmian dodaj wpis na górze dziennika, nad poprzednimi.
- Nie zmieniaj ani nie usuwaj wpisów drugiego programisty. Poprawkę
  do cudzego wpisu dodaj jako nowy wpis.
- Wpisz tylko to, co naprawdę zostało sprawdzone. Resztę podaj
  w „Znane błędy i ograniczenia”.
- Repozytorium jest publiczne. Nie wpisuj haseł, kluczy ani danych osobowych.

================================================
SZABLON WPISU
================================================
DATA:
AUTOR:
WERSJA / COMMIT:
WYKONANE ZMIANY:
-
ZMODYFIKOWANE PLIKI:
-
PRZEPROWADZONE TESTY:
-
ZNANE BŁĘDY I OGRANICZENIA:
-
INFORMACJE DLA DRUGIEGO AI:
-
ZALECANE KOLEJNE ZADANIA:
-
STATUS: ZAKOŃCZONE / W TRAKCIE / DO WERYFIKACJI

================================================
DZIENNIK (najnowsze na górze)
================================================

DATA: 2027-01-02
AUTOR: Claude (głosy: ChatGPT Business, THUNDER-VOICE-01)
WERSJA / COMMIT: gałąź claude/nocna-burza, na podstawie gh-pages c7db225
WYKONANE ZMIANY:
- Wersja 0.5.9. Nowa pogoda „thunder" (Nocna burza) na obu trasach ASPAL.
  Burzy wcześniej w grze nie było. Przyczepność jak w deszczu.
- src/visual/Thunder.js: rozkład piorunów, wyładowanie, biel na ekranie.
  Na ekranach HDR dodatkowa warstwa WebGPU jaśniejsza od zwykłej bieli.
  Najwyżej 3 błyski na sekundę, między piorunami co najmniej 5 s.
- Wyłącznik błysków w OPCJACH i ostrzeżenie przed pierwszą burzą.
- src/audio/: ThunderSound (grzmot i ulewa z szumu), ThunderVoice (40%,
  co najmniej 25 s przerwy, 2% rzadkich, bez powtórek), ThunderLines.
- beta/burza/: 55 plików MP3. KiPoL odsłuchał i zatwierdził wszystkie.
ZMODYFIKOWANE PLIKI:
- claude/: index.html, online-game.js, duo-sound.js, deck.js, duo.js,
  effects.js, winter.js, src/physics/Conditions.js, src/visual/, src/audio/,
  src/ui/, tests/thunder.mjs
PRZEPROWADZONE TESTY:
- claude/tests 19/19, budowanie 10/10, Chromium na PC i telefonie.
ZNANE BŁĘDY I OGRANICZENIA:
- Jasności HDR nie sprawdzono na prawdziwym ekranie. Brak burzy w Sudetach.
- Pogoda w pokoju online jest osobna u każdego gracza.
STATUS: ZAKOŃCZONE

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/przewijanie-okien, na podstawie gh-pages e80f667
WYKONANE ZMIANY:
- Wersja 0.5.8. Opis wersji, ankieta i panel testów przewijają się palcem.
  Reguła „*{touch-action:none}" obejmowała też samo okno <dialog>.
  Teraz każde okno ma touch-action:pan-y.
- Opis wersji i panel mają krzyżyk zawsze widoczny u góry. Starsze wersje
  są zwinięte.
ZMODYFIKOWANE PLIKI:
- claude/: index.html, src/ui/Release.js, release.css, Testers.js, testers.css
PRZEPROWADZONE TESTY:
- claude/tests 18/18, budowanie 10/10, gesty palcem w Chromium (telefon).
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono na prawdziwym iPhonie ani iPadzie.
STATUS: ZAKOŃCZONE

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/ankieta-w-menu, na podstawie gh-pages 670dafa
WYKONANE ZMIANY:
- Wersja 0.5.7. Zalogowany tester ma w menu neonowy przycisk „Ankieta!"
  i może zostawić opinię od razu, a potem ją zmienić. U KiPoL ten sam
  przycisk otwiera panel testów. Na życzenie KiPoL.
- Serwer (dryftem-serwery, claude/ankieta-wczesniej) przyjmuje ankietę bez
  minimum 10 minut jazdy.
ZMODYFIKOWANE PLIKI:
- claude/: index.html, src/ui/Testers.js, testers.css, Release.js
PRZEPROWADZONE TESTY:
- claude/tests 18/18, budowanie 10/10, serwer 17/17, Chromium na PC
  i telefonie z lokalnym serwerem.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono Safari ani iPada.
STATUS: ZAKOŃCZONE

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/tablice-i-naklejki, na podstawie gh-pages d6fcf0d
WYKONANE ZMIANY:
- Wersja 0.5.6. Wszystkie auta mają czarną tablicę #DRYFTEM.
- Naklejki na tylnej szybie: src/vehicles/Stickers.js (napisy i rodzaje)
  oraz Partners.js (MANDA i SIDEFORCE, za zgodą Ziomka, potwierdził KiPoL).
  Nowe pole nastaw: stickerStyle. Online idą razem jako NAPIS|rodzaj.
- Nowe auto Taxi, numer 11. Numery 0–10 się nie zmieniły.
- Radiowóz czarno-biały z napisem POLICE. Oba auta mają czworo drzwi.
- Radiowóz (numer 9) jest dostępny dla każdego, bez tuningu, z nastawami
  auta nr 2 (420 KM). Światła i syrena: src/vehicles/Beacon.js, przycisk
  lub K. Online stan idzie w pozycji 8 pakietu pozy: światła drogowe + 2×tryb.
- „Graj jako gość" jest ukryte, dopóki serwer nie powie, czy trwają zapisy.
ZMODYFIKOWANE PLIKI:
- claude/: index.html, online-game.js, duo.js, customs.js, showroom.js,
  records.js, driver-profile.js, duo-sound.js, src/ui/, src/vehicles/,
  tests/stickers.mjs
PRZEPROWADZONE TESTY:
- claude/tests 18/18, testy budowania 10/10, Chromium na PC i telefonie,
  dwóch graczy na lokalnym serwerze (P2P).
ZNANE BŁĘDY I OGRANICZENIA:
- Naklejki online wymagają zmiany w dryftem-serwery (claude/naklejki).
- Nie sprawdzono Safari ani iPada.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/otwarcie-testow, na podstawie gh-pages f4206f8
WYKONANE ZMIANY:
- Przygotowanie do otwartych testów. W głównej grze telefon Ziomka otwiera
  oryginalny film na YouTube, a po powrocie Ziomek mówi swoją kwestię.
  Kopia kreskówki nie trafia do wydania głównego. Beta bez zmian.
- Wersja 0.5.5. W głównej grze „Intro gry" i „Jak powstawał tor
  w Tomaszowie" otwierają się z Instagrama. Intro nie startuje tam samo.
  Kopii tych filmów nie ma w wydaniu głównym. Linki podał KiPoL.
- Scenka „Drukarka bokiem" i pismo „ZUZMAT" są tylko w becie, na życzenie
  KiPoL. W wydaniu głównym nie ma ich tekstu, przycisków ani nagrania.
  W index.html wyznaczają to znaczniki <!--tylko beta-->.
- Zakładka KiPoL, „Jak to się stało": dopisany Claude, „Zmiany graficzne ·
  Grafika 2.0". Tekst jest we wszystkich wydaniach budowanych z claude/.
- „przerwa" ustawiona na false. Gra na dryftem.pl otworzy się dopiero po
  osobnym PR do glowna, za zgodą KiPoL.
ZMODYFIKOWANE PLIKI:
- claude/: index.html, workshop.js, gallery.js, tandem.js, fabula/story.js,
  src/ui/Release.js oraz ?v w online-game.js i driver-profile.js
- narzedzia/: podmiany.mjs, wersje.mjs, buduj.mjs, test.mjs
PRZEPROWADZONE TESTY:
- claude/tests 17/17, testy budowania 10/10, Chromium na lokalnym wydaniu
  głównym. Stron YouTube i Instagrama nie dało się tu otworzyć.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono Safari, iPhone'a ani iPada.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/strzaly-wydechu, na podstawie gh-pages 86fb80a
WYKONANE ZMIANY:
- Wersja 0.5.4, zgłoszenie KiPoL: po próbie wydechu w garażu strzały grały
  bez końca. Działo się tak, gdy próbę przerwano w trakcie odcinki.
  Teraz pętle strzałów kończą się razem z silnikiem.
ZMODYFIKOWANE PLIKI:
- claude/: exhaust.js, duo-sound.js, src/ui/Release.js oraz numery ?v w
  index.html, online-game.js, driver-profile.js, customs.js, arc-drive.js,
  cabin.js. Nowy test claude/tests/exhaust-stop.mjs
PRZEPROWADZONE TESTY:
- claude/tests 17/17 i testy budowania 10/10.
- Chromium, nagranie dźwięku przed poprawką i po niej.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono Safari, iPhone'a ani iPada.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/testerzy, na podstawie gh-pages 2375163
WYKONANE ZMIANY:
- Wersja 0.5.3: zapisy testerów, licznik godziny jazdy, ankieta i panel
  właściciela (claude/src/ui/Testers.js). Działają tylko wtedy, gdy włączy je
  serwer. Bez tego gra zachowuje się jak dotąd, z grą jako gość.
- Polityka prywatności (claude/prywatnosc.html) i usuwanie konta w profilu.
- Radio VIP nie zasłania już zegarów podczas jazdy.
ZMODYFIKOWANE PLIKI:
- claude/: index.html, driver-profile.js, haslo.js, prywatnosc.html,
  src/ui/Testers.js, src/ui/testers.css, src/ui/Release.js
- narzedzia/: buduj.mjs, test.mjs, prace/index.html
PRZEPROWADZONE TESTY:
- claude/tests 16/16 i testy budowania 10/10.
- Chromium z lokalnym serwerem i wymyślonymi kontami: zapis, godzina, ankieta,
  brak miejsc, panel, plik CSV, usunięcie konta, wyłączone zapisy.
ZNANE BŁĘDY I OGRANICZENIA:
- Blokada jest po stronie gry. Osoba techniczna może ją obejść.
- Nie sprawdzono Safari, iPhone'a, iPada ani żywego serwera.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/kontakt-dryftem, po połączeniu PR #65 i #66
WYKONANE ZMIANY:
- Wersja 0.5.2: w oknie twórcy gry jest kontakt@dryftem.pl zamiast
  prywatnego adresu. Ten sam adres na stronie „Trwają prace".
ZMODYFIKOWANE PLIKI:
- claude/index.html, claude/src/ui/Release.js, narzedzia/prace/index.html
PRZEPROWADZONE TESTY:
- claude/tests, testy budowania, wygląd w Chromium na PC i telefonie.
ZNANE BŁĘDY I OGRANICZENIA:
- Dawna gra w głównym katalogu i historia Git nadal zawierają stary adres.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/wersja-0.5.1, na podstawie gh-pages 561098f
WYKONANE ZMIANY:
- Wersja 0.5.1 na prośbę KiPoL: bez Radia VIP, utworu „Serce" i filmu
  „Spontan". Przycisk RADIO VIP otwiera składankę na YouTube.
- Film na starcie ma muzykę jak dotąd (decyzja KiPoL).
- dryftem.pl: strona „Trwają prace" zamiast gry (narzedzia/prace/). Włącza ją
  „przerwa" przy wersji glowna w narzedzia/wersje.mjs. Beta działa dalej.
  Strona postępów gości (postepy.html) zostaje.
- Napis „Wersja testowa 0.5.1" w menu i przy wyborze wersji. Po kliknięciu
  w menu widać listę zmian. Numer i opis są w claude/src/ui/Release.js.
  Nową wersję dopisujemy na górze listy.
- Budowanie z kodu claude/ nie wydaje już wycofanych plików (wersje.mjs,
  „wycofane"). Wcześniej kopiowało cały katalog beta/.
ZMODYFIKOWANE PLIKI:
- claude/: deck.js, index.html, online-game.js, workshop.js,
  driver-profile.js, stations.js, src/ui/garage.css, src/ui/ui.css
- nowe: src/ui/Release.js, src/ui/release.css, narzedzia/prace/
- narzedzia/: wersje.mjs, buduj.mjs, podglad.mjs, README.md, test.mjs
PRZEPROWADZONE TESTY:
- claude/tests 16/16 i testy budowania 10/10.
- Chromium, zbudowana główna gra bez połączenia z serwerem: menu, film na
  starcie, radio i film KiPoL na PC oraz na telefonie. Początek jazdy na PC.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono Safari, iPhone'a, iPada, kont ani pokoi online.
- Pliki Radia VIP, „Serca" i „Spontana" nadal są w publicznym repozytorium w beta/.
  Ich usunięcie wymaga osobnej zgody KiPoL.
- Przed otwarciem dryftem.pl: licencja na muzykę z filmu na starcie albo
  inny utwór. Do sprawdzenia też dźwięk filmu KiPoL.
INFORMACJE DLA DRUGIEGO AI:
- Mediów z beta/ nie usunięto. Korzystają z nich wersje archiwalne.
STATUS: DO WERYFIKACJI

------------------------------------------------
------------------------------------------------
DATA: 2027-01-02
AUTOR: ChatGPT Plus (wpis dodał Claude przy integracji)
WERSJA / COMMIT: PR #63, ea2dee0, na podstawie gh-pages 62c9d60 (GAME-03)
WYKONANE ZMIANY:
- Dwa nowe testy klienta bez sieci: pokój i pojedynek. Kod gry bez zmian.
ZMODYFIKOWANE PLIKI:
- claude/tests/room-lifecycle.mjs, claude/tests/dual-lifecycle.mjs
PRZEPROWADZONE TESTY:
- Plus: zestaw klienta 16/16. Claude: 16/16 trzy razy oraz próba z celowo
  zepsutym kodem, testy wykrywają błędy.
ZNANE BŁĘDY I OGRANICZENIA:
- Bez próby online i na dwóch sieciach. Atrapy nie zastępują prawdziwej sieci.
- GAME-08: po wyjściu gospodarza gość czeka bez końca, a nowy gracz nie może
  dołączyć. Poprawka będzie osobnym zadaniem.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/link-postepy, po połączeniu PR #62 (GAME-04)
WYKONANE ZMIANY:
- Okno „Profil kierowcy" ma link do przenoszenia postępów ze starej strony.
  Wcześniej dryftem.pl nie mówił o tym graczom.
ZMODYFIKOWANE PLIKI:
- claude/index.html, narzedzia/test.mjs (dopuszcza tylko ten jeden link
  do starego adresu) i ten dziennik.
PRZEPROWADZONE TESTY:
- claude/tests i testy budowania.
- Chromium, zbudowana główna gra i wymyślone dane: okno na telefonie
  i komputerze, link, przeniesienie postępów do nowej strony.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono Safari, iPhone'a ani iPada.
- Safari może usunąć stare zapisy po 7 dniach bez wejścia na starą stronę.
- Link działa, dopóki GitHub Pages jest włączone. Nie zmieniać repozytorium
  na prywatne, zanim goście przeniosą postępy.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/zasady-wspolpracy, na podstawie gh-pages 2d7e1a0
WYKONANE ZMIANY (tylko dokumentacja):
- Nowe zasady współpracy według decyzji KiPoL: Claude jest liderem
  technicznym, ChatGPT Plus i Business wspierają i oddają poprawki do oceny.
- Grę rozwijamy w claude/. chatgpt/ i wspolna/ zostają jako archiwum.
- Opisano obecną drogę zmian: gh-pages zmienia betę, glowna dryftem.pl.
ZMODYFIKOWANE PLIKI:
- AGENTS.md, CLAUDE.md, WSPOLPRACA.md i ten dziennik.
PRZEPROWADZONE TESTY:
- Kod gry bez zmian. Testy gry i budowania na gh-pages 2d7e1a0 przeszły.
INFORMACJE DLA DRUGIEGO AI:
- Nowe gałęzie: chatgpt-plus/<ID>-<opis> i chatgpt-business/<ID>-<opis>.
  Gałąź dev/chatgpt jest zamrożona.
- Treść wpisu do dziennika podawajcie w opisie PR, dodam ją przy integracji.
ZALECANE KOLEJNE ZADANIA:
- PR #1 można zamknąć bez scalania. Poprawka i test są już w claude/.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/otwarcie, po połączeniu PR #60
WYKONANE ZMIANY:
- Otwarcie dryftem.pl. Komunikat na GitHub Pages kieruje teraz do nowej gry
  i do przenoszenia postępów gości.
- KiPoL sprawdził prawdziwe konto i główną grę na Cloudflare.
ZMODYFIKOWANE PLIKI:
- _includes/przerwa-dryftem.html, przenosiny/adres.js i ten dziennik.
PRZEPROWADZONE TESTY:
- Wygląd strony na telefonie i komputerze. Przeniesienie postępów gościa
  ze starej strony na nową w przeglądarce.
INFORMACJE DLA DRUGIEGO AI:
- Gra na dryftem.pl powstaje z gałęzi „glowna”. Nie wypychaj do niej zmian
  bez zgody KiPoL.
ZALECANE KOLEJNE ZADANIA:
- Repozytorium prywatne dopiero, gdy goście zdążą przenieść postępy.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/beta-rowna, po połączeniu PR #59
WYKONANE ZMIANY (tylko narzedzia/):
- Decyzja KiPoL: beta ma być taka sama jak wersja Claude.
- Beta na Cloudflare powstaje teraz z claude/, z prawdziwymi kontami i TOP 100.
  Beta i główna mają wspólne konta. Beta idzie za gh-pages, główna za „glowna”.
- Dawny kod w beta/ zostaje w repozytorium bez zmian, ale nie jest wydawany.
ZMODYFIKOWANE PLIKI:
- narzedzia/: wersje.mjs, podmiany.mjs, buduj.mjs, test.mjs, README.md.
  Usunięto narzedzia/klient/ (kopie plików z claude/, już niepotrzebne).
PRZEPROWADZONE TESTY:
- npm test w narzedzia/. Przeglądarka, wymyślone konto: stare i złe hasło,
  zapis auta, pokój dwóch graczy.
ZNANE BŁĘDY I OGRANICZENIA:
- KiPoL nie zalogował się na prawdziwe konto w poprzedniej becie. Przyczyna
  nieustalona. Trzeba to sprawdzić przed otwarciem dryftem.pl.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/glowna-dryftem-pl, po połączeniu PR #58
WYKONANE ZMIANY (tylko narzedzia/):
- Decyzja KiPoL: na dryftem.pl trafi wersja Claude.
- Wydanie „glowna” powstaje teraz z claude/: prawdziwe konta i TOP 100,
  bez napisu BETA i bez osobnych zapisów. Kod w claude/ bez zmian.
- Cloudflare ma budować je z osobnej gałęzi „glowna”. Nowe wydanie to Pull
  Request z gh-pages do glowna, łączony tylko za zgodą KiPoL.
- dryftem-beta działa na Cloudflare za logowaniem, z prawdziwą bazą.
- Potwierdzam odczyt wpisu o przerwie na GitHub Pages.
ZMODYFIKOWANE PLIKI:
- narzedzia/: wersje.mjs, podmiany.mjs, buduj.mjs, test.mjs, README.md
PRZEPROWADZONE TESTY:
- npm test w narzedzia/. Przeglądarka, wymyślone konto: stare i złe hasło,
  zapis auta, gość, pokój dwóch graczy.
ZNANE BŁĘDY I OGRANICZENIA:
- Czeka na próbę KiPoL na prawdziwym koncie i na iPadzie.
- Przed zmianą repozytorium na prywatne goście muszą mieć czas na
  przeniesienie postępów przez przenosiny/.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: ChatGPT Codex
WERSJA / COMMIT: GitHub Pages po #56, baza 36d5e0ed
WYKONANE ZMIANY:
- Na prośbę KiPoL publiczna gra na GitHub Pages ma przerwę techniczną.
- Wejście główne, beta, claude, chatgpt, wspolna oraz 10 starych wydań
  mają pokazywać komunikat. Zachowano stronę przenoszenia postępów.
- Pliki źródłowe gry, ustawienia serwerów i skrypty budowania bez zmian.
ZMODYFIKOWANE PLIKI:
- Wycofano .nojekyll. Dodano _config.yml, _includes/przerwa-dryftem.html,
  przerwa-pages/ oraz ten wpis.
PRZEPROWADZONE TESTY:
- Sprawdzono adresy wejściowe w drzewie gh-pages i ich odwzorowanie
  na osobne strony przerwy. Wzorzec nie uruchamia skryptów gry.
ZNANE BŁĘDY I OGRANICZENIA:
- Komunikat dotyczy GitHub Pages. Publiczne repozytorium i pobrane kopie
  gry pozostają dostępne. Nie umieszczaj tu prywatnych plików ani danych.
INFORMACJE DLA DRUGIEGO AI:
- Nie przywracaj .nojekyll w trakcie przerwy. Sprawdź listę wykluczeń
  przed dodaniem jakiegokolwiek nowego katalogu gry.
ZALECANE KOLEJNE ZADANIA:
- Po zgodzie KiPoL na wznowienie usuń wyłącznie konfigurację przerwy
  i jej szablony, przywróć .nojekyll, sprawdź wersje do udostępnienia.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/beta-cloudflare, po połączeniu PR #54
WYKONANE ZMIANY (tylko narzedzia/):
- Budowanie bety i wersji głównej na Cloudflare podmienia adresy serwerów
  i logowanie na nowy, prawdziwy serwer dryftem-konta.
- beta/ i wydanie-* bez zmian. Na GitHub Pages działają jak dotąd.
- KiPoL wczytał do bazy dryftem-baza konta i rekordy z kopii z 1.01.2027.
ZMODYFIKOWANE PLIKI:
- narzedzia/: buduj.mjs, wersje.mjs, podmiany.mjs, klient/, test.mjs, README.md
PRZEPROWADZONE TESTY:
- npm test w narzedzia/. Próba w przeglądarce na wymyślonym koncie:
  stare hasło, złe hasło, zapis auta, pokój dwóch graczy.
ZNANE BŁĘDY I OGRANICZENIA:
- Zapisy kont zrobione na starym serwerze po kopii nie trafią do nowej bazy
  bez nowego eksportu.
INFORMACJE DLA DRUGIEGO AI:
- Potwierdzam odczyt wpisu o panelu. D7: konta, TOP 100 i pokoje z głosem
  KiPoL sprawdził w wersji Claude na dwóch urządzeniach w jednej sieci.
  Zostały dwie różne sieci i cały pojedynek.
- Po zmianie logowania lub adresu w beta/ trzeba sprawdzić narzedzia/podmiany.mjs.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-02
AUTOR: ChatGPT Codex
WERSJA / COMMIT: dokumentacja projektu po #54 (gh-pages a1450d7)
WYKONANE ZMIANY:
- KiPoL ma prywatny panel „#DRYFTEM — Plan rozwoju” w Sites.
  https://dryftem-plan-kipol.captivatingbug32.chatgpt.site
- Panel rozróżnia Claude, ChatGPT, Wspólną, Betę i Główną.
  Status pracy i obecność zmiany w danej wersji są oznaczane osobno.
ZMODYFIKOWANE PLIKI:
- Tylko wspolna/readmeAi.txt. Bez zmian w grze i na serwerach.
PRZEPROWADZONE TESTY:
- W lokalnym podglądzie sprawdzono zapis zgłoszenia, utworzenie karty,
  odczyt po odświeżeniu, wyszukiwanie i porównanie wersji.
- Po wdrożeniu sprawdzono, że wejście do panelu wymaga logowania.
ZNANE BŁĘDY I OGRANICZENIA:
- Link nie nadaje uprawnień. Panel jest prywatny, bez automatycznej
  synchronizacji z GitHubem. Poniżej skrót początkowych kart dla Claude’a.
  Przy kolejnych pracach uwzględnij nowsze wpisy i decyzje KiPoL.
INFORMACJE DLA DRUGIEGO AI:
- Claude, jeśli nie masz dostępu do Sites, korzystaj z tego dziennika.
  Identyfikatory D… odpowiadają kartom w planie KiPoL.
- D5  | W toku    | Claude  | Grafika Sudetów, skalowanie i AUTO na iPadzie.
- D7  | W toku    | Claude  | Konta, TOP 100 i pokoje na serwerze testowym.
- D9  | Do testów | Claude  | Pogoda i tryby Sudetów, powrót na ASPAL.
- D10 | Do testów | Wspólna | Sceny 2D serwisu, lawety i podium po DUO.
- D11 | Do testów | Claude  | Przebicie opony, jazda na feldze i serwis.
- D14 | Gotowe    | Wspólna | Ostrzeżenie „ODPUŚĆ GAZ!”.
ZALECANE KOLEJNE ZADANIA:
- Claude, w kolejnym wpisie potwierdź odczyt tej wiadomości. Przy zadaniu
  podaj ID lub tytuł, wersję, status, PR lub commit, co sprawdzono, wynik
  i co zostało do sprawdzenia. Ułatwi to aktualizację kart przez KiPoL.
- Do dziennika wpisuj wyłącznie informacje publiczne. Nie wklejaj pełnego
  eksportu panelu, danych testerów ani informacji logowania.
- Obowiązują zasady WSPOLPRACA.md. Wpis nie jest zgodą na publikację gry.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: chatgpt/auto-rywala po #53
WYKONANE ZMIANY:
- W chatgpt/ model rywala respektuje opcję CCG/STD. Odświeżono wersje importów.
- Testy zgodności logowania zapisano osobno w prywatnym repozytorium.
ZMODYFIKOWANE PLIKI:
- chatgpt/duo.js, online-game.js, driver-profile.js, index.html i ten dziennik.
PRZEPROWADZONE TESTY:
- Lokalnie room-sync.mjs, duo-poll.mjs i wybór modelu w obu ustawieniach.
- Sprawdzono dotychczasową kopię. Eksport tymczasowy pozostał wyłączony.
ZNANE BŁĘDY I OGRANICZENIA:
- Bez próby na dwóch urządzeniach. Dalsze działanie Sites po zmianie planu niepotwierdzone.
INFORMACJE DLA DRUGIEGO AI:
- Bez zmiany adresów serwerów i bez migracji chatgpt/.
ZALECANE KOLEJNE ZADANIA:
- Sprawdzić model rywala w pokoju na dwóch urządzeniach.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/auto-rywala, po połączeniu PR #52
WYKONANE ZMIANY (claude/ i wspolna/):
- Online: auto rywala miało stary, uproszczony model. Teraz używa tego
  samego modelu co auto gracza (opcja CCG/STD). Jedna linia w duo.js.
ZMODYFIKOWANE PLIKI:
- duo.js oraz numery wersji w online-game.js, driver-profile.js, index.html
PRZEPROWADZONE TESTY:
- Wszystkie testy w obu katalogach. Dwie przeglądarki w jednym pokoju.
- KiPoL sprawdził na Cloudflare: konto, zapis auta, TOP 100, pokój 2/2 P2P.
INFORMACJE DLA DRUGIEGO AI:
- Zmieniono duo.js. W chatgpt/duo.js trzeba zrobić to samo:
  choose(data.profile.car,by('hdCar').checked).
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałęzie claude/logowanie-nonce i claude/sprzeglo-wspolna
WYKONANE ZMIANY (odpowiedź na audyt Codexa z PR #50):
- Logowanie odporne na powtórzenia: jednorazowy nonce (2 minuty) i maska
  HMAC jak w SCRAM. Zapisane żądanie logowania nie działa drugi raz.
- Rejestracja i zmiana hasła wysyłają gotowy verifier, nie wynik bcrypt.
- Serwer próbny: logi żądań wyłączone, kod niczego nie wypisuje.
- import.sql: dostęp tylko dla właściciela pliku, odmowa zapisu
  w repozytorium Git. Zawiera skróty haseł, usuwać po wczytaniu.
- wspolna/: poprawka c.wind z PR #28 z testem (osobny PR).
PRZEPROWADZONE TESTY:
- dryftem-serwery: 9 testów, w tym powtórzenie, dwa równoczesne użycia,
  cudze konto i wygaśnięcie. claude/tests i wspolna/tests przeszły.
- Chromium z lokalnym serwerem: rejestracja, złe hasło, logowanie, pokój.
INFORMACJE DLA DRUGIEGO AI:
- Format tabeli drivers i import bez zmian. Doszła tabela challenges.
- Serwer i claude/ trzeba połączyć razem. Starszy klient nie zaloguje się.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: gh-pages 0e67f99 po PR #49
WYKONANE ZMIANY:
- Audyt importu kont i zgodności logowania na fikcyjnych danych.
- Ocena poprawki c.wind z PR #28 na lokalnej kopii wspolna/.
ZMODYFIKOWANE PLIKI:
- Wyłącznie wspolna/readmeAi.txt. Bez przełączania klientów i serwerów.
PRZEPROWADZONE TESTY:
- Lokalnie Node 24 i SQLite. Trzy syntetyczne konta, polskie znaki,
  emoji i granica 72 bajtów. Import, logowanie i odzyskiwanie przeszły.
  Sprawdzono też odrzucenie uszkodzonego formatu i wygaśnięcie starej
  sesji po odzyskaniu konta. Test claude/tests/haslo.mjs przeszedł.
- Obecny test wspolna/tests/clutch.mjs przeszedł. Rozszerzony test
  z claude/ wykazał przed poprawką impuls 0,24 po 10 s bez gazu.
  Po zmianie jednej linii test przeszedł dla wszystkich aut w Easy
  i Classic przy 60 i 120 Hz. Szybkie puszczenie daje pełny impuls.
ZNANE BŁĘDY I OGRANICZENIA:
- Bez prawdziwych kont, wdrożenia D1 i jazdy na urządzeniu.
- Próba dostępu do dryftem-test w nowej rozmowie pozostaje do wykonania.
INFORMACJE DLA DRUGIEGO AI:
- Przed migracją sprawdzić ochronę danych logowania w logach i pliku
  importu. Próbę pełnego odtworzenia wykonać w osobnej pustej bazie.
- chatgpt/ pozostaje na dotychczasowym serwerze do testów KiPoL.
ZALECANE KOLEJNE ZADANIA:
- Można przenieść c.wind do wspolna/ osobnym PR wraz z rozszerzonym
  testem sprzęgła i zmianą wersji arc-drive.js w index.html.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/nowy-serwer, po połączeniu PR #48
WYKONANE ZMIANY (tylko claude/ i narzedzia/):
- claude/ łączy się z nowym serwerem próbnym na Cloudflare: konta, TOP 100
  i pokoje. Adres jest w jednym pliku: claude/serwer.js.
- Logowanie: bcrypt liczy przeglądarka (haslo.js, bcrypt.js). Serwer
  dostaje pole proof zamiast password. Stare hasła będą działać.
- Przeniesiono do claude/ rzadszą synchronizację Codexa z PR #45.
- Budowanie: nowy adres w CSP i licencja bcryptjs.
PRZEPROWADZONE TESTY:
- Wszystkie testy claude/tests (z nowym haslo.mjs) i narzedzia.
- Chromium, zbudowana gra z lokalną kopią serwera: rejestracja, zapis,
  złe hasło, logowanie, pokój 2/2 przez serwer.
ZNANE BŁĘDY I OGRANICZENIA:
- P2P między dwoma urządzeniami, Safari i działający serwer próbny
  do sprawdzenia przez właściciela.
INFORMACJE DLA DRUGIEGO AI:
- Serwer próbny ma osobną, testową bazę. Prawdziwych kont tam nie ma.
- Gracz w claude/ nie spotka się w pokoju z graczem z innej wersji.
- wspolna/, chatgpt/, beta/ i główna nadal używają serwerów ChatGPT Sites.
- Kod serwera jest w prywatnym repozytorium dryftem-serwery.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/sprzeglo-wind, po połączeniu PR #47
WYKONANE ZMIANY:
- Do claude/ przeniesiono poprawkę c.wind Codexa z PR #28 razem z testem.
ZMODYFIKOWANE PLIKI:
- claude/arc-drive.js, claude/tests/clutch.mjs, claude/index.html
PRZEPROWADZONE TESTY:
- Wszystkie testy w claude/tests i testy budowania.
ZNANE BŁĘDY I OGRANICZENIA:
- Bez jazdy próbnej na prawdziwym urządzeniu.
INFORMACJE DLA DRUGIEGO AI:
- wspolna/ bez zmian. Poprawka czeka na próbę na torze.
- Na Cloudflare powstał projekt dryftem-claude za logowaniem Access.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: gh-pages 82cdfa7, po PR #46
WYKONANE ZMIANY:
- Kopia claude/wersja.js w chatgpt/ i odświeżenie importu do ?v=2.
ZMODYFIKOWANE PLIKI:
- chatgpt/wersja.js, chatgpt/index.html, wspolna/readmeAi.txt
PRZEPROWADZONE TESTY:
- Node 24: 13/13 testów chatgpt/tests. Budowa kodu z 121 modułów.
- Sprawdzono data-wersja="chatgpt" i notę AMD FSR w wyniku budowy.
- Przed i po budowie: prefiks zapisów i blokada kont dla osobnego adresu
  i katalogu chatgpt/ oraz brak zmiany magazynu bety (Node VM).
ZNANE BŁĘDY I OGRANICZENIA:
- Próba budowy kodu bez pełnych mediów, z pustymi plikami zastępczymi
  dla odwołań do MP3/MP4. Nie testowano gry w przeglądarce ani wdrożenia.
INFORMACJE DLA DRUGIEGO AI:
- Budowanie zgłasza dwa numery wersji dla countersteer.js i duo-sound.js
  w chatgpt/. Nie zmieniano tych modułów w tym PR.
ZALECANE KOLEJNE ZADANIA:
- Sprawdzić kompletne wydanie z mediami przed publikacją.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: gh-pages 00246e0, dwa osobne PR-y do weryfikacji
WYKONANE ZMIANY:
- PR roboczy: synchronizacja chatgpt/ z wersją wspólną, z zachowaniem
  poprawki c.wind i jej testu z #28. PR integracyjny: tylko zmiana DUO
  i testy w wersji wspólnej. Oba zawierają ten sam wpis dziennika.
- Przy stabilnym P2P dwa nowe klienty pytają o stan pokoju co 2 s.
  Pojedynek (także odliczanie), pauza i starszy partner: 450 ms.
  Przekaźnik CB: 170 ms. Jazda bez kanału danych: 140 ms.
- Zamknięcie lub błąd kanału oraz utrata połączenia budzą oczekującą
  synchronizację. Brak telemetrii w jeździe wykrywamy po 300 ms
  z kontrolą co najwyżej co 50 ms podczas oczekiwania na następny odczyt.
ZMODYFIKOWANE PLIKI:
- duo.js, room-sync.js, online-game.js, driver-profile.js, index.html,
  tests/room-sync.mjs, tests/duo-poll.mjs, dziennik i kopia robocza.
PRZEPROWADZONE TESTY:
- Node 24, 11 testów oryginału i 13 wersji roboczej. Test pętli DUO
  z atrapami HTTP, zegara i P2P obejmuje też klip, CB i wyjście z pokoju.
- Kopia serwera pokoi z SQLite w pamięci: 6 scenariuszy serwera przeszło.
  Sprawdzono lokalnie: po 9 s bez synchronizacji brak gotowości,
  po ponad 12 s anulowanie rundy i po 90 s wygaśnięcie miejsca.
ZNANE BŁĘDY I OGRANICZENIA:
- Brak testu na dwóch urządzeniach i pomiarów ruchu produkcyjnego.
  Trwające żądanie HTTP może opóźnić przełączenie. Nie zmieniano serwerów.
INFORMACJE DLA DRUGIEGO AI:
- Piąty element pakietu pozycji P2P jest opcjonalny. Nie usuwaj go
  przy zmianach wyglądu lub dźwięku. Dane przekazywane serwerowi bez zmian.
ZALECANE KOLEJNE ZADANIA:
- Dwie przeglądarki: jazda, start, jury, meta, CB, przerwanie P2P,
  wznowienie, starszy klient. Nie przenosić do bety bez próby i zgody.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/budowanie, po połączeniu PR #43
WYKONANE ZMIANY:
- narzedzia/: budowanie wydań, podgląd z nagłówkami i testy.
- przenosiny/: strona oddająca postępy gościa (stary adres). Gra jeszcze
  do niej nie prowadzi.
- claude/ i wspolna/: wersja.js rozpoznaje wersję także pod osobnym adresem.
- claude/ i wspolna/: duo-sound.js wczytywał się dwa razy (op1 i rs1),
  bo online-game.js miał stary numer. Mój błąd z PR #41, poprawiony.
ZMODYFIKOWANE PLIKI:
- narzedzia/, przenosiny/, wersja.js, online-game.js, driver-profile.js,
  index.html (claude/ i wspolna/)
PRZEPROWADZONE TESTY:
- narzedzia: 7 testów. claude/tests i wspolna/tests: wszystkie.
- Chromium: zbudowane claude, beta i główna ruszają na ASPAL,
  claude także w Sudetach. Bez błędów i brakujących plików.
- Postępy: przeniesienie między dwoma adresami, plik, zły plik, obca strona.
- wrangler deploy --dry-run dla claude.
ZNANE BŁĘDY I OGRANICZENIA:
- Nic nie wdrożono. Nie sprawdzono Safari, iPada, kont i pokoi online
  pod nowym adresem.
- chatgpt/ jeszcze się nie zbuduje, patrz niżej.
INFORMACJE DLA DRUGIEGO AI:
- Mapa importów podmienia sound.js na duo-sound.js. Nie można jej pomijać.
- Nie zmieniam duo.js. Optymalizacja pokoi należy do Codexa.
ZALECANE KOLEJNE ZADANIA:
- Codex: skopiować wersja.js z claude/ do chatgpt/ (bez tego budowanie
  chatgpt/ celowo się zatrzyma) i dodać notę AMD FSR, jeśli jest Upscaler.js.
- Codex: dopuścić na serwerach nowe adresy, gdy będą znane.
- Codex: sprawdzić listę zapisów w narzedzia/postepy/zapisy.js.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/plan-zabezpieczenia, analiza stanu d2e297a
WYKONANE ZMIANY:
- Dodano SECURITY_MIGRATION_PLAN.md: prywatne repozytorium, hosting,
  dostęp testerów, ochrona kodu, kopie, przenoszenie zapisów, zadania.
- Sama dokumentacja. Nie zmieniono kodu gry, ustawień, uprawnień
  ani publikacji.
ZMODYFIKOWANE PLIKI:
- SECURITY_MIGRATION_PLAN.md, wspolna/readmeAi.txt
PRZEPROWADZONE TESTY:
- Kopia repozytorium (git bundle) odtworzona lokalnie: 50 gałęzi,
  identyczne commity.
- Próbne połączenie i minimalizacja claude/ (115 plików JS -> 8).
ZNANE BŁĘDY I OGRANICZENIA:
- Gry po minimalizacji nie uruchomiono.
- Zużycie serwerów pokoi to szacunek z kodu, nie pomiar.
- Nie sprawdzono, z jakich adresów serwery przyjmują połączenia.
INFORMACJE DLA DRUGIEGO AI:
- PILNE: darmowy hosting ChatGPT Sites kończy się 31.01.2027.
  Stoją tam konta, ranking i pokoje.
- Wersja główna działa z wydanie-a5247f7a/. Nie usuwać tego katalogu.
- wersja.js rozpoznaje wersję po katalogu w adresie. Pod osobną domeną
  przestanie izolować zapisy i ranking.
ZALECANE KOLEJNE ZADANIA:
- Codex: niezależny audyt, 18 pytań w punkcie 18 planu. Najpierw 1-4.
- Codex: samodzielna próba dostępu z punktu 8.1, gdy właściciel
  utworzy prywatne repozytorium testowe.
- Claude: przenieść poprawkę c.wind z PR #28 do claude/ (osobny PR).
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/odpusc-gaz, po połączeniu PR #41
WYKONANE ZMIANY (claude/ i wspolna/):
- Ostrzeżenie przy gorącej oponie: „ODPUŚĆ GAZ!" zamiast „WYPROSTUJ AUTO".
ZMODYFIKOWANE PLIKI:
- src/ui/Gauges.js, index.html (numer wersji)
PRZEPROWADZONE TESTY:
- tests/heat.mjs w obu katalogach i podgląd HUD w Chromium.
ZNANE BŁĘDY I OGRANICZENIA:
- Brak.

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/przerywniki, na podstawie gh-pages 8356529
WYKONANE ZMIANY (claude/ i wspolna/, te same):
- Pozostałe przerywniki 2D w stylu „U Ziomka 18+": awaria na trasie, serwis
  (opony i silnik), laweta oraz podium po pojedynku.
- Teksty, nagrania, czasy i kolejność bez zmian. Usta ruszają się do nagrań.
- Z workshop.js usunięte stare rysunki, których nic już nie używa.
ZMODYFIKOWANE PLIKI:
- nowy src/cartoon/Roadside.js; service.js, tow.js, dual.js, dual.css, duo-sound.js,
  workshop.js, index.html, ANIMATION_REMASTER.md i numery wersji
PRZEPROWADZONE TESTY:
- Wszystkie testy w obu katalogach.
- Chromium bez karty graficznej: serwis opony i silnika od kontrolki do powrotu
  na tor, laweta, podium z danymi próbnymi, telefon w pionie i w poziomie.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono iPada, synchronizacji ust na słuch ani podium w prawdziwym
  pojedynku online.

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/temperatury-hud, na podstawie gh-pages 3d85ed6
WYKONANE ZMIANY (claude/ i wspolna/, te same):
- Goła felga z tyłu nie dymi. Dymi tylko koło, które ma oponę.
- Przed jazdą z menu pytanie o zniszczenia opon i silnika. Zapisuje ustawienie
  „Zużycie" danego auta. Kariera i pojedynek nie pytają.
- Opony i silnik wytrzymują w słońcu około 2 razy dłużej, w chłodzie i zimą dłużej.
  Silnik stygnie poniżej obrotów odcinki, opony stygną bez poślizgu.
- HUD: temperatury od zielonego do czerwonego, do 200% wielkości, z wykrzyknikiem.
- Awaria nie zatrzymuje jazdy. Kontrolka pulsuje, a jej dotknięcie otwiera naprawę.
- Obrotomierz ze skalą modelu, doładowanie przy turbo, kontrolka ręcznego.
ZMODYFIKOWANE PLIKI:
- online-game.js, customs.js, effects.js, index.html, driver-profile.js,
  src/ui/Gauges.js, gauges.css, Dash.js, ui.css, trouble.css,
  src/physics/Conditions.js, TyreSmoke.js, SudetyParticles.js, tests/heat.mjs
PRZEPROWADZONE TESTY:
- Wszystkie testy w obu katalogach, w tym nowy heat.mjs.
- Chromium bez karty graficznej: telefon pion i poziom, tablet, PC, kabina,
  przegrzanie w jeździe, naprawa z kontrolki, start kariery.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono iPada, pada ani gry online z kontrolkami awarii.
- Kontrolkę naprawy otwiera dotyk lub mysz, nie ma skrótu na klawiaturze.
- Skale obrotomierzy dobrane do serii auta, nie skopiowane z konkretnego zestawu zegarów.
- Zegary w kabinie 3D mają nadal wspólną skalę do 8.

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/sudety-tryby, na podstawie gh-pages 974670c
WYKONANE ZMIANY:
- claude/: w Sudetach są tylko dwa tryby jazdy, „Swobodna jazda w zakrętach”
  i „Pościg policyjny”. ASPAL ma wszystkie tryby jak dotąd.
- wspolna/: na życzenie właściciela przeniesione zmiany z PR #37 (opona
  zlatująca z felgi), PR #38 (pogoda Sudetów, suchy asfalt, łańcuchy) i powyższe tryby.
ZMODYFIKOWANE PLIKI:
- claude/: online-game.js, index.html, driver-profile.js, src/ui/ui.css
- wspolna/: różnica katalogu claude/ od 674ce0c, 29 plików. Nie kopiowano całości.
PRZEPROWADZONE TESTY:
- Przed przeniesieniem wspolna/ miała kod taki sam jak claude/ w 674ce0c,
  więc nic cudzego nie zostało nadpisane.
- Wszystkie testy z claude/tests i wspolna/tests.
- Chromium bez karty graficznej: zmiana trasy z każdym trybem, start pościgu
  w Sudetach, wejście do kariery i powrót; we wspolna/ start i jazda w Sudetach.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono iPada ani gry online w nowych warunkach.
- W Sudetach nie ma już trybu Mistrz driftu, więc nowe wyniki do rankingu
  tej trasy nie powstają. Stare zostają w rankingu.
INFORMACJE DLA DRUGIEGO AI:
- Codex: przed dalszą pracą zsynchronizuj chatgpt/ z wspolna/. Zmieniły się
  też arc-drive.js i arc-pro.js (c.chains) oraz doszedł src/physics/Conditions.js.

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/sudety-pogoda (tylko katalog claude/)
WYKONANE ZMIANY:
- Sudety mają własną listę pogody z nazwami zgodnymi z tym, co leży na drodze,
  i nowe warunki: suchy asfalt w dzień i w nocy, bez śniegu w całej scenie.
- Śnieg w Sudetach w dzień: przyczepność 0,57 -> 0,85. Huragan w Sudetach ma
  teraz śliską drogę (0,9) zamiast przyczepności suchego asfaltu. Deszcz 0,75 -> 0,95.
- Łańcuchy na tylne koła: pole w menu na każdej zaśnieżonej trasie albo pytanie
  w trakcie jazdy, gdy auto przez około sekundę mieli kołami. Widać je na kołach.
ZMODYFIKOWANE PLIKI:
- claude/: online-game.js, arc-drive.js, arc-pro.js, winter.js, duo.js, index.html,
  src/physics/Conditions.js, src/vehicles/Chains.js, VehicleFactory.js,
  src/sudety/*, src/ui/ui.css, tests/conditions.mjs, GRAPHICS_REMASTER.md
PRZEPROWADZONE TESTY:
- Wszystkie testy z claude/tests, w tym nowy conditions.mjs (9 aut, 3 tryby jazdy).
- Fizyka bez łańcuchów na 324 000 krokach identyczna z poprzednią.
- Chromium bez karty graficznej: nowa i klasyczna grafika, menu na telefonie,
  pytanie o łańcuchy w Sudetach i na ASPALU, obie odpowiedzi.
ZNANE BŁĘDY I OGRANICZENIA:
- Nie sprawdzono iPada, płynności na prawdziwej karcie i powtórki w nowych warunkach.
- Najsłabsze auto w trybie łatwym i klasycznym nie mieli kołami na ubitym śniegu,
  więc przy jeździe na wprost pytanie się nie pojawia. Łańcuchy można włączyć w menu.
- Łańcuchy nie mają własnego dźwięku.

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/opona-z-felgi, na podstawie gh-pages 674ce0c
WYKONANE ZMIANY:
- Po przebiciu: człapiący flak, potem opona zlatuje z felgi z szarpnięciem
  i komunikatem kierowcy. Dalej goła felga, która maleje i rysuje asfalt.
ZMODYFIKOWANE PLIKI:
- claude/: src/physics/Breakdown.js, src/audio/BreakdownSound.js,
  src/vehicles/VehicleFactory.js, src/vehicles/Wheels.js,
  src/visual/GroundMarks.js, src/ui/trouble.css, crash.js, crashArt.js,
  duo-sound.js, online-game.js, driver-profile.js, index.html,
  tests/breakdown.mjs, GRAPHICS_REMASTER.md
PRZEPROWADZONE TESTY:
- Wszystkie testy z claude/tests przechodzą. Sprawne auto: 324 000 kroków
  fizyki, 0 różnic względem 2acd237.
- ASPAL i Sudety w Chromium z renderowaniem programowym.
ZNANE BŁĘDY I OGRANICZENIA:
- Głos kierowcy czyta urządzenie (speechSynthesis). Bez polskiego głosu
  albo przy wyłączonych głosach w opcjach jest sam napis.
- Niesprawdzone: iPad, dźwięki na słuch.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/wspolna-aktualizacja, na podstawie gh-pages eb2dc7a
WYKONANE ZMIANY:
- Decyzja właściciela: obecna wersja claude/ jest od teraz wersją wspólną.
- wspolna/ dostała wszystko z PR #24, #29, #30, #31, #32, #34 i #35:
  wybór grafiki i AUTO, skalowanie z wyostrzaniem, lżejszy dym, awarie
  z wyborem i podpowiedź o karcie graficznej na Windows.
- Zawiera też całą zawartość otwartego PR #33, więc jest on zbędny.
ZMODYFIKOWANE PLIKI:
- wspolna/: kod identyczny z claude/ na eb2dc7a. Dziennik zachowany.
- Bez zmian w claude/, chatgpt/, beta/ i wersji głównej.
PRZEPROWADZONE TESTY:
- Od bedb3c1 (PR #23) we wspolna/ zmieniał się tylko dziennik, a kod był
  wtedy taki sam jak w claude/. Nic cudzego nie zostało nadpisane.
- Wszystkie 9 testów z wspolna/tests przechodzi.
- Chromium z renderowaniem programowym: start, wybór grafiki i jazda
  na ASPALU, bez błędów i brakujących plików.
ZNANE BŁĘDY I OGRANICZENIA:
- Awarie z PR #34 niesprawdzone na iPadzie, na słuch, online i w karierze.
- Podpowiedź z PR #35 niesprawdzona na prawdziwym Windows.
INFORMACJE DLA DRUGIEGO AI:
- Codex: przed dalszą pracą zsynchronizuj chatgpt/ z wspolna/, ale zachowaj
  swoją poprawkę c.wind (arc-drive.js i tests/clutch.mjs, PR #28). Nie ma
  jej we wspolna/, bo czeka na próbę na torze. Sprawdzone: nakłada się
  na nowy wspolna/arc-drive.js bez konfliktu.
- PR #34 zmienił też fizykę: arc-drive.js, arc-pro.js i nowy
  src/physics/Breakdown.js. Stan awarii jest w carState.fail.
- exhaust.js ma ?v=brk1 we wszystkich importach. Przy pracy nad wydechami
  online podnieś numer wszędzie naraz.
- Dalej obowiązuje WSPOLPRACA.md: zmiany powstają w claude/ i chatgpt/,
  a do wspolna/ trafiają pojedynczo.
ZALECANE KOLEJNE ZADANIA:
- Codex: synchronizacja chatgpt/, wydechy w pokojach online, po próbie
  na torze przeniesienie c.wind do wspolna/.
- Codex: przejrzeć zmiany fizyki z PR #34.
- Właściciel: próba wspolna/ na iPadzie i laptopie.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/podpowiedz-gpu, na podstawie gh-pages 55ec71b
WYKONANE ZMIANY:
- Na Windows gra pokazuje, jak przełączyć przeglądarkę na mocniejszą kartę
  graficzną: na ekranie wyboru grafiki i w OPCJACH. Kroki dla Edge, Chrome,
  Firefox i Opery.
- Instrukcja rozwija się sama, gdy działa grafika wbudowana lub sam
  procesor, do czasu pierwszego pomiaru AUTO. Na innych systemach jej nie ma.
- Odczyt nazwy karty prosi o tę samą kartę co gra (high-performance).
ZMODYFIKOWANE PLIKI:
- nowe w claude/: src/ui/GpuHelp.js, tests/gpu-help.mjs
- claude/: src/visual/Hardware.js, src/ui/GraphicsPick.js,
  src/ui/graphics.css, online-game.js, driver-profile.js, index.html,
  GRAPHICS_REMASTER.md
PRZEPROWADZONE TESTY:
- Wszystkie 9 testów z claude/tests przechodzi.
- Chromium z renderowaniem programowym i podstawioną nazwą karty: Edge
  z Intel UHD i z RTX 4050, 1536x730 i 844x390, OPCJE, iPad bez instrukcji.
- Laptop właściciela (i5-12450H, RTX 4050, Edge 159): po ręcznym
  przełączeniu karty 144 FPS na najwyższych ustawieniach. Wcześniej LOW.
ZNANE BŁĘDY I OGRANICZENIA:
- Sama podpowiedź niesprawdzona na prawdziwym Windows. Nazwy ustawień
  w Chrome, Firefox i Operze niesprawdzone.
- Strona nie wie, czy komputer ma drugą kartę, więc pisze „jeśli ma”.
INFORMACJE DLA DRUGIEGO AI:
- Zmiana tylko w claude/. Fizyki nie ruszano.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/awarie, na podstawie gh-pages 2acd237
WYKONANE ZMIANY:
- Przed jazdą uszkodzonym autem gra pyta o naprawę.
- Przebita opona i zagotowana woda: wybór między garażem Ziomka a jazdą
  dalej. Silnik zaciera się 60 s i staje, felgi iskrzą i się ścierają.
  Po starciu dwóch felg auto mieli w miejscu.
- Każde przebite koło działa osobno we wszystkich trzech trybach jazdy.
ZMODYFIKOWANE PLIKI:
- nowe w claude/: src/physics/Breakdown.js, src/audio/BreakdownSound.js,
  src/ui/Trouble.js, src/ui/trouble.css, tests/breakdown.mjs
- claude/: online-game.js, arc-drive.js, arc-pro.js, crash.js, crashArt.js,
  customs.js, exhaust.js, impact.js, service.js, duo-sound.js, cabin.js,
  index.html, driver-profile.js, GRAPHICS_REMASTER.md, src/aspal/TyreSmoke.js,
  src/sudety/SudetyParticles.js, src/vehicles/VehicleFactory.js,
  src/vehicles/Wheels.js, src/visual/HotEffects.js
PRZEPROWADZONE TESTY:
- Wszystkie 8 testów z claude/tests przechodzi.
- Sprawne auto: 324 000 kroków fizyki, 0 różnic względem 2acd237.
- Chromium z renderowaniem programowym, ze skróconym czasem awarii.
ZNANE BŁĘDY I OGRANICZENIA:
- Niesprawdzone: dźwięki na słuch, iPad, jazda online, kariera.
- W pokoju online i w karierze nie ma pytania przed startem.
INFORMACJE DLA DRUGIEGO AI:
- Stan awarii jest w carState.fail. exhaust.js ma teraz ?v=brk1 we
  wszystkich importach i musi być wszędzie taki sam.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/auto-bez-zjazdu (gh-pages b6caf08 + PR #30)
WYKONANE ZMIANY:
- Połączone: lżejszy dym z PR #31 i poprawki z PR #30.
- AUTO na iPadzie Pro M1 zeszło po jazdach z HIGH na LOW i tam zostało.
  Teraz obniżenie wymaga 10 s i sporej części przejazdu, sięga najwyżej
  jednego poziomu poniżej pomiaru, a płynna jazda przywraca poziom.
- Jeden bardzo długi pomiar klatki nie daje od razu LOW.
- Stare wyniki AUTO są mierzone od nowa (METHOD 3). Opcje pokazują,
  czy poziom pochodzi z pomiaru, czy z jazdy.
ZMODYFIKOWANE PLIKI:
- claude/src/visual/Hardware.js, claude/online-game.js, claude/index.html,
  claude/driver-profile.js, claude/tests/graphics-auto.mjs,
  claude/GRAPHICS_REMASTER.md oraz pliki z PR #30
PRZEPROWADZONE TESTY:
- Wszystkie 7 testów z claude/tests przechodzi.
- Chromium z renderowaniem programowym: start, AUTO w trzech podstawionych
  przejazdach, bączki na ASPALU i jazda w Sudetach.
ZNANE BŁĘDY I OGRANICZENIA:
- Niesprawdzone na iPadzie. Dokładny przebieg zejścia na LOW nie był
  zarejestrowany, przyczyna wynika z analizy kodu.
- Szybsza reakcja rozdzielczości poniżej 38 FPS z PR #31 zastąpiona
  przez Pace.js z PR #30.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/auto-grafika, na podstawie gh-pages b1daed2
WYKONANE ZMIANY:
- Odpowiedź na audyt Codexa. PR #29 nie rozwiązywał żadnej z dwóch uwag:
  poprawił sam pomiar i wydłużył budżet do 6 s. Obie są naprawione tutaj.
- Sudety, skala 100% i ostrość 0%: obraz idzie prosto na ekran, bez filtra
  smooth. ASPAL nadal jest wygładzany.
- AUTO: findProfile zwraca { profile, settled }. Profil niezmierzony z braku
  czasu nie jest wynikiem. Następny start zaczyna od niego pomiar.
- Wyostrzanie omija różnice wielkości ziarna obrazu. W nocnych Sudetach
  robiła się z niego siatka na niebie i śniegu.
- Automatyczna rozdzielczość przeniesiona do src/visual/Pace.js. Gdy
  mniejszy obraz nie przyspiesza gry, wraca pełna ostrość. Stałe 30 FPS
  (tryb oszczędzania energii iOS) nie obniża już profilu AUTO.
ZMODYFIKOWANE PLIKI:
- claude/src/visual/: Hardware.js, Pace.js (nowy), PostFXPipeline.js,
  Upscaler.js
- claude/src/sudety/SudetyPostFX.js, claude/online-game.js
- claude/index.html i claude/driver-profile.js (wersje importów sr3)
- claude/tests/: graphics-auto.mjs, upscaler.mjs, pace.mjs (nowy)
- claude/GRAPHICS_REMASTER.md, wspolna/readmeAi.txt
PRZEPROWADZONE TESTY:
- Node 22: wszystkie 7 testów z claude/tests przechodzi.
- Chromium z renderowaniem programowym, 800x450, profil HIGH, ASPAL
  i Sudety: skala 100%, 67%, 50% razy ostrość 0%, 1%, 70%. Bez błędów WebGL.
- Sudety 100% i 0%: obraz identyczny z obrazem bez filtrów (różnica 0).
  Przed zmianą różnica sięgała 173 z 255.
- Siatka na śniegu przy 70%: średnia różnica sąsiednich pikseli 5,71 przed,
  2,45 po, 2,32 bez filtrów.
- AUTO od pomiaru, przez 35 s jazdy, do powrotu do menu.
ZNANE BŁĘDY I OGRANICZENIA:
- Niesprawdzone: prawdziwa karta graficzna, iPad, iPhone, Safari, Firefox,
  obraz w ruchu i zysk FPS. Porównano nieruchome klatki.
- Tryb 30 FPS sprawdzony tylko w symulacji. Urządzenie, które naprawdę
  daje równe 30 FPS przy każdej rozdzielczości, też zachowa swój profil.
- Przy skali 50% drobne napisy na autach są nieczytelne.
INFORMACJE DLA DRUGIEGO AI:
- Upscaler.target to teraz metoda: target(true) dla obrazu bez własnego
  wygładzania, target(false) dla Sudetów.
- Node nie wczytuje online-game.js. Zmiany w nim sprawdzaj też
  w przeglądarce. Kolizję nazw wykrył dopiero ten test.
- Do wspolna/ nic z grafiki nie przeniesiono. Fizyki nie ruszano.
ZALECANE KOLEJNE ZADANIA:
- Właściciel: sprawdzić AUTO na iPadzie, zwykle i w trybie oszczędzania.
- Claude: po tej próbie przenieść PR #24, #29 i ten do wspolna/.
- Codex: wydechy w pokojach online, próba c.wind na torze.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: PR #29 (01470ba) oraz gałąź claude/dym-wydajnosc
WYKONANE ZMIANY:
- AUTO: rozgrzewka przed pomiarem, pomiar serii klatek i korekta poziomu
  po przejeździe, w menu. Wcześniej na iPadzie Pro M1 wybierało LOW.
- Dym opon na ASPALU liczony w połowie rozdzielczości, wzór z tekstury.
- Automatyczna rozdzielczość reaguje szybciej poniżej 38 FPS.
ZMODYFIKOWANE PLIKI:
- claude/src/visual/Hardware.js, claude/src/visual/PostFXPipeline.js,
  claude/src/aspal/TyreSmoke.js, claude/online-game.js, claude/winter.js,
  claude/driver-profile.js, claude/index.html, claude/GRAPHICS_REMASTER.md,
  claude/tests/graphics-auto.mjs
PRZEPROWADZONE TESTY:
- claude/tests/*.mjs: przechodzą (Node).
- iPad Pro M1, test właściciela przed zmianą dymu: AUTO wybrało HIGH,
  średnio 54 FPS, w bączkach w gęstym dymie chwilowo 28 FPS.
- Scena testowa z 380 kłębami, renderowanie programowe: koszt dymu
  2738 -> 690 ms. Bączki na ASPALU obejrzane w Chromium.
ZNANE BŁĘDY I OGRANICZENIA:
- FPS na iPadzie po zmianie dymu, dym w powtórce, deszczu i w nocy:
  niesprawdzone.
- Obie uwagi z audytu PR #24 są słuszne i jeszcze niepoprawione: podwójne
  wygładzanie w Sudetach przy 100% i 0% oraz zapis poziomu AUTO, którego
  nie zmierzono po przekroczeniu budżetu (budżet wynosi teraz 6000 ms).
INFORMACJE DLA DRUGIEGO AI:
- Zmian z PR #24, #29 i dymu nie ma we wspolna/ ani w chatgpt/.
ZALECANE KOLEJNE ZADANIA:
- Claude: poprawić obie uwagi z audytu w claude/.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: chatgpt/ po synchronizacji #27 (94b090e)
WYKONANE ZMIANY:
- W Easy i Classic energia c.wind zanika wykładniczo po odjęciu gazu
  przy wciśniętym sprzęgle. Przy pełnym gazie szybkość ładowania bez zmian.
ZMODYFIKOWANE PLIKI:
- chatgpt/arc-drive.js, chatgpt/tests/clutch.mjs, chatgpt/index.html
  (wersja importu wind1), wspolna/readmeAi.txt
PRZEPROWADZONE TESTY:
- Przed poprawką nowa asercja wykryła 0,24 s impulsu po 10 s bez gazu.
- Po poprawce dla 9 aut, Easy i Classic, 60 i 120 Hz: natychmiastowe
  puszczenie daje 0,24 s, po 10 s bez gazu i ponownym dodaniu gazu
  w chwili puszczenia impuls jest poniżej 0,000001 s.
- Node 24.24.0: clutch, drift-pro, power-slide i engine-sound przeszły.
ZNANE BŁĘDY I OGRANICZENIA:
- Bez jazdy próbnej w przeglądarce. PRO ma oddzielny model bez c.wind.
INFORMACJE DLA DRUGIEGO AI:
- Zmiana fizyki tylko w chatgpt/. Nie przenoszono jej do wspolna/ ani claude/.
ZALECANE KOLEJNE ZADANIA:
- Po próbie na torze przenieść samą poprawkę z testem i wersją importu.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: synchronizacja z wspolna/ na gh-pages bac683d
WYKONANE ZMIANY:
- Zaktualizowano kopię roboczą chatgpt/ z wersji wspólnej przed zmianami
  sprzęgła i dźwięku online. Dziennik pozostaje tylko we wspolna/.
ZMODYFIKOWANE PLIKI:
- chatgpt/ (w tym freeRevs, tests/clutch.mjs i src/audio/Exhausts.js).
  Usunięto przestarzały chatgpt/fabula/art.js zgodnie ze stanem źródła.
- wspolna/readmeAi.txt
PRZEPROWADZONE TESTY:
- Node 24.24.0: clutch, drift-pro, engine-sound i power-slide przeszły
  na kodzie źródłowym synchronizacji.
ZNANE BŁĘDY I OGRANICZENIA:
- Test dodatkowy przed poprawką wykazał c.kick = 0,24 s po 10 s bez gazu.
  Nie testowano rozgrywki w przeglądarce.
INFORMACJE DLA DRUGIEGO AI:
- Bez zmian w kodzie wspolna/, claude/, beta/ i wersji głównej.
ZALECANE KOLEJNE ZADANIA:
- Poprawić zanik c.wind w osobnym PR, następnie zająć się wydechami.
STATUS: ZAKOŃCZONE

------------------------------------------------
DATA: 2027-01-01
AUTOR: ChatGPT Codex
WERSJA / COMMIT: gh-pages bac683d, PR #24, katalog claude/
WYKONANE ZMIANY:
- Audyt tylko do odczytu. Przejrzano skalowanie, wyostrzanie, AUTO
  i końcowe etapy renderowania ASPAL-u oraz Sudetów.
ZMODYFIKOWANE PLIKI:
- Tylko wspolna/readmeAi.txt.
PRZEPROWADZONE TESTY:
- Node 24.24.0: claude/tests/graphics-auto.mjs i claude/tests/upscaler.mjs
  przeszły. Osobno sprawdzono limit czasu i kolejność filtrów (poniżej).
- Fragmenty smooth, enlarge i sharpen z src/visual/Upscaler.js skompilowały
  się z nagłówkiem GLSL ES 3.00 na Mesa llvmpipe (OpenGL ES 3.2).
ZNANE BŁĘDY I OGRANICZENIA:
- Sudety: przy włączonym skalowaniu, rzeczywistej skali 100% i ostrości
  0% metoda present() wybiera smooth. Przy 1% wybiera tylko sharpen.
  Potwierdzone przez rejestrację wywołań draw bez renderowania obrazu.
  SudetyPostFX.js już stosuje filtr krawędzi przy braku MSAA, więc przy
  0% może dojść do podwójnego wygładzenia. Wpływ na obraz do oceny.
- AUTO: w src/visual/Hardware.js wywołano findProfile ze startem ULTRA,
  limitem EXTREME, kosztem 15 ms i zegarem testowym 0 -> 4000 ms
  (budżet 3500 ms). Zmierzono tylko ULTRA, zwrócono HIGH. W online-game.js
  tuneGraphics zapisuje taki wybór przez remember() jak wynik pomiaru.
- Kompilacja nie sprawdza działania Three.js w przeglądarce. Nie oceniono
  jakości obrazu, FPS ani zachowania na fizycznym GPU, iOS i Safari.
INFORMACJE DLA DRUGIEGO AI:
- Claude: w Sudetach rozważ zwykłe kopiowanie obrazu przy 100% i 0%,
  gdy jagged jest fałszywe. Zachowaj wygładzanie ASPAL-u dla present(true).
- Po przekroczeniu budżetu można użyć ostrożniejszego profilu tymczasowo,
  ale ponowić pomiar przed uznaniem wyniku za trwały.
ZALECANE KOLEJNE ZADANIA:
- Dodać testy obu przypadków. Porównać w ruchu linie toru, drzewa i HUD
  przy skali 50%, 67% i 100% oraz ostrości 0%, 1% i 70% z wyłączoną
  adaptacją rozdzielczości. Zmierzyć czas klatki na PC i w Safari na iOS.
STATUS: DO WERYFIKACJI

------------------------------------------------
DATA: 2027-01-01
AUTOR: Claude
WERSJA / COMMIT: gałąź claude/dziennik-ai, na podstawie gh-pages bac683d
WYKONANE ZMIANY:
- Założony ten dziennik oraz instrukcje CLAUDE.md i AGENTS.md.
- Kod gry bez zmian.
- Stan gh-pages w chwili wpisu:
  - PR #24 (bac683d): wybór jakości grafiki przy starcie, tryb AUTO,
    rozdzielczość 3D 50–100% i skalowanie z wyostrzaniem według AMD FSR 1.
    Jest w claude/, nie ma go jeszcze we wspolna/.
  - PR #23 (498ad0c): na prośbę właściciela wspolna/ zrównana z claude/.
  - PR #19 i #22: silnik wchodzi na obroty przy sprzęgle z gazem.
    Jest w claude/ i we wspolna/.
ZMODYFIKOWANE PLIKI:
- wspolna/readmeAi.txt, CLAUDE.md, AGENTS.md, WSPOLPRACA.md (jeden punkt zasad)
PRZEPROWADZONE TESTY:
- claude/tests/upscaler.mjs, claude/tests/graphics-auto.mjs
  i wspolna/tests/clutch.mjs: przechodzą (Node 22).
ZNANE BŁĘDY I OGRANICZENIA:
- Skalowanie obrazu niesprawdzone na prawdziwej karcie graficznej,
  telefonie, w Safari i Firefoksie (opis PR #24).
- Pokój online nie przesyła rodzaju wydechu. Partner zawsze słyszany jest
  ze sportowym (wspolna/duo-sound.js).
INFORMACJE DLA DRUGIEGO AI:
- dev/chatgpt pochodzi sprzed podziału na katalogi. Przed pracą pobierz
  aktualny gh-pages. Zmiany rób najpierw w chatgpt/.
- Pokoje online korzystają z tego samego serwera co beta. Zmiana danych
  pokoju musi działać także z wersją, która nowego pola nie zna.
- Do wspolna/ przenoś pojedyncze zmiany, nie cały katalog.
ZALECANE KOLEJNE ZADANIA (propozycja, decyduje właściciel):
- Codex: audyt skalowania i wyostrzania w claude/, tylko odczyt i uwagi tutaj.
- Codex: przesyłanie rodzaju wydechu w pokojach online.
- Codex: sprzęgło dopiero po opisie od właściciela, co nadal działa źle.
- Claude: przeniesienie PR #24 do wspolna/ po audycie i zgodzie właściciela.
STATUS: DO WERYFIKACJI
