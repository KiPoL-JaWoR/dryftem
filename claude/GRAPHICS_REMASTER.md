# #DRYFTEM – remaster graficzny

Gałęzie `claude/remaster` (etapy 1–5), `claude/team-policja` (etap 6), `claude/efekty` (etap 7), `claude/menu-hud` (etap 8), `claude/kamery` (etap 9), `claude/garaz-styl` (etap 10), `claude/swiatla-hamulce` (etap 11) i `claude/plyn-opony` (etap 12), katalog `claude/`. Stan na 31.12.2026.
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
| 8. Menu i HUD | Jeden styl menu, HUD-u, okien i wyniku (`src/ui/ui.css`); auta w pasku na dole i karta wybranego auta; prędkościomierz z obrotami; szeroka skala poślizgu z polem 36–52°, najwyżej punktowanym przez jury; okno startu w dwóch kolumnach; osobne rozmiary dla 1440p, tabletu i telefonu |
| 9. Kamery i powtórki | Kamera za autem ma bezwładność: zostaje przy ruszaniu, dojeżdża przy hamowaniu, lekko odchyla się w zakręcie i poszerza kąt z prędkością (`src/visual/ChaseCam.js`). Powtórka: pięć nowych ujęć, reżyser zmieniający ujęcia co kilka sekund, głębia ostrości i rozmycie ruchu tła (`src/replay/Shots.js`, `src/visual/Lens.js`), gładsze krawędzie od HIGH |
| 10. Styl garażu, powtórek i fabuły | Garaż 3D na całym ekranie: hala po lewej, ustawienia po prawej, moc i masa z różnicą względem serii (`src/ui/garage.css`). Ten sam styl w oknie i na obrazie powtórki, w fabule, u Ziomka, na karcie przejazdu i w oknie radia VIP. Ujęcie „Kran” ma ostry tył auta |
| 11. Światła i hamulce | Kierunkowskazy z osobnymi kloszami po obu stronach, światła awaryjne i kontrolki w kabinie; tarcze żarzące się osobno z przodu i z tyłu; płomień z wydechu i błysk uderzenia oświetlają lakier, zderzaki i chromy (`src/visual/CarSignals.js`, `Finish.js`, `HotEffects.js`) |
| 12. Ślady płynu i opony | Krople i kałuże płynu za autem z uszkodzoną chłodnicą, na asfalcie i na śniegu; kapeć z okrągłą felgą, smuga i strzępy gumy; ścierany bieżnik, kord i lepka, gorąca guma tylnych kół (`src/visual/GroundMarks.js`, `src/vehicles/Wheels.js`) |

Tryb **KLASYCZNA** nadal pokazuje poprzednie otoczenie, kabinę 2D i stary dym. Nowe nadwozia są w obu trybach.

**Nie zmieniono:** fizyki, tuningu, punktacji, multiplayera, dźwięku, kariery, sterowania, zapisów, przebiegu tras ani kolizji. W `online-game.js` zmieniły się trzy wywołania rysujące obraz, a w etapie 6 jedno, które przy starcie pościgu wczytuje pełny model radiowozu. Ruch patrolu jest bez zmian.

Etap 7 dodaje do zdarzeń kolizji prędkość i kierunek auta, a do klatek powtórki gaz, poślizg kół i chwilę strzału z wydechu. Są to dane tylko do rysowania; siły, szkody i zapisy się nie zmieniły.

Etap 11 nie dodaje żadnego przycisku. Kierunkowskaz włącza się sam przy wolnym, zdecydowanym skręcie (do ok. 40 km/h) i milczy w poślizgu. Awaryjne migają po uderzeniu od 25 km/h, po hamowaniu z ponad 72 km/h do zera i przy zepsutym aucie. Ciepło tarcz liczy się z prędkości, hamulca i ręcznego tylko do rysowania; nie zmienia siły hamowania. Klatki powtórki dostały stan lamp i ciepło tarcz. Pakiet gry online jest bez zmian: światła drugiego auta wynikają z danych, które już były przesyłane.

Etap 12 tylko czyta dane, które gra już liczyła: wyciek i przebite koła z uszkodzeń oraz temperaturę i zużycie tylnych opon z opcji „Zużycie”. Przednie opony nie mają w grze zużycia, więc wyglądają jak nowe. Każdy ślad pamięta chwilę powstania, dlatego powtórka po przewinięciu pokazuje drogę z tamtego momentu. Drugie auto online nie pokazuje wycieku ani kapcia, bo pakiet gry ich nie przesyła, a pakietu nie zmieniam.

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

Menu i HUD z etapu 8:

| | Przed | Po |
| --- | --- | --- |
| Menu | ![Menu przed](docs/remaster/menu-przed.jpg) | ![Menu po](docs/remaster/menu-po.jpg) |
| HUD | ![HUD przed](docs/remaster/hud-przed.jpg) | ![HUD po](docs/remaster/hud-po.jpg) |

Powtórka z etapu 9 (ta sama chwila tego samego przejazdu):

| Przed | Po |
| --- | --- |
| ![Powtórka przed](docs/remaster/powtorka-przed.jpg) | ![Powtórka po](docs/remaster/powtorka-po.jpg) |

| Nisko za autem | Na nadwoziu | Sudety, obok auta |
| --- | --- | --- |
| ![Nisko](docs/remaster/powtorka-nisko.jpg) | ![Na nadwoziu](docs/remaster/powtorka-nadwozie.jpg) | ![Sudety](docs/remaster/powtorka-sudety.jpg) |

Garaż 3D z etapu 10:

| Przed | Po |
| --- | --- |
| ![Garaż przed](docs/remaster/garaz3d-przed.jpg) | ![Garaż po](docs/remaster/garaz3d-po.jpg) |

| Okno powtórki | Fabuła |
| --- | --- |
| ![Powtórka](docs/remaster/powtorka-okno.jpg) | ![Fabuła](docs/remaster/fabula-po.jpg) |

| Przed | Po (etap 11) |
| --- | --- |
| ![Płomień bez światła na lakierze](docs/remaster/plomien-przed.jpg) | ![Płomień oświetla zderzak](docs/remaster/plomien-po.jpg) |
| ![Hamowanie wcześniej](docs/remaster/hamulce-przed.jpg) | ![Awaryjne i rozgrzane tarcze](docs/remaster/hamulce-po.jpg) |

| Przed | Po (etap 12) |
| --- | --- |
| ![Kapeć wcześniej](docs/remaster/opona-przed.jpg) | ![Kapeć, smuga gumy i płyn](docs/remaster/opona-po.jpg) |
| ![Wyciek na śniegu wcześniej](docs/remaster/plyn-przed.jpg) | ![Ślad płynu na śniegu](docs/remaster/plyn-po.jpg) |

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

Etap 9, klatka powtórki na RTX 4070 Ti SUPER, GPU / procesor w ms:

| Scena | Bez efektu filmowego | Z efektem filmowym |
| --- | --- | --- |
| ASPAL HIGH (1920×1080) | 0,81 / 1,6 | 2,24 / 1,9 |
| ASPAL CINEMATIC (2560×1440) | 1,68 / 2,7 | 4,98 / 3,1 |
| Sudety CINEMATIC (2560×1440) | 3,47 / 2,1 | 7,02 / 2,4 |

Etap 11, E46, czas GPU w ms (najlepsza z trzech serii po 50 klatek, RTX 4070 Ti SUPER):

| Scena | Profil | Przed | Po |
| --- | --- | --- | --- |
| ASPAL, noc | LOW | 0,32 | 0,32 |
| ASPAL, noc | HIGH | 0,92 | 0,93 |
| ASPAL, noc | CINEMATIC | 1,78 | 1,76 |
| Sudety, noc | HIGH (12 serii na przemian) | 1,35–1,43 | 1,31–1,43 |

Jazda na żywo lokalnie, 1920×1080, HIGH, noc na ASPALU z hamowaniem ręcznym: 120,0 FPS w 12 s, najdłuższa klatka 8,5 ms. W czasie jazdy nie kompiluje się żaden shader.

Etap 12, E46 z wyciekiem i dwoma kapciami, czas GPU w ms (najlepsza z trzech serii po 50 klatek, RTX 4070 Ti SUPER):

| Scena | Profil | Przed | Po |
| --- | --- | --- | --- |
| ASPAL, noc | LOW | 0,40 | 0,38 |
| ASPAL, noc | HIGH | 1,07 | 0,98 |
| ASPAL, noc | CINEMATIC | 1,77 | 1,75 |
| Sudety, noc | HIGH | 1,25 | 1,31 |
| Sudety, noc | CINEMATIC | 2,65 | 2,66 |

Dochodzi jedno lub dwa wywołania rysowania. Na żywo, 1920×1080, noc na ASPALU, 6 s jazdy: 120,0 FPS z uszkodzonym autem (najdłuższa klatka 8,9 ms) i ze sprawnym (8,5 ms). W czasie jazdy nie kompiluje się żaden shader. Jeden wcześniejszy pomiar, od razu po długiej serii testów w tej samej karcie, pokazał 3 FPS; nie powtórzył się w kolejnych próbach, a przyczyny nie ustalono.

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

Etap 8: menu i jazda w oknach 1920×1080, 2560×1440, 1280×720, 1024×768, 844×390, 390×844 i 360×640, samo menu w 768×1024, z automatycznym szukaniem nachodzących na siebie elementów; pauza, kabina, pościg do końca, wynik, opcje, kariera, okno online i tryb realistyczny. Bez błędów, 120 FPS w 1920×1080.

Etap 8, nie sprawdzono: prawdziwy iPad i iPhone (układ dotykowy tylko w emulacji), pauza w prawdziwym pokoju online, zawody DUAL, CB radio, Safari i Firefox.

Etap 9: wszystkie ujęcia na ASPALU, wybrane nocą i w Sudetach, format 9:16, Auto-montaż, pościg, przewijanie (ta sama chwila daje identyczny obraz), profile LOW, HIGH i CINEMATIC, układ przycisków w 844×390 i 390×844. Ten sam przejazd w starej i nowej wersji kończy się w tym samym miejscu, z tą samą liczbą punktów; tak samo z włączonym i wyłączonym spokojnym obrazem, który wyłącza bezwładność kamery. Poprawiono też błąd z etapu 7: kamyki spod kół na trawie świeciły na biało.

Etap 9, nie sprawdzono: FPS na żywo (tylko czas klatki), nagrywanie filmu, drugie auto w kadrze powtórki, prawdziwa jazda online, iPad i iPhone, powtórka w trybie KLASYCZNA.

Etap 10: garaż w 1920×1080, 2560×1440, 1280×720, 1024×768, 768×1024, 844×390, 390×844 i 360×640, wszystkie pięć zakładek, z automatycznym szukaniem nachodzących i uciętych elementów; tuning, Porównaj, Seria, zapis i wczytanie zestawu, Zamontuj, zmiana auta; okno powtórki, start fabuły i warsztat Ziomka na komputerze i w układzie telefonu. Ten sam przejazd w starej i nowej wersji kończy się w tym samym miejscu, z tą samą liczbą punktów.

Etap 10, nie sprawdzono: FPS w garażu, dalsze rozdziały fabuły (tylko początek pierwszego), laweta i serwis w prawdziwej grze (nowe przyciski lawety obejrzano tylko w teście), garaż w pokoju online, prawdziwy iPad i iPhone, Safari i Firefox. Edytor kierownicy, puchar i list z toru mają dawny wygląd.

Etap 11: hamowanie do zera i awaryjne na E36 Compact, E46 Coupé, Golfie i Team 01, na E46 Compact T w Sudetach; skręt w lewo, w prawo i bączki na Touringu; płomienie w dzień i w nocy; uderzenie w barierę; kabina, pościg, powtórka z przewijaniem, garaż, tryb KLASYCZNA (bez nowych świateł). Ten sam przejazd kończy się w tym samym miejscu, z tą samą liczbą punktów.

Etap 11, nie sprawdzono: światła drugiego gracza w prawdziwej jeździe online, radiowóz z rozgrzanymi tarczami w kadrze, awaryjne podczas serwisu i lawety, Kameleon i Team 02 z nowymi światłami, prawdziwy iPad i iPhone, Safari i Firefox.

Etap 12: wyciek i kapcie na E46 Coupé i Golfie, w dzień i w nocy, na ASPALU i w Sudetach, E46 Compact T w deszczu; bączki z włączonym zużyciem aż do wystrzału opony przy 200°C; pościg (wyciek i kapcie radiowozu podstawione w teście); powtórka z przewijaniem; tryb KLASYCZNA (bez nowych śladów). Ten sam przejazd kończy się w tym samym miejscu, z tą samą liczbą punktów.

Etap 12, nie sprawdzono: zużycie powyżej 15% w zwykłej jeździe (mocniejsze stopnie obejrzano na podstawionych danych), wyciek radiowozu po prawdziwym zderzeniu, powrót na tor po serwisie, jazda online, kariera, prawdziwy iPad i iPhone, Safari i Firefox.

Etap 13, ekran ładowania (`src/ui/Loading.js`, grafiki w `loading/`): pojawia się po wyborze profilu i trwa do okna wyboru wersji. Pasek liczy wczytane pliki i gotowe szejdery. Sprawdzono w Chromium z renderowaniem programowym: 1280×720 i 390×844 od startu do pościgu, wygląd także w 844×390, błąd wczytywania gry i start bez WebGL.

Etap 13, nie sprawdzono: prawdziwy telefon i karta graficzna, logowanie na konto, Safari i Firefox. Poza ekranem ładowania zostają szejdery Kameleona i Team 01 oraz moduły Sudetów i kabiny 3D.

Etap 14, dźwięk silników i wydechy (`src/audio/`, `src/vehicles/Exhausts.js`): brzmienie liczone z kolejności zapłonu osobno dla każdego auta (R6, R4, swap V8, turbo), pięć wydechów w zakładce Tuning, próba silnika w garażu. Wydech zmienia dźwięk i wygląd, nie moc ani klasę rankingu. Sprawdzono: testy w `tests/engine-sound.mjs`, garaż i jazdę w Chromium.

Etap 14, nie sprawdzono: brzmienie na słuch, prawdziwy telefon, Safari, jazda online. Pokój online nie przesyła rodzaju wydechu, więc partner zawsze brzmi jak z wydechem sportowym.

Etap 15, wybór grafiki przy starcie (`src/ui/GraphicsPick.js`, `src/visual/Hardware.js`): AUTO zgaduje profil z nazwy karty, a podczas ładowania mierzy prawdziwe klatki i zapamiętuje wynik dla tego sprzętu i ekranu. Telefony kończą na HIGH, CINEMATIC jest tylko do ręcznego wyboru. Automatyczna rozdzielczość jest domyślnie włączona. Sprawdzono w Chromium: 1280×720, 390×844, 844×390, zapamiętany wybór, stare zapisy i opcje; testy w `tests/graphics-auto.mjs`.

Etap 15, nie sprawdzono: pomiar na prawdziwej karcie graficznej i telefonie (test działał tylko z renderowaniem programowym, więc zawsze wybierał LOW), Safari i Firefox, logowanie na konto.

Etap 16, skalowanie obrazu (`src/visual/Upscaler.js`): scena 3D w mniejszej rozdzielczości, wygładzenie schodków, powiększenie wzdłuż krawędzi (EASU) i wyostrzenie (RCAS). HUD zostaje w pełnej rozdzielczości. W opcjach rozdzielczość 3D 50–100%, przełącznik i siła wyostrzania. Gdy przy najniższej rozdzielczości dalej jest poniżej 48 FPS, wraca zwykłe rozciąganie. Sprawdzono w Chromium z renderowaniem programowym: ASPAL, Sudety z kabiną, powtórka i powrót z niej, 390×844; testy w `tests/upscaler.mjs`.

Etap 16, nie sprawdzono: zysk FPS i koszt filtrów na prawdziwej karcie i telefonie, Safari i Firefox.

Etap 17, poprawka AUTO: na iPadzie Pro M1 pomiar wybierał LOW. Pierwsze klatki po zmianie ustawień są wolne (bufory, szejdery), a stary pomiar brał je pod uwagę i nie liczył pracy procesora i karty równolegle. Teraz jest rozgrzewka i pomiar serii klatek, a po przejeździe AUTO samo się poprawia: 20 s w pełnej płynności podnosi poziom, 6 s poniżej 48 FPS przy najniższej rozdzielczości obniża go na stałe. Stare wyniki są mierzone od nowa. Testy w `tests/graphics-auto.mjs`.

Etap 18, poprawki po audycie Codexa: Sudety przy 100% i ostrości 0% rysują się prosto na ekran, bez drugiego wygładzania. Wynik AUTO ucięty przez limit czasu jest tylko punktem startu następnego pomiaru. Wyostrzanie omija różnice wielkości ziarna obrazu, które w nocnych Sudetach zmieniało się w widoczną siatkę. Automatyczna rozdzielczość jest w `src/visual/Pace.js`: gdy zmniejszanie obrazu nic nie daje, wraca pełna ostrość, a stałe 30 FPS (tryb oszczędzania energii iPhone’a i iPada) nie obniża poziomu AUTO. Testy w `tests/pace.mjs`, `tests/upscaler.mjs` i `tests/graphics-auto.mjs`.

Etap 17, nie sprawdzono: wynik na iPadzie po poprawce.

Etap 18, wydajność dymu na ASPALU: na iPadzie Pro M1 (HIGH) średnio 54 FPS, przy bączkach w gęstym dymie chwilowo 28. Dym liczony jest teraz w połowie rozdzielczości i nakładany na gotowy obraz, a jego wzór pochodzi z tekstury. Kamyki na poboczu zostają w pełnej rozdzielczości. Automatyczna rozdzielczość reaguje szybciej poniżej 38 FPS. W scenie testowej (380 kłębów, renderowanie programowe) koszt dymu spadł z 2738 do 690 ms. Shadery dymu są gotowe podczas ładowania.

Etap 18, nie sprawdzono: FPS na iPadzie po zmianie, dym w powtórce, w deszczu i w nocy.

Etap 19, AUTO bez zjazdu na LOW: po jeździe poziom spada najwyżej o jeden względem pomiaru, dopiero po 10 s wolnej jazdy, a płynna jazda go przywraca. Stare wyniki są mierzone od nowa. Nie sprawdzono na iPadzie.

Etap 20, awarie z wyborem (`src/physics/Breakdown.js`, `src/audio/BreakdownSound.js`, `src/ui/Trouble.js`): pytanie o naprawę przed jazdą uszkodzonym autem, a po przebiciu opony lub zagotowaniu wody wybór między garażem Ziomka a dalszą jazdą. Silnik zaciera się minutę i staje. Przebite koło ściąga auto na swoją stronę, felga iskrzy i się ściera, a po starciu dwóch felg auto mieli w miejscu. Działa w EASY, CLASSIC i PRO, testy w `tests/breakdown.mjs`. Przyciskiem „Wezwij Ziomka” można naprawić auto w każdej chwili awarii.

Etap 20, nie sprawdzono: brzmienie na słuch, iPad, jazda online i kariera.

Etap 21, opona zlatująca z felgi: po przebiciu flak człapie około 6 s jazdy, potem opona spada z szarpnięciem, odtacza się osobno, a kierowca mówi „Panie, opona zleciała z felgi!” (głos urządzenia i napis). Zostaje goła felga, która iskrzy, rysuje asfalt i przez minutę traci średnicę, a nadwozie siada w tym rogu. Testy w `tests/breakdown.mjs`.

Etap 21, nie sprawdzono: głos i dźwięki na słuch, iPad.

Etap 22, warunki w Sudetach (`src/physics/Conditions.js`): każda trasa ma własną listę pogody z nazwami i opisem drogi. Sudety dostały suchy asfalt w dzień i w nocy; uniform `uBare` zdejmuje śnieg z drogi, drzew, skał, znaków, dachów i aut, klasyczna grafika ma swój odpowiednik (`bare` w `winter.js`). Przyczepność na śniegu w dzień 0,57 → 0,85. Łańcuchy na tylne koła (`src/vehicles/Chains.js`, `c.chains`): wybór w menu albo pytanie, gdy auto przez około sekundę mieli kołami.

Etap 22, nie sprawdzono: iPad, płynność na prawdziwej karcie, powtórka w nowych warunkach.

Etap 23, zegary i awarie: `src/ui/Gauges.js` z `gauges.css` rysuje obrotomierz ze skalą modelu (E36 i E46 do 7, Golf IV do 8, V8 z wcześniejszym czerwonym polem), ciśnienie turbo, temperatury, kontrolkę ręcznego i kontrolki awarii. Awaria nie zatrzymuje jazdy, naprawa jest po dotknięciu kontrolki. Zakresy temperatur zależą od trasy i pogody (`climate` w `Conditions.js`): w słońcu około 2 razy dłużej niż dawniej, zimą jeszcze dłużej. Goła felga nie dymi.

Etap 23, nie sprawdzono: iPad, pad i wibracje, kariera i gra online z kontrolkami awarii.

## 6. Następne zadania, w kolejności

1. Test na iPadzie i iPhonie, potem automatyczny dobór jakości według pomiarów.
2. Regresja z listy „Nie sprawdzono".
3. Asymetryczny snop świateł na ASPALU.
4. Postacie 3D i animacje w garażu.
5. Płynne przejścia pory dnia i pogody.
6. Siatki, kontenery i większe trybuny na ASPALU. Auto może wjechać wszędzie, więc nowe obiekty stałe wymagają zgody na zmianę kolizji.

Etap 21, podpowiedź o karcie graficznej (`src/ui/GpuHelp.js`): na Windows ekran wyboru grafiki i OPCJE pokazują, jak przełączyć przeglądarkę na mocniejszą kartę, z krokami dla Edge, Chrome, Firefox i Opery. Gdy gra działa na grafice wbudowanej lub bez karty, instrukcja rozwija się sama do czasu pierwszego pomiaru. Odczyt nazwy karty prosi teraz o tę samą kartę co gra. Testy w `tests/gpu-help.mjs`.

Etap 21, nie sprawdzono: wygląd na prawdziwym Windows, nazwy ustawień w Chrome, Firefox i Operze.
