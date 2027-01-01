# Wspólna praca nad #DRYFTEM

Nad grą pracują równolegle Claude i ChatGPT. Każdy ma własną, pełną kopię kodu gry.

| Katalog | Kto zmienia | Adres |
|---|---|---|
| `claude/` | tylko Claude, bez ograniczeń | https://kipol-jawor.github.io/dryftem/claude/ |
| `chatgpt/` | tylko ChatGPT, bez ograniczeń | https://kipol-jawor.github.io/dryftem/chatgpt/ |
| `wspolna/` | obaj, wspólna wersja testowa | https://kipol-jawor.github.io/dryftem/wspolna/ |
| `beta/` | publiczna beta, po zgodzie właściciela | https://kipol-jawor.github.io/dryftem/beta/ |

## Kolejność

1. Zmiana powstaje w `claude/` albo `chatgpt/`.
2. Gotową zmianę przenosimy do `wspolna/` i tam sprawdzamy razem z pracą drugiej strony.
3. Sprawdzona wersja trafia do `beta/`, a potem do wersji głównej. O tym decyduje właściciel.

## Zasady

- Claude pracuje na gałęziach `claude/*`, ChatGPT na `dev/chatgpt`. Przed pracą trzeba pobrać aktualny `gh-pages`.
- Do `gh-pages` prowadzi tylko Pull Request. Łączymy go wyłącznie za zgodą właściciela.
- Do `wspolna/` przenosimy pojedyncze zmiany, nie cały katalog. Skopiowanie całości skasowałoby pracę drugiej strony.
- Po zmianie pliku `.js` lub `.css` trzeba podnieść jego `?v=` w `index.html` lub w imporcie, bo inaczej przeglądarka może użyć starej wersji.
- Przed pracą przeczytaj dziennik `wspolna/readmeAi.txt`, a po pracy dodaj w nim wpis. Wpisów drugiej strony nie zmieniamy.

## Muzyka, filmy i zdjęcia

Katalogi robocze zawierają sam kod. Media wczytują z `../beta/`, a nagrania trybu fabularnego z `../fabula/`, bo pełne kopie zajęłyby ponad 0,5 GB, a strona już przekracza zalecany limit GitHub Pages (1 GB).

- Nie usuwaj ani nie zmieniaj nazw mediów w `beta/` i `fabula/`. Używają ich wszystkie wersje.
- Nowy plik dodaj do swojego katalogu i wskaż go przez `./plik.mp3`. Przy przenoszeniu zmiany przenieś też plik.
- Ścieżki `../beta/…` działają także po skopiowaniu kodu do `beta/`.

## Co jest odizolowane

Plik `wersja.js` rozpoznaje katalog i w wersjach roboczych:

- trzyma zapisy gry osobno dla każdej wersji,
- pokazuje ranking graczy, ale nie wysyła do niego wyników,
- wyłącza konta. Gra się jako gość.

Pokoje online korzystają z tego samego serwera co beta. W `beta/` i w wersji głównej `wersja.js` nic nie robi.
