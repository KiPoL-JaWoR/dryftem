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
