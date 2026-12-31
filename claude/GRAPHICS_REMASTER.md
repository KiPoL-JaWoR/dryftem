# #DRYFTEM – remaster graficzny

Gałąź `claude/remaster`, katalog `claude/`. Stan na 31.12.2026.
Zrobiona jest **część pokazowa**. Cały remaster nie jest ukończony; lista dalszych prac jest na końcu.

## 1. Audyt: co było wcześniej

| Obszar | Stan przed remasterem |
| --- | --- |
| Auta | Kanciaste bryły, płaskie lampy, proste felgi, ciemne nieprzezroczyste szyby |
| Garaż 3D | Auto na świecącej podstawce w czarnej pustce |
| ASPAL | Schodkowe góry, choinki z kilku trójkątów, granatowe ściany bez detalu, jednolite niebo |
| Kabina na ASPALU | Płaski rysunek 2D (kabina 3D była tylko w Sudetach) |
| Dym | Płaskie plamy rysowane na wierzchu gotowego obrazu, bez światła i zasłaniania |
| Sudety 2.0 | Dobry poziom, zostają bazą |

## 2. Co zostało zrobione

| Etap | Zmiany |
| --- | --- |
| 1. Samochody | Nowe nadwozia: E36 Compact, Touring, E46 Coupé, E46 Compact T, Golf IV, Kameleon, Gminowóz. Lakier wielowarstwowy z drobinkami, kurzem i kroplami; szyby z widocznym wnętrzem; lampy z odbłyśnikami; felgi, bieżnik, napisy na oponach, tarcze i zaciski |
| 2. Classic Customs Garage 3D | Prawdziwa hala: beton z odbiciami, narzędzia, opony, podnośnik, silnik na stojaku, głębia ostrości; nowa mechanika (R4/R6, V8, turbo, intercooler, zawieszenie, klatka) |
| 3. ASPAL | Asfalt z łatami, pęknięciami i śladami gumy, pobocza, roślinność, garaże z widzami, brama, nowe niebo dla każdej pogody |
| 4. Kabiny 3D na ASPALU | Osobne wnętrza aut, żywe zegary, lusterka z widokiem do tyłu (od HIGH), krople i wycieraczki |
| 5. Dym, pył i mgła wodna | Chmury 3D oświetlone słońcem, reflektorami i lampami STOP, reagujące na poślizg, prędkość i wiatr |

Tryb **KLASYCZNA** nadal pokazuje poprzednie otoczenie, kabinę 2D i stary dym. Nowe nadwozia są w obu trybach.

**Nie zmieniono:** fizyki, tuningu, punktacji, multiplayera, dźwięku, kariery, sterowania, zapisów, przebiegu tras ani kolizji. W `online-game.js` zmieniły się trzy wywołania rysujące obraz.

## 3. Przed i po

| Przed | Po |
| --- | --- |
| ![](docs/remaster/aspal-przed.jpg) | ![](docs/remaster/aspal-po.jpg) |
| ![](docs/remaster/compact-przed.jpg) | ![](docs/remaster/compact-po.jpg) |
| ![](docs/remaster/garaz-przed.jpg) | ![](docs/remaster/garaz-po.jpg) |

| Nowe | |
| --- | --- |
| ![](docs/remaster/kabina-dzien.jpg) | ![](docs/remaster/kabina-noc.jpg) |
| ![](docs/remaster/dym-dzien.jpg) | ![](docs/remaster/dym-zachod.jpg) |
| ![](docs/remaster/sudety-noc.jpg) | |

Zdjęcia dymu pochodzą sprzed ostatniej korekty: w grze jest on nieco rzadszy i nie zasłania auta gracza.

## 4. Pomiary

RTX 4070 Ti SUPER, Ryzen 7 5800X3D, okno 1920×1080. Wartości to czas **GPU / CPU jednej klatki w ms**, a nie FPS.
Karta zmienia taktowanie przy małym obciążeniu, więc różnice poniżej ok. 1 ms (np. LOW wolniejszy od HIGH) nie są miarodajne.

| ASPAL, dzień | Przed, z zewnątrz | Po, z zewnątrz | Po, kabina 3D | Po, gęsty dym |
| --- | --- | --- | --- | --- |
| LOW (1344×756) | 0,64 / 1,1 | 1,00 / 1,3 | 1,21 / 1,1 | 0,83 / 1,3 |
| MEDIUM (1728×972) | – | 2,18 / 1,7 | 1,48 / 1,5 | 1,80 / 1,7 |
| HIGH (1920×1080) | 1,96 / 1,4 | 1,26 / 1,6 | 0,51 / 1,7 | 2,47 / 1,7 |
| ULTRA (2400×1350) | 2,10 / 1,7 | 1,91 / 2,3 | 0,99 / 2,1 | 3,82 / 2,3 |
| EXTREME (2400×1350) | – | 1,65 / 2,3 | 0,94 / 2,1 | – |
| CINEMATIC (2400×1350) | 1,83 / 1,7 | 1,72 / 2,2 | 1,02 / 2,1 | 4,55 / 2,3 |

Liczba trójkątów w HIGH wzrosła ze 197 tys. do 577 tys., a wywołań rysowania z 209 do 324.
Kolumny „zewnątrz" i „kabina" zmierzono przed dodaniem dymu 3D i przed włączeniem odbić nieba w LOW.

Sudety, noc ze śniegiem (z zewnątrz | kabina): LOW 0,38 / 1,3 | 0,44 / 0,9; HIGH 1,38 / 1,5 | 0,73 / 1,2; ULTRA 2,18 / 1,6 | 1,41 / 1,3.

Na tym komputerze wszystkie zmierzone klatki mieszczą się w 8,3 ms (120 Hz). **Celów dla 1440p, iPada Pro M1 i iPhone'a 15 Pro Max nie sprawdzono.**

## 5. Testy

Sprawdzone, bez błędów JavaScriptu i shaderów:

- wszystkie 11 aut na ASPALU, w tym radiowóz i Gminowóz (zapis testowy odblokowano i przywrócono);
- ASPAL oryginalny: dzień, noc, deszcz, zachód, mgła, śnieg; ASPAL 720 m: dzień i noc;
- Sudety 2.0: noc ze śniegiem, dzień, deszcz, kabina;
- profile LOW, HIGH i ULTRA na obrazie; MEDIUM, EXTREME i CINEMATIC tylko w pomiarze;
- przełączanie GRAFIKA 2.0 ⇄ KLASYCZNA na ASPALU, zewnątrz i w kabinie;
- pion 375×812 i poziom 844×390 (emulacja na komputerze, nie telefon);
- garaż: Compact Ziomka i E46 Mańka z turbo V8;
- otwarcie Powtórki PRO i jej obraz.

**Nie sprawdzono:** prawdziwego iPada i iPhone'a, jazdy online z drugim graczem, całej kariery, pościgu, rozwałki opon, wyglądu mocno uszkodzonych aut, wszystkich stylów tuningu, zapisu filmu z powtórki, huraganu, klasycznych Sudetów, garażu pozostałych aut.

Znane ograniczenia:

- przy pierwszym wejściu do kabiny przez chwilę widać starą kabinę 2D, zanim wczyta się model 3D;
- w LOW i MEDIUM lusterka w kabinie na ASPALU pokazują tylko kolor nieba;
- dym 3D ma tylko auto gracza.

## 6. Następne zadania, w kolejności

1. Nowe nadwozia Team 01 i Team 02 oraz wyposażenie radiowozu (radiowóz w pościgu ma jeszcze starą bryłę).
2. Test na iPadzie i iPhonie, potem automatyczny dobór jakości według pomiarów.
3. Regresja z listy „Nie sprawdzono".
4. Dym 3D rywali i graczy online; płomienie, iskry i odłamki w 3D.
5. Rozgrzane tarcze, zużycie i uszkodzenie opon na podstawie istniejących danych.
6. Kierunkowskazy, światła awaryjne i asymetryczny snop świateł na ASPALU.
7. Kamery i powtórki: bezwładność, głębia ostrości, koło, dron.
8. Menu, HUD, wybór auta i ekran wyników.
9. Postacie 3D i animacje w garażu.
10. Płynne przejścia pory dnia i pogody.
11. Siatki, kontenery i większe trybuny na ASPALU. Auto może wjechać wszędzie, więc nowe obiekty stałe wymagają zgody na zmianę kolizji.
