# Budowanie i publikacja #DRYFTEM

Skrypty tworzą gotową do publikacji wersję gry. Katalogów z kodem nie zmieniają.

```bash
cd narzedzia
npm ci
node buduj.mjs claude wspolna      # wynik: narzedzia/wydanie/
node podglad.mjs claude            # podgląd z nagłówkami jak na Cloudflare
npm test
```

Wersje: `claude`, `chatgpt`, `wspolna`, `beta`, `glowna`.

## Co robi budowanie

- Łączy i zmniejsza JS, CSS i HTML. Nie ma map źródeł ani komentarzy.
- Stosuje mapę importów tak jak przeglądarka. To ważne: mapa podmienia `sound.js` na `duo-sound.js`.
- Publikuje tylko pliki z listy dozwolonych. Testy, dokumenty i dziennik nie trafiają do wydania.
- Dodaje nagłówki bezpieczeństwa (`_headers`) i licencje (`licencje.txt`).
- Tworzy ustawienia Cloudflare z wyłączonymi podglądami, żeby nie było wejścia obok logowania.
- W wersjach roboczych wpisuje nazwę do `data-wersja`. Dzięki temu `wersja.js` nadal oddziela zapisy i nie wysyła wyników do TOP 100. Bez obsługi tego pola budowanie się nie uda.

## Nowe zewnętrzne adresy

Gra łączy się tylko z adresami wpisanymi w `wersje.mjs` (`serwery`) i w regule CSP w `buduj.mjs`. Nowe radio, serwer lub ramkę trzeba tam dopisać.

## Serwery bety i wersji głównej

Beta i główna powstają z tego samego kodu `claude/` i mają wspólne konta oraz TOP 100. Budowanie podmienia serwer próbny na `dryftem-konta` z prawdziwą bazą (`podmiany.mjs`). Beta zmienia się razem z `gh-pages`, a główna dopiero po zgodzie właściciela. Dawny kod w `beta/` zostaje w repozytorium, ale nie jest już wydawany. Jeśli ktoś zmieni podmieniany fragment, budowanie się zatrzyma i trzeba poprawić `podmiany.mjs`.

## Wydanie główne (dryftem.pl)

`glowna` powstaje z kodu `claude/`, bez napisu BETA i bez izolacji zapisów. Cloudflare buduje ją z gałęzi **`glowna`**, a nie z `gh-pages`. Nowe wydanie dla graczy to Pull Request z `gh-pages` do `glowna`, łączony tylko za zgodą właściciela. Dzięki temu praca w `claude/` nie zmienia gry na dryftem.pl.

## Zamknięcie gry na czas prac

`przerwa:true` przy wersji `glowna` w `wersje.mjs` sprawia, że wydanie zawiera tylko stronę „Trwają prace” z katalogu `prace/` i `postepy.html`. Żaden plik gry się tam nie znajdzie. Beta działa normalnie. Żeby otworzyć grę, wpisz `przerwa:false` i zrób Pull Request do `glowna`.

## Przenoszenie postępów

- `przenosiny/`: strona na starym adresie. Działa tylko w domenie `kipol-jawor.github.io`.
- `postepy.html` w wydaniu bety i wersji głównej: przyjmuje postępy.
- Po ustaleniu nowego adresu trzeba wpisać go w `przenosiny/adres.js`.
- Zasady są w `narzedzia/postepy/zapisy.js`. Po zmianie skopiuj plik do `przenosiny/`, pilnuje tego test.

## Cloudflare Workers Builds

Najpierw Access, dopiero potem pierwsza publikacja.

| Pole | Wartość |
|---|---|
| Gałąź | `gh-pages` |
| Katalog | `narzedzia` |
| Polecenie budowania | `npm ci && node buduj.mjs claude` |
| Polecenie publikacji | `npx wrangler@4.177.0 deploy --config wydanie/claude.wrangler.json` |

Nazwa projektu musi być taka sama jak `worker` w `wersje.mjs`.
Dla innej wersji zmień `claude` w obu poleceniach, na przykład na `beta`.

Cloudflare zakłada projekt na gałęzi `main` i pierwsze budowanie kończy się błędem „root directory not found”. Trzeba wtedy ustawić w Settings → Build gałąź `gh-pages`. Nowe budowanie ruszy po następnym połączeniu z `gh-pages`.
