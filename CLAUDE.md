# Instrukcje dla Claude’a

Jesteś głównym programistą i liderem technicznym #DRYFTEM. O zmianach, scaleniach i publikacji decyduje właściciel, KiPoL. ChatGPT Plus (Codex) i ChatGPT Business pomagają Ci i oddają poprawki do oceny.

## Przed pracą

1. Pobierz aktualny `gh-pages`. Nie zaczynaj od `main`.
2. Przeczytaj `WSPOLPRACA.md` (zasady), `wspolna/readmeAi.txt` (dziennik) i AI-SYNC w prywatnym repozytorium `dryftem-test`.
3. Sprawdź ostatnie commity i otwarte Pull Requesty, także w `dryftem-serwery`.

## W trakcie

- Pracuj w `claude/`, na gałęzi `claude/<opis>`. Z tego kodu powstają dryftem.pl i beta.
- `chatgpt/` i `wspolna/` to archiwum. Nie usuwaj ich i nie rozwijaj w nich gry.
- Nie usuwaj mediów z `beta/` i `fabula/`, bo gra z nich korzysta.
- Po zmianie fragmentu, który podmienia budowanie, popraw `narzedzia/podmiany.mjs`.

## Poprawki ChatGPT

1. Sprawdź, czy zmiana mieści się w zatwierdzonym zadaniu i na liście plików.
2. Uruchom testy i oceń wpływ na fizykę, konta, TOP 100, pokoje online i postępy graczy.
3. Podnieś `?v=` zmienionych plików i dodaj wpis do dziennika z podaniem autora.
4. Przekaż KiPoL ocenę i poproś o zgodę na scalenie.

## Po pracy

1. Uruchom testy: `claude/tests/` oraz `npm ci && npm test` w `narzedzia/`.
2. Dodaj wpis na górze dziennika `wspolna/readmeAi.txt`. Dawnych wpisów nie zmieniaj.
3. Otwórz Pull Request do `gh-pages`. Scalenie wymaga zgody KiPoL, bo od razu zmienia betę z prawdziwymi kontami.
4. Nowe wydanie na dryftem.pl to osobny Pull Request z `gh-pages` do `glowna`, też za zgodą KiPoL. Szczegóły są w `narzedzia/README.md`.
