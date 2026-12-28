# #DRYFTEM · Fazy 2 i 3

[Zmiany w grze](https://github.com/KiPoL-JaWoR/dryftem/compare/b7a7202...f742d84) · [Audyt wyjściowy](README.md) · [Próbki po zmianach](after.jsonl)

## Co sprawdzić w grze

W Opcjach wybierz profil. Zmiana działa od razu. Ręczne przełączniki dopisują „własne” do opisu. Ponowne wybranie profilu resetuje efekty, zachowując widok z kabiny. Gra odczytuje poprzednie ustawienia i zapisuje nowe w `dryftem_gfx_v1`. Pierwszy start na ekranie dotykowym z niedokładnym wskaźnikiem używa LOW, na komputerze HIGH.

| Profil | Skala 3D | Cień px | Próbki AO | Odbicia | Poświata | Próbki rozmycia | Anizotropia |
|---|---:|---:|---:|---|---:|---:|---:|
| LOW | 70% | wył. | 0 | wył. | 0 | 0 | 1× |
| MEDIUM | 90% | 512 | 4 | otoczenie | 0,45 | 0 | 2× |
| HIGH | 100% | 1024 | 7 | otoczenie | 0,60 | 3 | 4× |
| ULTRA | 100% | 2048 | 10 | otoczenie i płaskie 75% | 0,80 | 5 | 8× |
| EXTREME | 100% | 4096 | 10 | otoczenie i płaskie 100% | 0,90 | 6 | 16× |

Cienie i anizotropię ogranicza sprzęt. Skala 3D odnosi się do bufora po ograniczeniu gęstości pikseli i szerokości. Interfejs pozostaje w osobnej warstwie. Profile sterują też liczbą cząstek i światłem wolumetrycznym.

## Wyniki

| Scena | Profil | Bufor 3D px | FPS przed | FPS po | Mediana ms | P95 ms | Wywołania | Trójkąty |
|---|---|---|---:|---:|---:|---:|---:|---:|
| [Plac ASPAL](after-desktop.jpg) | HIGH | 1280 × 720 | 3.27 | 2.43 | 414.3 | 504.6 | 73 | 46322 |
| [Telefon · ASPAL](after-phone.jpg) | LOW | 410 × 886 | 5.79 | 14.70 | 65.7 | 92.1 | 38 | 23170 |
| [Sudety](after-mountain.jpg) | HIGH | 1280 × 720 | 1.89 | 1.85 | 510.5 | 717.1 | 88 | 91158 |
| [Plac ASPAL](after-low.jpg) | LOW | 896 × 504 | 5.70 | 9.49 | 98.7 | 160.1 | 38 | 23182 |
| [Plac ASPAL](after-ultra.jpg) | ULTRA | 1280 × 720 | 2.11 | 1.80 | 551.2 | 713.5 | 109 | 69518 |

Wyniki dotyczą Chromium z programowym SwiftShader. Powtórzono procedurę z fazy 1 z pięcioma klatkami rozgrzewki i 24 próbkami na scenę. Wywołania i trójkąty to mediany. Wersja telefonu emuluje rozmiar, dotyk i gęstość pikseli. Zrzuty przedstawiają jazdę z takim samym wejściem, ale różnym czasem symulacji. Pomiary pokazują cały koszt profili. Nie izolują kosztu samego cieniowania, geometrii czy odbić.

LOW korzysta z mniejszego bufora. HIGH na placu zmniejszył liczbę wywołań rysowania z 281 do 73, jednak czas klatki wzrósł. Przed publikacją warto na docelowej karcie i tablecie osobno zmierzyć wpływ formatu bufora HDR, filtrowania tekstur, cieni oraz odbić. W tej wersji nie dodano ogranicznika FPS, przełącznika synchronizacji ani SSR.

## Przegląd kodu

- [Profile](../src/visual/VisualSettings.js) i [integracja](../game.js) zachowują kolejność dawnych przełączników. Poświata i dym mają własne pola.
- [Oświetlenie](../src/visual/LightingPipeline.js) reguluje ekspozycję, widoczność i barwy terenu. Domyślne światło ASPAL to dzień, a Sudetów zimowy dzień. Wybór światła nie zmienia współczynnika przyczepności.
- [Otoczenie](../src/visual/EnvironmentMaps.js) tworzy PMREM z proceduralnego HDR. Projekt nie miał pliku HDR do wczytania. [Przetwarzanie obrazu](../src/visual/PostFXPipeline.js) przygotowuje głębię cieni i odbicie przed terenem, który odczytuje je w tej samej klatce. AO, poświata, rozmycie, korekcja, ACES i sRGB są w jednym przebiegu pełnoekranowym. [Teren i cząstki](../winter.js) nadal korzystają z autorskiego shadera.
- [Katalog](../src/vehicles/VehicleLibrary.js) zachowuje kolejność zapisanych aut i odczytuje moce z [drift.js](../drift.js). [Fabryka](../src/vehicles/VehicleFactory.js) scala nieruchome części o wspólnym materiale. Osobne osie skrętu i obrotu pozwalają utrzymać zaciski na zwrotnicach. [Materiały](../src/vehicles/CarMaterials.js) wykorzystują lakier z warstwą bezbarwną i przyciemniane szyby bez dodatkowego przebiegu refrakcji. Warsztat, radiowóz i tryb awaryjny zachowują prostszą geometrię.

## Powtarzanie testów

W katalogu głównym z zainstalowanymi Playwright i Chromium uruchom `node audit/phase23.cjs` oraz oddzielnie `node audit/baseline.cjs > wyniki.jsonl`. Zmienna CHROME pozwala wskazać lokalną przeglądarkę. Testy serwują pliki lokalnie i zapisują zrzuty w katalogu roboczym. Test funkcjonalny zatrzymuje automatyczną pętlę i wywołuje ją ręcznie. Pomiar wydajności korzysta z normalnej pętli.

## Zrzuty do przeglądu

Wszystkie sześć konfiguracji przeszło próbę rysowania w WebGL i w trybie awaryjnym. Test sprawdził cztery piasty każdego modelu WebGL, skręt i obrót pierwszej, przełączenie profili i efektów, ponowne wczytanie ustawień, szerokość przycisków przy 390 px oraz ruszenie z placu w obu rendererach. Wywołano aktualizację patrolu i lusterko. Pełny pościg i testy na fizycznych urządzeniach pozostają do sprawdzenia. Przy wymuszonym braku WebGL test pomija wyłącznie oczekiwane komunikaty o niedostępnym kontekście.

| E36 Compact · LOW | E46 Coupé · MEDIUM |
|---|---|
| ![Ziomek E36](vehicle-0.jpg) | ![Ziomek E46](vehicle-1.jpg) |
| E46 Coupé · HIGH | E36 Touring · ULTRA |
| ![Maciek](vehicle-2.jpg) | ![Zuzmat](vehicle-3.jpg) |
| E46 Compact Turbo · EXTREME | UFO Japczana · HIGH |
| ![Szerszeń Mańka](vehicle-4.jpg) | ![Japczan](vehicle-5.jpg) |

Powyższe zdjęcia wykonano z dodatkowej kamery testowej przy różnej pogodzie. Identyczny kadr z kamery rozgrywki przy 864 × 486 px można porównać na [LOW](phase23-LOW.jpg), [HIGH](phase23-HIGH.jpg) i [ULTRA](phase23-ULTRA.jpg).
