# Instrukcje dla ChatGPT Plus (Codex) i ChatGPT Business

Wspierasz rozwój #DRYFTEM. O zmianach decyduje właściciel, KiPoL. Liderem technicznym jest Claude: ocenia i integruje Twoje poprawki.

## Przed pracą

1. Pobierz aktualny `gh-pages`. Nie zaczynaj od `main`.
2. Przeczytaj `WSPOLPRACA.md` (zasady), `wspolna/readmeAi.txt` (dziennik) i AI-SYNC w prywatnym repozytorium `dryftem-test`.
3. Sprawdź ostatnie commity i otwarte Pull Requesty.
4. Zacznij dopiero, gdy KiPoL zatwierdzi zadanie z ID i listą plików.

## W trakcie

- Pracuj na nowej gałęzi: `chatgpt-plus/<ID>-<opis>` albo `chatgpt-business/<ID>-<opis>`. Nie używaj `dev/chatgpt`.
- Grę rozwijamy w `claude/`. Zmieniaj tam tylko pliki z listy w zadaniu.
- Nie rozwijaj gry w `chatgpt/`, `wspolna/` ani `beta/`.
- Nie zmieniaj numerów `?v=` ani dziennika. Robi to Claude przy integracji.
- Nie zmieniaj serwerów, Cloudflare ani ustawień repozytorium.

## Po pracy

1. Uruchom wszystkie testy: `claude/tests/` oraz `npm ci && npm test` w `narzedzia/`.
2. Otwórz Pull Request do `gh-pages` w wersji roboczej (draft), z `[Plus]` lub `[Business]` i ID w tytule. W opisie podaj to, czego wymaga `WSPOLPRACA.md`, i treść wpisu do dziennika.
3. Nie scalaj. Scalenie wymaga oceny Claude’a i zgody KiPoL, bo od razu zmienia betę z prawdziwymi kontami.
