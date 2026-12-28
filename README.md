# Tor ASPAL | #DRYFTEM

Przeglądarkowa gra driftowa z dwiema trasami. Na torze w Tomaszowie możesz bić rekord okrążenia, a w zimowych Sudetach zbierać punkty za poślizgi.

Układ pętli o długości 720 m jest przybliżony i oparty na [schemacie toru ASPAL](https://aspal.pl/tor). Gra jest niezależnym projektem.

## Garaż\n\nW menu wybierz samochód przyciskiem lub klawiszem 1–4. Gra zapamięta wybór na urządzeniu.\n\n1. BMW E36 Compact – czarny\n2. BMW E46 Coupé – czarny\n3. BMW E46 Coupé – czerwony\n4. BMW E36 Touring – srebrny z napisem „Zuzmat”\n\n## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| W / S | Gaz / hamulec |
| A / D | Skręt |
| Spacja | Hamulec ręczny |
| C | Zmiana kamery |
| L | Światła drogowe |
| M | Radio |
| G | Ustawienia grafiki |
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
