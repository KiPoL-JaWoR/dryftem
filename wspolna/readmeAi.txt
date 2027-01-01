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
