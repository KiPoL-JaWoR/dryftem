# #DRYFTEM – remaster graficzny

Gałęzie `claude/remaster` (etapy 1–5), `claude/team-policja` (etap 6) i `claude/efekty` (etap 7), katalog `claude/`. Stan na 31.12.2026.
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
| 6. Team 01, Team 02 i radiowozy | Nadwozia E46 bez przedniego zderzaka: rama z giętych rur, intercooler z rurami, chłodnica, lampy z obręczami i wlotem powietrza, naklejki ułożone na blachach. Radiowóz w pościgu i radiowóz gracza: nowe nadwozie, belka LED, pas odblaskowy, anteny. Rozbite lampy i wyrwana rama trzymają się pogniecionego nadwozia |
| 7. Efekty 3D | Iskry, płomienie z wydechu i ich blask na asfalcie; zderzak, lusterka, szkło, plastik i opony po uderzeniu; para z chłodnicy i kałuża płynu; dym, mgła wodna i śnieg spod kół patrolu i drugiego gracza; kamyki spod kół zasłaniane przez auto; dym 3D w powtórkach, także po przewinięciu. Rozbite lampy nie świecą |

Tryb **KLASYCZNA** nadal pokazuje poprzednie otoczenie, kabinę 2D i stary dym. Nowe nadwozia są w obu trybach.

**Nie zmieniono:** fizyki, tuningu, punktacji, multiplayera, dźwięku, kariery, sterowania, zapisów, przebiegu tras ani kolizji. W `online-game.js` zmieniły się trzy wywołania rysujące obraz, a w etapie 6 jedno, które przy starcie pościgu wczytuje pełny model radiowozu. Ruch patrolu jest bez zmian.

Etap 7 dodaje do zdarzeń kolizji prędkość i kierunek auta, a do klatek powtórki gaz, poślizg kół i chwilę strzału z wydechu. Są to dane tylko do rysowania; siły, szkody i zapisy się nie zmieniły.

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

**Team 01 – przed i po**

![Team 01 przed](docs/remaster/team-przed.jpg)
![Team 01 po](docs/remaster/team-po.jpg)

**Team 02 w garażu, radiowóz nocą i w Sudetach**

![Team 02](docs/remaster/team-garaz.jpg)
![Radiowóz nocą](docs/remaster/radiowoz-noc.jpg)
![Radiowóz w Sudetach](docs/remaster/radiowoz-sudety.jpg)

Efekty z etapu 7:

| Płomienie | Iskry | Para |
| --- | --- | --- |
| ![Płomienie](docs/remaster/efekty-plomien.jpg) | ![Iskry](docs/remaster/efekty-iskry.jpg) | ![Para](docs/remaster/efekty-para.jpg) |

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

Etap 6, ASPAL w dzień, Team 02, okno 1920×1080, GPU / procesor w ms:

| Profil | Jazda swobodna | Pościg, patrol w kadrze |
| --- | --- | --- |
| LOW | 0,32 / 1,4 | 0,34 / 1,8 |
| HIGH | 0,88 / 1,8 | 1,34 / 2,4 |
| ULTRA | 1,54 / 2,6 | 1,74 / 3,2 |

Pierwszy start pościgu tworzy model radiowozu przez ok. 0,2 s (raz na wczytanie strony).

Etap 7, czas GPU klatki na RTX 4070 Ti SUPER (ASPAL, dzień, E36 Compact, okno 1920×1080):

| Profil | Auto sprawne | Auto z parą z chłodnicy |
| --- | --- | --- |
| LOW | 0,33 ms | 0,42 ms |
| HIGH | 0,88 ms | 1,19 ms |
| ULTRA | 1,53 ms | 2,00 ms |

Pierwsze uderzenie nie kompiluje żadnego programu graficznego (ASPAL i Sudety).

## 5. Testy

Sprawdzone, bez błędów JavaScriptu i shaderów:

- wszystkie 11 aut na ASPALU, w tym radiowóz i Gminowóz (zapis testowy odblokowano i przywrócono);
- ASPAL oryginalny: dzień, noc, deszcz, zachód, mgła, śnieg; ASPAL 720 m: dzień i noc;
- Sudety 2.0: noc ze śniegiem, dzień, deszcz, kabina;
- profile LOW, HIGH i ULTRA na obrazie; MEDIUM, EXTREME i CINEMATIC tylko w pomiarze;
- przełączanie GRAFIKA 2.0 ⇄ KLASYCZNA na ASPALU, zewnątrz i w kabinie;
- pion 375×812 i poziom 844×390 (emulacja na komputerze, nie telefon);
- garaż: Compact Ziomka i E46 Mańka z turbo V8;
- otwarcie Powtórki PRO i jej obraz;
- etap 6: Team 01 i 02 na ASPALU w dzień, Team 01 w pościgu nocą, Team 02 w Sudetach, w kabinie i w garażu; pościg w LOW, HIGH i ULTRA oraz w Sudetach; radiowóz gracza w dzień; rozbite i naprawione auto.

**Nie sprawdzono:** prawdziwego iPada i iPhone'a, jazdy online z drugim graczem, całej kariery, pełnego pościgu do końca czasu, rozwałki opon, wyglądu uszkodzeń na każdym aucie, wszystkich stylów tuningu, zapisu filmu z powtórki, huraganu, klasycznych Sudetów, garażu pozostałych aut.

Znane ograniczenia:

- przy pierwszym wejściu do kabiny przez chwilę widać starą kabinę 2D, zanim wczyta się model 3D;
- w LOW i MEDIUM lusterka w kabinie na ASPALU pokazują tylko kolor nieba;
- dym 3D ma tylko auto gracza;
- małe lusterko pościgu rysuje procesor, dlatego patrol ma w nim prosty model;
- para i podniesiona maska po stłuczce to nadal stary, kanciasty efekt.

Etap 7: płomienie w 9 autach; uderzenie na ASPALU i w Sudetach; para w dzień, w nocy i w Sudetach; pościg w dzień, w deszczu, w huraganie i w Sudetach (poślizg patrolu wymuszony tylko w teście); powtórka z przewijaniem; tryby opony, bączki i drift; tryb KLASYCZNA. Zapis tej samej jazdy w Sudetach (8 odcinków, te same klawisze) dał identyczne pozycje, prędkości i punkty jak przed zmianą.

Etap 7, nie sprawdzono: dym drugiego gracza w prawdziwej jeździe online, iPad i iPhone, nagrywanie filmu, kariera, poślizg patrolu wywołany samą grą.

## 6. Następne zadania, w kolejności

1. Test na iPadzie i iPhonie, potem automatyczny dobór jakości według pomiarów.
2. Regresja z listy „Nie sprawdzono".
3. Światło iskier i płomieni na nadwoziach, ślady rozlanego płynu za autem.
4. Rozgrzane tarcze, zużycie i uszkodzenie opon na podstawie istniejących danych.
5. Kierunkowskazy, światła awaryjne i asymetryczny snop świateł na ASPALU.
6. Kamery i powtórki: bezwładność, głębia ostrości, koło, dron.
7. Menu, HUD, wybór auta i ekran wyników.
8. Postacie 3D i animacje w garażu.
9. Płynne przejścia pory dnia i pogody.
10. Siatki, kontenery i większe trybuny na ASPALU. Auto może wjechać wszędzie, więc nowe obiekty stałe wymagają zgody na zmianę kolizji.
