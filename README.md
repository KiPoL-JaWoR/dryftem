# Tor ASPAL | #DRYFTEM

Przeglądarkowa gra driftowa z trzema trasami. Na torze w Tomaszowie możesz bić rekord okrążenia, a w zimowych Sudetach zbierać punkty za poślizgi.

Układ klasycznej pętli o długości 720 m jest przybliżony i oparty na [schemacie toru ASPAL](https://aspal.pl/tor). Gra jest niezależnym projektem.

## Trasy

Po naciśnięciu JAZDA wybierz ASPAL Oryginalny, ASPAL Klasyczny lub Sudety. Domyślna pętla ASPAL Oryginalny odwzorowuje grafikę TOR ASPAL TOMASZOWO dostarczoną przez autora projektu. Na potrzeby gry powiększyliśmy pętlę do 920 m. Na plac 96 × 88 m można wjechać przez dwie turkusowe bramy, pierwszą po prawej za startem. Poza pościgami można też zaznaczyć „Start na placu”. Po wyjeździe pomiar czasu wraca przy następnym przejeździe przez linię startu. Za szykanami można skręcić w prawo na 85-metrowy łącznik, który wraca na dolną prostą i zamyka krótką pętlę (około 555 m). W lewo biegnie pełna trasa wokół placu. Przejazdy krótką pętlą w kierunku jazdy są liczone osobno, bez zapisu czasu do rekordu. ASPAL Oryginalny i Klasyczny mają osobne rekordy okrążenia.

## Garaż

W menu wybierz samochód przyciskiem lub klawiszem 1–6. Gra zapamięta wybór na urządzeniu.

1. BMW E36 Compact – czarny
2. BMW E46 Coupé – czarny
3. BMW E46 Coupé – czerwony
4. BMW E36 Touring – srebrny z napisem „Zuzmat”
5. BMW E46 Compact Turbo – czerwony Szerszeń Mańka, 320 KM w obu ustawieniach fizyki
6. UFO Japczana – fioletowe coupé z automatem, 360 KM lub 600 KM w trybie superrealistycznym

W UFO Japczana można prowadzić jednym palcem. Dotknij suwaka skrętu. Przesuń palec w górę, żeby dodać gazu, w dół, żeby zahamować, a na boki, żeby skręcić. Puść suwak, żeby zwolnić pedał i wyprostować koła. Zwykłe przyciski nadal działają.

W grze oba czarne BMW należą do Ziomka, a czerwone coupé do Maćka. Kierowcę można zmienić przed startem. Moce i charakterystyki jazdy to fikcyjne ustawienia gry. W klasycznej fizyce Compact ma 235 KM, czarne E46 ma 310 KM, czerwone E46 ma 420 KM, a Touring ma 192 KM.

Wybierz JAZDA → FIZYKA → Superrealistyczna, aby uruchomić mocniejsze wersje RWD. E36 Compact ma 520 KM, czarne E46 650 KM, czerwone E46 780 KM, a E36 Touring 580 KM. Gra zapamięta wybór na urządzeniu. Rekordy okrążeń są oddzielne dla obu ustawień. To uproszczona symulacja z poślizgiem tylnych kół, przenoszeniem obciążenia między osiami i sześciobiegowym automatem. Z asystą rozpędź się do około 40 km/h i trzymaj gaz oraz pół skrętu. Bez asysty kontruj, gdy tył zacznie wyprzedzać przód. Na ciasny obrót rusz z pełnym skrętem na placu.

## Sterowanie

Przesuwaj suwak w lewym dolnym rogu palcem lub myszą. Im dalej od środka, tym mocniejszy skręt. Po puszczeniu suwak wraca do środka. Aby zrobić bączka, przytrzymaj gaz i przesuń suwak do końca przy małej prędkości. Głosy odtwarzają się bez napisów.

| Klawisz | Działanie |
| --- | --- |
| W / S | Gaz / hamulec |
| A / D | Skręt |
| Spacja | Hamulec ręczny |
| C | Zmiana kamery |
| L | Światła drogowe |
| M | Radio |
| N | Następny utwór |
| G | Ustawienia grafiki i dźwięku |
| P | Pauza |
| H | Asysta driftu włączona lub wyłączona |
| F | Wyprostowanie auta w miejscu (+2 s na torze) |
| R | Powrót do menu (także przyciskiem ← MENU) |

## Uruchamianie

Pliki są gotowe do serwowania przez HTTP bez kompilacji. Lokalnie uruchom w katalogu projektu `python -m http.server 8000` i otwórz [grę](http://localhost:8000/). Pełne efekty graficzne wymagają WebGL.

Gra korzysta z [Three.js](three-license.txt).

Asysta pomaga kontrować i ogranicza nadmiar gazu. Bez niej po rozpoczęciu poślizgu krótko odpuść gaz, skontruj i stopniowo dodawaj gazu krótkimi naciśnięciami W. Wskaźnik pokazuje kąt między nadwoziem a kierunkiem ruchu.

## Bączki

Z miejsca lub przy małej prędkości przytrzymaj W i A albo W i D. Aby wyjść z obrotu, odpuść gaz i wyprostuj koła. Po obrocie auto pozostaje na trasie w miejscu zakończenia manewru. Licznik 360° wskazuje liczbę pełnych obrotów w serii.

## Wsteczny

Przytrzymaj S, strzałkę w dół lub STOP/R przez 0,75 s po zatrzymaniu. Gdy pojawi się R, trzymaj hamulec, aby cofać (do 18 km/h). Puść, by zwolnić, lub trzymaj gaz, aby wyhamować i ruszyć do przodu.

## Dźwięk

Przy uruchomieniu wybierz wersję. Wybór można zmienić w OPCJACH. To filtr treści w grze, bez weryfikacji wieku. Wersja poniżej 18 lat pomija całe kwestie z wulgaryzmami i żartami o używkach, również w odsłuchu. Zostaje 16 kwestii Ziomka, 3 Skrzata, 2 Maćka, 8 Mańka, 5 Japczana i wszystkie 8 policjanta. Spotkanie U Ziomka jest dostępne wyłącznie w 18+.

Radio losuje cztery utwory bez powtórzeń w serii. Przycisk SILNIK steruje też piskiem opon. W opcjach można wyłączyć głosy kierowcy i policjanta. Gra losuje okrzyk co 30 sekund aktywnej rozgrywki, również na postoju. Kliknij JAZDA, wybierz kierowcę, trasę, tryb oraz pogodę i naciśnij START. Przycisk ODSŁUCH pozwala sprawdzić głos przed startem. W wersji 18+ Ziomek ma 17 kwestii, Skrzatu i Maciek z Zuzmatu po 8, Maniek 10, a Japczan 8. Kwestie postaci są fikcyjnymi żartami. Policjant ma 8 odzywek przez megafon. To nagrania fikcyjnych głosów AI. W opcjach można odsłuchać kwestie i wyłączyć syrenę.

## Pościg i wyzwania

Pomiń intro spacją lub wyłącz je w opcjach. W trybach Pościg policyjny i Nocny łobuz wytrzymaj 60 sekund albo uzyskaj 105 metrów przewagi na trasie. Jeśli przez trzy sekundy radiowóz jest bliżej niż 7 metrów i jedziesz poniżej 29 km/h, możesz zostać zatrzymany. Przyspiesz, aby zmniejszyć ryzyko. W trybach Król bączków i Mistrz driftu masz minutę na zdobycie najlepszego wyniku.

## U Ziomka (18+)

Wybierz U ZIOMKA w garażu, aby posłuchać fikcyjnych rozmów po jeździe. Dziewięć scenek z głosami Ziomka, Skrzata, Maćka i Japczana (dawniej UFO) odtwarza się w pętli. Japczan dorzuca żarty o pracy w banku. Za kierownicą występuje na trzeźwo. Przycisk Następna zmienia temat. Radio i syrenę można wyciszać osobno. Menu lub Escape kończy spotkanie. Wypowiedzi są żartami wymyślonymi do gry, a głosy wygenerowano za pomocą AI.

Przycisk Zbliżenia przełącza między planem ogólnym i ujęciami rozmów przy autach oraz wydechach. Szyld i zdjęcie pochodzą z przekazanego zrzutu profilu [Classic Customs Garage](https://www.facebook.com/p/Classic-Customs-Garage-100063704213953/).
