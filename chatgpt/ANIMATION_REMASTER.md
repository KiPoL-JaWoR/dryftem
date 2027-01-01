# Remaster scen 2D #DRYFTEM

Praca tylko w `claude/`. Dialogi, nagrania, kolejność scen, zasady i cenzura bez zmian.

## 1. Stan prac

| Nr | Zadanie | Stan |
|---|---|---|
| 1 | System animacji postaci | gotowe |
| 2 | Ziomek | gotowe |
| 3 | Mimika i ruch ust | gotowe, ruch ust według głośności i barwy głosu |
| 4 | Scena „U Ziomka” 18+ | rozmowy i przeloty gotowe; reportaż ze Stanowskim gotowy, czeka na połączenie (gałąź `claude/reportaz-2d`) |
| 5 | Pozostałe postacie | Skrzatu, Maciek, Maniek, Japczan i Wójt gotowi; także policjant, Krzysztof Stanowski i kelner |
| 6 | Ratujemy tor ASPAL | gotowe, połączone (PR 15) |
| 7 | Rozwałka | gotowe, połączone (PR 16) |
| 8 | Serwis, laweta, podium pojedynku | gotowe (`Roadside.js`) |
| 9 | Optymalizacja i testy na urządzeniach | częściowo |

## 2. Pliki

- `src/cartoon/Motion.js` – sprężyny, kinematyka odwrotna, 13 min, analiza głosu.
- `src/cartoon/Cast.js` – wygląd, budowa i temperament postaci.
- `src/cartoon/Figure.js` – szkielet, ruchy i rysowanie postaci.
- `src/cartoon/Car.js` – auta komiksowe z boku: coupé, compact, touring, sedan i radiowóz.
- `src/cartoon/Yard.js` – plac, wnętrze warsztatu, światło, kamera i reakcje ekipy.
- `src/cartoon/Sets.js` – osiem miejsc fabuły, części skrzyni, rzeczy z garażu.
- `src/cartoon/Saga.js` – reżyser „Ratujemy tor ASPAL”: ujęcia, przejścia, reakcje, obraz minigier.
- `src/cartoon/Ring.js` – finał z bączkami widziany z góry.
- `fabula/story.js` i `fabula/drive.js` – nadal prowadzą zasady, teksty, dźwięk i zapis; obraz oddają powyższym plikom.
- `src/cartoon/Wreck.js` – auto do Rozwałki: kolejne uszkodzenia i odpadające części.
- `src/cartoon/Fight.js` – reżyser Rozwałki: walka, narzędzia, efekty, ekipa, policja.
- `smash.js` – nadal prowadzi zasady, czas, nagrody, teksty i dźwięk Rozwałki; obraz oddaje do `Fight.js`.
- `src/cartoon/Report.js` – reżyser reportażu „Drukarka bokiem” i ruch ust z nagrania.
- `workshop.js` – nadal prowadzi dialogi i dźwięk, obraz oddaje do `Yard.js` i `Report.js`.

Nowa scena używa postaci tak: `new Puppet('Z').draw(g, { t, dir, talk, voice, gaze, walk })`. Stopy stoją w punkcie 0,0, a postać ma około 205 jednostek wysokości.

## 3. Co potrafią postacie

- 13 min: spokój, radość, śmiech, złość, zaskoczenie, zażenowanie, strach, niedowierzanie, podejrzliwość, zmęczenie, złośliwy uśmiech, panika, zakłopotanie.
- Mrugają, oddychają i patrzą na mówiącego. Usta poruszają się według nagrania, które jest tylko podsłuchiwane.
- Gestykulują, piją, wznoszą toast, śmieją się, drapią po głowie, wzruszają ramionami i chodzą.
- Japczan zachował przygiętą lewą rękę i lekkie kołysanie.
- Jeszcze nie ma: biegu, siadania, krzyżowania rąk, podnoszenia przedmiotów i otwierania butelki.

## 4. Pomiary

Komputer: RTX 4070 Ti SUPER, 5800X3D, 120 Hz.

- Płótno 2160×1215: 59,2–60 obrazów na sekundę (cztery próby po 5 s, limit to 60). Wcześniej scena miała limit około 30.
- Okno 375×812, płótno 1440×810: 60 obrazów na sekundę. To emulacja na tym samym komputerze, nie telefon.
- Gdy urządzenie nie nadąża, scena zmniejsza płótno, a potem schodzi do około 30 obrazów. Tego mechanizmu nie sprawdzono na słabszym sprzęcie.
- Picie liczone przy 30, 60 i 120 klatkach daje niemal ten sam ruch.
- Ruch ust na nagraniach Ziomka, Skrzata, Maćka i Japczana: zgodność z głośnością 0,81–0,89, a w ciszy usta są prawie zamknięte (otwarcie do 0,05).
- Po wyjściu ze sceny tła i postacie są zwalniane.

## 5. Testy

Sprawdzono: wizytę Wójta, przeloty Japczana, zbliżenia włączone i wyłączone, przycisk „Następna” 14 razy, telefon, reportaż, wejście do Rozwałki i powrót, wyjście i ponowne wejście, ukrycie garażu w wersji z cenzurą, okna 1920×1080, 844×390 i 375×812. Błędów w konsoli nie było.

Nie sprawdzono: prawdziwego iPada i telefonu, Safari i Firefoksa, wszystkich rozmów od początku do końca, synchronizacji ust na słuch.

## 6. Następne zadania

1. Test na iPadzie i telefonie.

`wreck.js` to uszkodzenia auta 3D, a `tandem.js` odtwarza nagrany film, więc nie mają rysunków 2D do wymiany.

## 7. Grafiki do wygenerowania przez ChatGPT

Nie są konieczne, bo wszystko jest rysowane kodem. Mogą wzbogacić tła. Wspólny styl: półrealistyczny komiks, ciemny fioletowy kontur `#161120`, wieczorne światło, ciepłe lampy i zimny cień, bez ludzi, bez znaków wodnych i bez logo prawdziwych marek. Format WebP, zapis do `claude/assets/2d/`.

| Plik | Rozmiar | Warstwy | Opis |
|---|---|---|---|
| `warsztat-*.webp` | 2880×1240 | tył bez przezroczystości; środek i przód z przezroczystością | Wnętrze polskiego warsztatu: cegła, zielona lamperia, podnośnik, silnik na wciągarce, regały |
| `plac-*.webp` | 2880×1620 | niebo; miasto; budynek; przód | Plac przed blaszanym garażem o zmierzchu, mokry beton, miejsce na szyld |
| `aspal-*.webp` | 2880×1620 | niebo; las; tor; przód | Betonowy tor w lesie, brama, opony, trybuna |
| `urzad-*.webp` | 2880×1240 | ściana; biurko | Gabinet wójta, plan ronda na ścianie, paprotka, segregatory |
| `bank-*.webp` | 2880×1240 | ściana; lada | Mały oddział banku, bez nazwy prawdziwego banku |
| `restauracja-*.webp` | 2880×1240 | sala; stół | Sala weselna w stylu lat 90., do sceny z kelnerem |

## 8. Ratujemy tor ASPAL

Zdjęcia: `docs/animacje/aspal-porownanie.jpg` (po lewej przed, po prawej po), `aspal-minigry.jpg`, `aspal-final.jpg`.

- Miejsca: plac, wnętrze warsztatu, budowa z oknami, warsztat Zuzmat, hamulce Mańka, bank, urząd w dzień i z zasłoniętymi roletami, tor o zachodzie słońca, brama o 03:47.
- Sceny: wejścia postaci, plansza rozdziału, plan ogólny, plan na dwie osoby, zbliżenia, ujęcia zza ramienia, reakcje słuchających. Usta poruszają się według nagrań.
- Nowy bohater: policjant. Nowe rekwizyty: telefon, klucz, kluczyki, notes. Nowe ruchy: wskazywanie, uderzenie w stół, okrzyk radości, uciszanie.
- Minigry: otwierane skrytki, przechylające się okno z poziomicą i pianką, składana skrzynia, tarcza z klockiem i zegarem, ekran zdolności kredytowej, argumenty dla policjanta, wskaźnik nerwów Wójta. Każda ma wejście, reakcję na sukces i pomyłkę oraz obraz wygranej i przegranej.
- Finał: auto z góry, dym i ślady gumy, odbijane pachołki, tłukące się okno, kibice, podgląd Wójta za kierownicą. Potem pieczęć, wspólny okrzyk, napisy i rozmowa telefoniczna.
- Bez zmian: teksty, nagrania, kolejność, czasy, punkty, nagrody i klucz zapisu `dryftem_aspal_story_1`. W `drive.js` usunięto tylko rysowanie i listę punktów śladu.
- `fabula/art.js` (stare rysunki) usunięto z `claude/`, bo nic już z niego nie korzysta. Oryginał zostaje w głównym katalogu `fabula/`.

Pomiary (ten sam komputer, płótno 2160×1215, ekran 120 Hz): sceny 75–117 klatek na sekundę, minigry 114–120, menu 67, finał 118. W emulacji 375×812 minigra z hamulcami: 120.

Sprawdzono: wszystkie 9 rozdziałów od nowego zapisu do końca (automatycznie, wstępne rozmowy pomijane po chwili), kwoty i zapis po każdym rozdziale, porażkę w banku, w skrzyni i w urzędzie, zakończenie i epilog bez pomijania dialogów, nagrody, Rondo Wójta Gminowozem, wyjście i powrót, układ 1920×1080, 1024×768, 844×390 i 375×812, „U Ziomka” po zmianach. Błędów w konsoli nie było.

Nie sprawdzono: prawdziwego iPada i telefonu, Safari i Firefoksa, dotyku na pedałach finału, wszystkich rozmów wstępnych do końca, synchronizacji ust na słuch, porażek w oknach, hamulcach, u policjanta i w finale.

## 9. Rozwałka

Zdjęcia: `docs/animacje/rozwalka-porownanie.jpg` (po lewej przed, po prawej po; inne auta i zawodnicy, ten sam etap), `rozwalka-sceny.jpg`.

- Auta: 13 kolejnych uszkodzeń zależnych od wytrzymałości (lusterko, zderzak, reflektor, szyby, kołpak, maska, tył, wydech, opona, drzwi). Części odpadają, odbijają się i zostają na podłodze.
- Narzędzia: klucz, patelnia, przepychacz, młot i bagietka mają własny zamach, dźwignię i odłamki.
- Uderzenia: zatrzymanie obrazu na chwilę, drżenie kamery, iskry, dymki z napisem, licznik serii. Ostatni cios w zwolnionym tempie, potem poduszka powietrzna i napis FATALITY.
- Ekipa pod ścianą ogląda i kibicuje.
- Policja: patrol z notesem, rozmowa, przeprosiny w kajdankach, radiowóz na placu, konwój przez miasto, napis KONIEC ROZWAŁKI.
- Bez zmian: 30 sekund, 500 punktów wytrzymałości, siła ciosu, +100 RP, ładunek, teksty, nagrania, dźwięki i klucze zapisu `beta_rozwałka_v1_*`.

Naprawiony błąd płynności, także w scenie „U Ziomka” (`workshop.js`): po jednej zadyszce ogranicznik uznawał własne hamowanie za wolny sprzęt i zostawał przy 30 klatkach. Teraz mierzy prawdziwe tempo ekranu.

Pomiary w grze (ten sam komputer, okno 1920×1080, ekran 120 Hz, limit scen to 60): walka 59,8, sceny z policją 60 klatek na sekundę. Rysowanie klatki zajmuje średnio 0,4–1,7 ms. Przy sztucznym opóźnieniu 45 ms na klatkę ogranicznik się włącza, a po jego usunięciu gra wraca do 60.

Sprawdzono: wygraną i zatrzymanie w czasie rzeczywistym, nagrodę i ładunek w wyborze kierowcy, 0 RP po zatrzymaniu, zbyt szybkie kliknięcia, spację, powrót do scenek, układ 1920×1080, 1024×768, 844×390 i 375×812, wszystkie 55 par auto–narzędzie z kolejnymi zawodnikami, ukrycie karty w trakcie walki (czas staje), scenę „U Ziomka” i pierwszy rozdział „Ratujemy tor ASPAL”. Błędów nie było.

Nie sprawdzono: prawdziwego iPada i telefonu, Safari i Firefoksa, synchronizacji ust na słuch.

## 10. Reportaż „Drukarka bokiem” i kelner

Zdjęcia: `docs/animacje/reportaz-porownanie.jpg` (po lewej przed, po prawej po), `reportaz-sceny.jpg`.

- Krzysztof Stanowski: rysowana karykatura z czarną marynarką, białą koszulą, zaczesanymi włosami, brodą i mikrofonem. Zostały napisy „SATYRA 18+” i informacja, że wizyta i wypowiedzi są zmyślone.
- 20 ujęć zamiast dwóch stałych planów: wejście na plac, rozmowy zza ramienia, wizjer kamery, wspomnienie z oknami, brama z kłódką, zbliżenie „?!”, biuro Zuzmatu, faktura, drift drukarki, tablica wyników, wydruk zdjęcia, zakończenie.
- Kelner: w grze nie było dotąd żadnej sceny ani kwestii kelnera, tylko „Widelec Kelnera” wśród znalezisk w „Ratujemy tor ASPAL”. Powstała więc sama postać. Pojawia się bez słów, gdy mowa o spotkaniu przy jednym stole, i niesie tacę z widelcem.
- Ruch ust jest liczony z kopii nagrania, więc odtwarzanie dźwięku się nie zmieniło. Gdy nie da się go policzyć, usta poruszają się umownie.
- Bez zmian: 13 kwestii, ich czas i kolejność, nagranie, pauza, przewijanie, list na komputerze Maćka, tryb z samymi napisami przy braku dźwięku.

Pomiary (ten sam komputer, okno 1920×1080, płótno 2160×1215, ekran 120 Hz, limit 60): pierwsze 36 s dało 59 klatek na sekundę, najdłuższa przerwa 28 ms. W drugiej połowie najdłuższa przerwa to 43 ms, a średnio wyszło około 59 klatek (56,1 razem z dwiema sekundami po zakończeniu).

Sprawdzono: całe 70 s odtwarzania, wszystkie ujęcia, przewijanie, pauzę, „Od nowa”, list, pięć zamknięć i otwarć, brak pliku dźwiękowego, układ 1920×1080, 1024×768, 844×390 i 375×812, wizytę Wójta, wejście do Rozwałki, ekran startowy „Ratujemy tor ASPAL”, mechanika używanego przez serwis i lawetę. Błędów w grze nie było.

Nie sprawdzono: prawdziwego iPada i telefonu, Safari i Firefoksa, synchronizacji ust na słuch, pełnego przejazdu serwisu i lawety.

## 11. Awaria, serwis, laweta i podium

Wszystkie cztery sceny rysuje `src/cartoon/Roadside.js`. `service.js`, `tow.js` i `dual.js` nadal prowadzą zasady, czas, teksty, dźwięk i przyciski.

- Awaria: auto gracza z właściwą oponą albo wystrzeloną maską, kierowca wysiada, ogląda szkodę i dzwoni. W Sudetach tłem jest górska droga, na ASPALU tor.
- Serwis: wjazd podnośnika, klucz udarowy, stare koło odjeżdża, nowe trafia na piastę. Przy silniku dolewanie wody i zakładanie maski. Ekipa kibicuje.
- Laweta: rozbite auto, rozmowa z Ziomkiem, wciąganie na pochyloną platformę, obaj wsiadają do szoferki.
- Podium: obaj kierowcy, złota felga, konfetti, policjant i kelner. Zastąpiło obracane koło z CSS.
- Gdy kierowcą jest Ziomek, w scenach awarii, serwisu i lawety jego auto odbiera Skrzatu.
- Obraz dopasowuje się do ekranu, od telefonu w pionie do 16:9. Usta poruszają się według nagrania, a bez dźwięku umownie.
- Bez zmian: teksty, nagrania, czasy i kolejność.
- Z `workshop.js` usunięto stare rysunki, których nic już nie używa.

Sprawdzono w Chromium bez karty graficznej: przegrzanie i opona od kontrolki do powrotu na tor, laweta do powrotu do menu, podium z danymi próbnymi, układ 900×520, 390×760 i 760×360, wejście „U Ziomka”.

Nie sprawdzono: prawdziwego iPada i telefonu, synchronizacji ust na słuch, podium w prawdziwym pojedynku online, serwisu w karierze.
