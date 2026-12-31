# Remaster scen 2D #DRYFTEM

Praca tylko w `claude/`. Dialogi, nagrania, kolejność scen, zasady i cenzura bez zmian.

## 1. Stan prac

| Nr | Zadanie | Stan |
|---|---|---|
| 1 | System animacji postaci | gotowe |
| 2 | Ziomek | gotowe |
| 3 | Mimika i ruch ust | gotowe, ruch ust według głośności i barwy głosu |
| 4 | Scena „U Ziomka” 18+ | rozmowy i przeloty gotowe; reportaż ze Stanowskim nadal w starej grafice |
| 5 | Pozostałe postacie | Skrzatu, Maciek, Maniek, Japczan i Wójt gotowi; policjant i kelner do zrobienia |
| 6 | Ratujemy tor ASPAL | do zrobienia |
| 7 | Rozwałka | do zrobienia, auto z osobnych części jest już w `Car.js` |
| 8 | Serwis, laweta, ceremonia, menu | do zrobienia |
| 9 | Optymalizacja i testy na urządzeniach | częściowo |

## 2. Pliki

- `src/cartoon/Motion.js` – sprężyny, kinematyka odwrotna, 13 min, analiza głosu.
- `src/cartoon/Cast.js` – wygląd, budowa i temperament postaci.
- `src/cartoon/Figure.js` – szkielet, ruchy i rysowanie postaci.
- `src/cartoon/Car.js` – auta komiksowe z boku: coupé, compact, touring, sedan i radiowóz.
- `src/cartoon/Yard.js` – plac, wnętrze warsztatu, światło, kamera i reakcje ekipy.
- `workshop.js` – nadal prowadzi dialogi i dźwięk, obraz oddaje do `Yard.js`.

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

1. Policjant, kelner i reportaż w nowym stylu.
2. Ratujemy tor ASPAL: `fabula/art.js`, `fabula/story.js`, `fabula/drive.js`, `fabula/cues.js`.
3. Rozwałka: `smash.js`, uszkodzenia części auta, animacja każdego narzędzia, przyjazd policji.
4. Serwis (`service.js`), laweta (`tow.js`), wrak (`wreck.js`), ceremonia (`tandem.js`).
5. Test na iPadzie i telefonie.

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
