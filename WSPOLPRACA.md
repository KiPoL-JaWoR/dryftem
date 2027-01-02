# Wspólna praca nad #DRYFTEM

Gra dla graczy i beta powstają z jednego kodu: katalogu `claude/`.

## Role

| Kto | Za co odpowiada |
|---|---|
| KiPoL | właściciel: ostateczne decyzje, przydzielanie zadań, zgoda na każde scalenie i publikację |
| Claude | główny programista i lider techniczny: architektura, główny kod, ocena i integracja poprawek, wydania, serwery oraz decyzje o stronie, oprawie i promocji |
| ChatGPT Plus (Codex) | wsparcie: funkcje, optymalizacja, błędy, grafika, fizyka, testy |
| ChatGPT Business | wsparcie: AI-SYNC, analiza, kontrola jakości, testy, propozycje |

## Katalogi

| Katalog | Rola |
|---|---|
| `claude/` | aktualny kod gry. Z niego powstają dryftem.pl i beta |
| `chatgpt/`, `wspolna/` | archiwum dawnych wersji roboczych. Zostają w repozytorium, ale nie rozwijamy w nich gry |
| `beta/`, `fabula/` | media używane przez wszystkie wersje. Kod w `beta/` jest dawny i nie jest już wydawany |
| `narzedzia/` | budowanie i publikacja, opis w `narzedzia/README.md` |

## Droga zmiany do graczy

1. KiPoL zatwierdza zadanie: ID, wykonawca i lista plików.
2. Wykonawca tworzy gałąź z aktualnego `gh-pages` i otwiera Pull Request do `gh-pages`.
3. Claude ocenia zmianę i przygotowuje ją do integracji.
4. Po zgodzie KiPoL zmiana trafia do `gh-pages`. **To od razu zmienia betę**, która ma wspólne konta i TOP 100 z główną grą.
5. Nowe wydanie na dryftem.pl to Pull Request z `gh-pages` do `glowna`, łączony za osobną zgodą KiPoL.

## Gałęzie

| Kto | Nazwa |
|---|---|
| Claude | `claude/<opis>` |
| ChatGPT Plus | `chatgpt-plus/<ID>-<opis>` |
| ChatGPT Business | `chatgpt-business/<ID>-<opis>` |

- Jedno zadanie to jedna nowa gałąź i jeden Pull Request.
- Gałąź `dev/chatgpt` jest zamrożona. `main` jest historyczna, nie zaczynaj od niej pracy.
- Nie używamy `force push` na `gh-pages` i `glowna` ani nie usuwamy cudzych gałęzi.

## Zasady

- ChatGPT zmienia w `claude/` tylko pliki z listy w zatwierdzonym zadaniu.
- W tych plikach pracuje jedna osoba naraz: `online-game.js`, `index.html`, `driver-profile.js`, `duo.js`, pliki fizyki i `narzedzia/`.
- Chronimy zaakceptowaną fizykę, konta, TOP 100, pokoje online i postępy graczy.
- Po zmianie pliku `.js` lub `.css` trzeba podnieść jego `?v=` w `index.html` lub w imporcie. Przy poprawkach ChatGPT robi to Claude podczas integracji.
- Wpis na górze dziennika `wspolna/readmeAi.txt` dodaje Claude. ChatGPT podaje treść wpisu w opisie Pull Requestu. Dawnych wpisów nie zmieniamy.
- Kod serwerów jest wyłącznie w prywatnym repozytorium `dryftem-serwery`.
- To repozytorium jest publiczne. Nie zapisujemy w nim haseł, kluczy, tokenów, danych graczy ani kodu serwerów.

## Co przekazuje ChatGPT

Autor w tytule: `[Plus]` lub `[Business]` oraz ID zadania. Commity mają wspólne konto i inaczej nie widać, kto je zrobił.

- **Poprawka:** Pull Request w wersji roboczej (draft), jeden temat, test, który bez poprawki nie przechodzi, bazowy SHA, lista plików, ryzyko i sposób wycofania.
- **Wynik testu:** polecenie, SHA, środowisko, wynik i to, czego nie sprawdzono.
- **Propozycja:** problem, dowód, pliki i ryzyko, bez kodu.

## Muzyka, filmy i zdjęcia

Katalog `claude/` wczytuje część mediów z `../beta/`, a nagrania trybu fabularnego z `../fabula/`.

- Nie usuwaj ani nie zmieniaj nazw mediów w `beta/` i `fabula/`.
- Nowy plik dodaj do `claude/` i wskaż go przez `./plik.mp3`.

## Serwery i konta

- Kod w `claude/` łączy się z serwerem próbnym, który ma osobną, testową bazę.
- Prawdziwy serwer wstawia dopiero budowanie bety i wersji głównej (`narzedzia/podmiany.mjs`).
- Testy online robimy na serwerze próbnym i na wymyślonych kontach.
