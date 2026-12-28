# #DRYFTEM · Audyt wydajności i grafiki

Najpierw warto zmierzyć odbicia i cienie osobno. Na ASPAL przejście z HIGH na ULTRA zwiększyło czas klatki mimo zbliżonej liczby wywołań i trójkątów. W Sudetach największą różnicą względem placu jest liczba przetwarzanych trójkątów. To wyniki wirtualnego stanowiska ze SwiftShader. Na urządzeniach gracza wyniki pozostają nieznane.

| Scena i zrzut | Profil | Bufor px | FPS | Mediana ms | P95 ms | Wywołania | Trójkąty |
|---|---|---|---:|---:|---:|---:|---:|
| [ASPAL · plac](desktop.jpg) | HIGH | 1280 × 720 | 3,27 | 291,1 | 402,8 | 281 | 47288 |
| [ASPAL · telefon emulowany](phone.jpg) | LOW | 585 × 1266 | 5,79 | 159,2 | 214,4 | 95 | 15760 |
| [Sudety](mountain.jpg) | HIGH | 1280 × 720 | 1,89 | 531,1 | 604,4 | 302 | 110380 |
| [ASPAL · plac](low.jpg) | LOW | 1180 × 664 | 5,70 | 167,6 | 204,8 | 95 | 15764 |
| [ASPAL · plac](ultra.jpg) | ULTRA | 1280 × 720 | 2,11 | 480,4 | 594,8 | 281 | 47288 |

W pięciu próbach test nie zarejestrował wyjątków strony, komunikatów konsoli na poziomie błędu ani odpowiedzi HTTP z kodem 400 lub wyższym. Pliki wczytywano lokalnie.

## Jak czytać pomiary

Lokalna kopia gry z commitu `1984619d7a6608284d6bad73bbc5dda98ddf2c33`. Porównałem identyfikatory Git dla index.html, game.js, three.js i ośmiu modułów gry z repozytorium. Test wykorzystuje Node 24.24, Playwright 1.62.1 i bezgłowy Chromium 158.0.8127.0 w Linuksie. WebGL działa w ANGLE na programowym SwiftShader. To pomiar obciążenia środowiska testowego. Nie pozwala przewidzieć liczby FPS na RTX 4070 Ti SUPER, iPadzie M1 ani telefonie. Nie uruchamiano trybu awaryjnego Canvas 2D.

Każdy scenariusz używa nowego kontekstu, podstawowego E36, klasycznej fizyki, domyślnej pogody, asysty, wersji poniżej 18 lat i pominiętego intro. Na ASPAL przytrzymano W+D na placu, w Sudetach samo W. Na górskiej trasie auto wjechało na pobocze, więc porównanie dotyczy różnych scen. Telefon to emulacja dotyku i widoku 390 × 844 przy DPR 2, sterowana w teście klawiszami. Rozmiar w tabeli dotyczy bufora po ograniczeniu DPR.

Po pięciu klatkach rozgrzewki zapisano 24 odstępy między wywołaniami requestAnimationFrame. FPS = 24 000 / suma czasów w ms. P95 to 23. wynik po sortowaniu. Wywołania i trójkąty to dolna mediana z całej klatki WebGL, z uwzględnieniem wszystkich przebiegów, bez Canvas 2D i DOM. Pomiary pokazują rytm pętli przeglądarki, nie czas GPU. Krótka próba bez powtórzeń pozwala wytypować testy A/B. Nie rozstrzyga o stabilności termicznej, płynności przez całą sesję ani wyciekach pamięci.

## Wnioski oraz kolejność prac

1. **Koszt dodatkowych przebiegów.** W [winter.js](../winter.js#L142-L191) tryby HIGH i ULTRA rysują mapę cienia, odbicie, scenę i pełnoekranową korekcję. ULTRA zwiększa bok mapy cienia z 1024 do 2048 i skalę odbicia z 40% do 75% w każdym wymiarze. Nawet przy identycznej liczbie poleceń oznacza to 4 razy więcej pikseli cienia i około 3,52 razy więcej pikseli odbicia. Zmierzyć osobno cienie i odbicia przy tym samym rozmiarze bufora oraz pozycji kamery. Na suchym betonie najpierw sprawdzić rzadsze odświeżanie odbicia.
2. **Materiały, kolory i światła.** [coupe.js](../coupe.js) używa MeshStandardMaterial, a teren ma własny ShaderMaterial. [winter.js](../winter.js#L102-L141) już próbkuje głębię dla AO (10 próbek), rozmywa ruch (6) i dodaje poświatę (16). Własny postproces zapisuje bezpośrednio kolor do gl_FragColor. Standardowy cel klatki ma ograniczony zakres. Ustalić jedną konwersję przestrzeni barw i sprawdzić półprecyzyjny bufor HDR z wariantem awaryjnym przed włączeniem ACES. Porównać czarny lakier, tablicę, granicę światła na śniegu i czerwone lampy. Sam przełącznik toneMapping może nie objąć własnych shaderów.
3. **Sudety.** [game.js](../game.js#L498-L524) utrzymuje 11 fragmentów drogi, usuwa geometrię opuszczonych fragmentów i przelicza 1400 płatków. Na zdjęciu widać powtarzalne warstwy koron drzew i białą plamę reflektorów. Zmierzyć warianty z rzadszymi odległymi drzewami i prostszą geometrią w odbiciu. Zachować sylwetki, czytelność pobocza i kontrast wyjść z zakrętów. Sprawdzić liczniki zasobów po dziesięciu zmianach tras.
4. **Samochody.** Każdy pojazd składa się z wielu osobnych obiektów. Zmierzyć liczbę wywołań przed i po scaleniu nieruchomych części o zgodnych materiałach. Pozostawić niezależne koła, kierowanie, lampy, oznaczenia i elementy animowane. Najpierw poprawić obecne modele proceduralne. W projekcie użytym w teście nie ma dostarczonych modeli GLB.
5. **Minimapa i efekty.** [aspal.js](../aspal.js#L97-L128) odtwarza krzywe co klatkę. Mikrotest Node z pustymi operacjami Canvas, po 20 rozgrzewkowych i 200 mierzonych wywołaniach, dał medianę 0,46 ms na 1. metrze oraz 1,17 ms na 910. metrze ASPAL. To wyłącznie koszt obliczeń w osobnym teście. Buforować stałe punkty i tło, zachować dynamiczny marker, plac i skrót. [effects.js](../effects.js) ma już 900 instancji śladów. Dym jest nakładką Canvas 2D bez testu głębi. Zmierzyć pulę billboardów z głębią i ograniczeniem powierzchni ekranu. Położenie świateł Mańka wymaga korekty, bo efekty używają długości coupé zamiast Compacta.
6. **Fizyka i sterowanie.** [game.js](../game.js#L664-L677) ma krok 1/120 s i ogranicza czas klatki do 250 ms. Przy FPS poniżej 4 symulacja może zwalniać względem czasu rzeczywistego. [drift.js](../drift.js) ma model osiowy z czterema podkrokami nowej fizyki. Zachować obecne sterowanie, w tym suwak Japczana, i sprawdzić deterministycznym testem 30/60/120 Hz. Odseparować zmianę fizyki od modernizacji renderera.

## Materiały do przeglądu

- [Główna pętla i kamery](../game.js), [shadery](../winter.js), [geometria BMW](../coupe.js), [efekty](../effects.js), [fizyka](../drift.js)
- [Próbki pomiarowe JSONL](results.jsonl), [test Playwright](baseline.cjs), [mikrotest mapy](map.mjs)
- Powtórzenie z katalogu głównego po zainstalowaniu Playwright i Chromium wymaga poleceń `node audit/baseline.cjs > wyniki.jsonl` oraz `node --input-type=module < audit/map.mjs`. Pierwszy test tworzy zdjęcia w bieżącym katalogu. Zmienna CHROME pozwala wskazać plik wykonywalny. Żądania lokalne przechwytuje Playwright, a dostęp do liczników dopisuje tylko w pamięci.
- Kolejny pomiar na sprzęcie docelowym powinien obejmować po trzy 60-sekundowe przejazdy po rozgrzewce, identyczny zapis wejść, te same ustawienia rozdzielczości, medianę i P95, sprawdzenie dotyku w Safari oraz powtórkę po 10 minutach. Budżet 60 FPS wynosi 16,7 ms na klatkę.


## Widok wyjściowy

![ASPAL HIGH](desktop.jpg)

![Sudety HIGH](mountain.jpg)

![ASPAL ULTRA](ultra.jpg)
