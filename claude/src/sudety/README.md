# SUDETY – NOCNA PRZEŁĘCZ 2.0

Nowa oprawa trasy SUDETY w wersji `claude/`. Po lewej stan przed, po prawej po:

![Porównanie](przed-po.jpg)

## Zasada działania

- Moduły wczytują się dopiero po wybraniu Sudetów. Do tego czasu (i po przełączeniu na „KLASYCZNA”) działa dotychczasowa grafika.
- Po wyborze innej trasy `dispose()` zwalnia pamięć GPU i przywraca ustawienia renderera.
- Moduły tylko czytają stan jazdy. Fizyka, kolizje i położenie drzew oraz słupków pochodzą z gry i nie są zmieniane.
- Modele, tekstury i shadery powstają w kodzie. Nie ma obcych zasobów.

| Moduł | Zawartość |
| --- | --- |
| `SudetyWorld` | wejście, wyjście, odcinki trasy, profile jakości |
| `SudetyLighting` | pogody, dwa reflektory z asymetryczną granicą światła, STOP, cienie, niebo |
| `SudetyRoad` | ubity śnieg, koleiny, lód, asfalt, zaspy |
| `SudetyForest` | świerki, krzewy, głazy, LOD i instancing |
| `SudetyProps` | U-1a, znaki, bariery, słupy, latarnie, chaty |
| `SudetyWeather` | płatki śniegu i deszcz na GPU |
| `SudetyParticles` | pył śnieżny, para z wydechu, dym, ślady opon |
| `SudetyVehicles` | śnieg i brud na karoserii, szkło, lampy |
| `SudetyCockpit` | kokpit 3D E36, zegary, wycieraczki, lusterka, szron |
| `SudetyCamera` | bezwładność głowy; opcja „Spokojna kamera w Sudetach” |
| `SudetyPostFX` | mgła wolumetryczna, AO, bloom, ACES, korekcja barw |

## Postęp

- [x] Etap 1: audyt, pomiary i zrzuty przed zmianami
- [x] Etap 2: nocne światło, reflektory, mgła, śnieg
- [x] Etap 3: droga, las, zaspy, otoczenie
- [x] Etap 4: kokpit 3D BMW E36
- [x] Etap 5: karoserie, cząsteczki, kamera
- [x] Etap 6: pomiary i testy regresji

## Pomiary

RTX 4070 Ti SUPER, Ryzen 7 5800X3D, okno 1920×1080, domyślna pogoda, 40 klatek na wynik. Czas GPU / CPU w ms:

| Profil | Obraz | Z zewnątrz | Kabina |
| --- | --- | --- | --- |
| LOW | 1344×756 | 0,37 / 0,9 | 0,44 / 0,7 |
| MEDIUM | 1728×972 | 0,67 / 1,0 | 0,92 / 0,8 |
| HIGH | 1920×1080 | 1,10 / 1,7 | 0,71 / 0,9 |
| ULTRA | 2400×1350 | 1,84 / 1,1 | 1,37 / 1,0 |
| CINEMATIC | 2400×1350 | 2,11 / 1,1 | 1,47 / 1,0 |

Przed zmianami: HIGH 0,31 / 1,1 z zewnątrz i 0,27 / 1,0 w kabinie; CINEMATIC 0,67 / 1,5 i 1,19 / 1,1.
Bieg na żywo w przeglądarce (HIGH, 8 s, 961 klatek): mediana 8,3 ms, 99% klatek do 8,5 ms, najdłuższa 16,7 ms, licznik gry 120 FPS. Próba była krótka: auto ruszyło i po około 50 m zatrzymało się na słupku, więc to nie jest pomiar długiej, szybkiej jazdy.

## Sprawdzone

- ASPAL ORYGINALNY i KLASYCZNY po wizycie w Sudetach, porównane z wersją sprzed zmian: różnią się tylko losowane reklamy, dym i deszcz.
- Ten sam przejazd Sudetami przed i po: identyczna pozycja, kąt, prędkość i punkty.
- `tests/drift-pro.mjs` i `tests/power-slide.mjs` przechodzą.
- Przełączanie Sudety → ASPAL → Sudety bez wycieku pamięci GPU i bez błędów konsoli.
- Wszystkie pogody, pościg, powtórka, „KLASYCZNA”, kierownica po prawej, ekran pionowy (emulacja).

## Do zrobienia i niesprawdzone

- iPad Pro M1 i iPhone 15 Pro Max: brak pomiarów na urządzeniach. Domyślnie dostają profil LOW.
- Gra w duecie z drugim graczem na nowej trasie, kariera i fabuła od początku do końca.
- E46 i Golf mają dotychczasowy kokpit 2D; kokpit 3D jest wspólny dla nadwozi E36.
- Wskaźnik paliwa i temperatury są poglądowe, bo gra nie ma takich danych.
- Tekstury są generowane, więc nie użyto kompresji KTX2.