# #DRYFTEM · Faza 4

[Diff gry](https://github.com/KiPoL-JaWoR/dryftem/commit/f2fec74564fedd6a2362cb04d4169965bc243ca7) · [Próbki JSONL](phase4.jsonl) · [Pomiar](phase4.cjs) · [Testy mechaniki wizualnej](phase4-check.mjs)

Na placu ASPAL mediana czasu klatki spadła na obu profilach. W Sudetach mediana wzrosła o 2,5%, choć P95 spadło. Na ULTRA P95 nieznacznie wzrosło. Wyniki pojedynczej serii nie gwarantują poprawy na sprzęcie gracza.

## Stałe kadry 1280 × 720

| Scena | Mediana przed → po (ms) | P95 przed → po (ms) | Zrzuty |
|---|---:|---:|---|
| aspal-HIGH | 277,85 → 260,95 | 308,10 → 305,50 | [przed](p4-before-aspal-HIGH.jpg) · [po](p4-after-aspal-HIGH.jpg) |
| aspal-ULTRA | 388,25 → 342,35 | 418,90 → 422,70 | [przed](p4-before-aspal-ULTRA.jpg) · [po](p4-after-aspal-ULTRA.jpg) |
| sudety-HIGH | 446,55 → 457,70 | 591,90 → 527,90 | [przed](p4-before-sudety-HIGH.jpg) · [po](p4-after-sudety-HIGH.jpg) |

Porównanie rewizji 4f3be07 i f2fec74 w Chromium z ANGLE SwiftShader. Zatrzymano automatyczną pętlę. E36 Compact na środku placu (141, 0, −23), podwyższona kamera z gry (141, 4,8, −16,15). W Sudetach kamera pościgowa na początku drogi. Obraz 3D bez nakładek interfejsu. Prędkość przekazana do shadera wynosi 20 m/s przy stałym położeniu, więc rozmycie faktycznie działa, gdy jest włączone. Pięć klatek rozgrzewki, 24 próbki na wariant, mediana i P95 metodą najbliższej rangi (23. próbka po sortowaniu). Odczyt jednego piksela synchronizuje GPU i dodaje narzut. Wcześniejszy audyt mierzył odstępy requestAnimationFrame w ruchu, więc tamte wyniki nie są bezpośrednio porównywalne.

## ASPAL · test narastający na bazie HIGH

| Wariant | Dodany efekt | Mediana ms | P95 ms | Zmiana mediany ms |
|---|---|---:|---:|---:|
| A1 | Bez pięciu badanych efektów | 142,20 | 156,00 | — |
| A2 | Cień 1024 px | 165,35 | 182,20 | 23,15 |
| A3 | Odbicie 640 × 360 | 202,95 | 264,60 | 37,60 |
| A4 | AO 4 próbki | 212,55 | 223,50 | 9,60 |
| A5 | Poświata 0,6 | 279,15 | 296,10 | 66,60 |
| A6 | Rozmycie 3 próbki | 289,40 | 313,10 | 10,25 |

Największy przyrost mediany w tej kolejności dał wariant z efektem „Poświata 0,6” (+66,60 ms). Różnice obejmują interakcje efektów i zmienność stanowiska. A3–A6 wymuszają odbicie wyłącznie w teście. Domyślne HIGH używa mapy otoczenia.

## Weryfikacja obrazu i sterowania efektami

- HIGH ma 4 próbki AO, domyślnie wyłączone rozmycie i ostrzejsze krawędzie na placu. [Zbliżenie bez AO](p4-after-detailOff-HIGH.jpg) i [z AO](p4-after-detailOn-HIGH.jpg) pokazują subtelne przyciemnienie przy nadkolu i dolnej krawędzi zderzaka.
- [Mokry ASPAL na ULTRA](p4-after-wet-ULTRA.jpg) zachowuje odbicia. Na nieruchomym kadrze nie widać dużych schodków. Migotanie w ruchu wymaga oceny na urządzeniu. ULTRA i EXTREME mają 6 próbek AO, odpowiednio 3 i 4 próbki rozmycia, odbicia w połowie każdego wymiaru i maksymalnie 2048 px cienia.
- Sudety nocą na [HIGH](p4-after-night-HIGH.jpg) i [ULTRA](p4-after-night-ULTRA.jpg) zachowują czytelne pobocze i snop reflektorów. W śniegu na [HIGH](p4-after-snow-HIGH.jpg) i [ULTRA](p4-after-snow-ULTRA.jpg) widać odbicie nieba na dachu i ciemny kontur auta. ULTRA mocniej rozmywa śnieg za kołami.
- Chropowatość 0,18 lub 0,38 zależy od przełącznika materiału. Pogoda zmienia światło i jezdnię. Emisja pozycyjnych wynosi 0,4, stopu 3, cofania 1,5 na wstecznym i 0 poza nim. Klosz pozostaje widoczny.
- Sześć aut i radiowóz przeszły test kierunku obrotu czterech kół, skrętu, reakcji lamp i obu wartości chropowatości. Dla radiowozu zasymulowano sygnały ruchu coupé, w tym wsteczny. Test nie zmienia AI patrolu.
- Przy wyłączaniu cieni po ULTRA i ponownym włączeniu na HIGH wykryto błąd niezgodnych rozmiarów bufora. Wyczyszczenie odwołań do nieaktywnych tekstur usunęło błąd. Śnieg i rozbryzgi pozostają ukryte w dodatkowych przebiegach.
- Zablokowano ręczne odbicia płaskie na LOW, MEDIUM i HIGH. Dotychczasowy zapis HIGH nie odróżniał włączonego ręcznie rozmycia od dawnego ustawienia domyślnego. Po migracji rozmycie na HIGH jest wyłączone, kolejne ręczne wybory są zapisywane.

Test przeglądarkowy phase23.cjs przeszedł na wszystkich pięciu profilach. Po starcie z placu zarówno WebGL, jak i wersja awaryjna osiągnęły 3,17 m/s w identycznej próbie sterowania.

## Powtórzenie pomiarów

Z katalogu głównego z Playwright i Chromium. Zmienna BEFORE wskazuje osobny katalog pełnej rewizji 4f3be07, a CHROME opcjonalny plik wykonywalny Chromium.

```sh
BEFORE=/path/to/4f3be07 node audit/phase4.cjs > wyniki.jsonl
DETAIL=1 node audit/phase4.cjs
node --input-type=module < audit/phase4-check.mjs
node audit/phase23.cjs
```
