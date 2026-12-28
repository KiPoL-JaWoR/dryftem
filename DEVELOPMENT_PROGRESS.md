# #DRYFTEM · Modernizacja wizualna

## Stan projektu

Faza 1 ma [raport, zrzuty i dane z testów](audit/README.md). Wersja bazowa to [1984619](https://github.com/KiPoL-JaWoR/dryftem/commit/1984619d7a6608284d6bad73bbc5dda98ddf2c33). Gałąź robocza to `dev/visual-upgrade`, kopia to `backup/pre-visual-1984619`. Kopia jest gałęzią, nie tagiem. Gałęzie main i gh-pages pozostają bez zmian. Brak wdrożenia do czasu akceptacji.

## Etapy i kryteria odbioru

- [x] 01. Audyt kodu, wstępne pomiary programowego WebGL, lista ryzyk i zrzuty wyjściowe.
- [ ] 02. Architektura i wydajność. Pomiar na fizycznym komputerze i tablecie, osobne przełączanie kosztownych przebiegów, testy A/B bez zmian fizyki.
- [ ] 03. Pojazdy. Sześć czytelnych sylwetek i tablic, poprawne położenie lamp, test wszystkich kół i radaru pościgu.
- [ ] 04. Oświetlenie. Jeden tor przetwarzania barw, pomiar ekspozycji, cieni i odbić na trzech profilach.
- [ ] 05. Otoczenie. LOD lasu i detale nawierzchni. Pełny ASPAL, łącznik, plac, klasyczna nitka i Sudety muszą zachować przejezdność.
- [ ] 06. Dym i ślady. Porównanie obciążenia i poprawności zasłaniania z kabiny oraz zza samochodu.
- [ ] 07. Kamera i intro. Płynny obrót 360°, pomijanie intro i brak niezamierzonego resetu.
- [ ] 08. Fizyka. Klasyczna i superrealistyczna, powtarzalność, bączki, kontra, hamowanie i wsteczny.
- [ ] 09. Interfejs. Telefon, tablet, klawiatura, jednoczesne wejścia i obsługa jedną ręką.
- [ ] 10. Dźwięk, garaż i policja. Weryfikacja obu filtrów wieku, głosów, radia i pościgu przez skrót.
- [ ] 11. Regresja. Ponowny pomiar, błędy konsoli, zmiany rozmiaru, zasoby i utrata kontekstu WebGL.
- [ ] 12. Wydanie testowe. Porównanie zdjęć, changelog, lista ograniczeń, akceptacja przed publikacją.

## Fazy 2 i 3 · przegląd

[Implementacja f742d84](https://github.com/KiPoL-JaWoR/dryftem/commit/f742d84b9dac586791d6d30e981d5db88b8dc775) · [Raport, galeria i wyniki](audit/phase23.md)

- [x] Pięć profili, oddzielne przełączniki, oświetlenie pogodowe, HDR i postprocessing.
- [x] Sześć modeli, materiały i koła, testy WebGL i wersji awaryjnej.
- [ ] Porównanie cieni i odbić osobno na docelowym sprzęcie, sprawdzenie regresji HIGH i ULTRA oraz pełna próba pościgu przed odbiorem.

Każda kolejna zmiana powinna zawierać opis, identyfikator commitu, warunki pomiaru, wyniki przed i po, zrzuty oraz znane ograniczenia. Aby odtworzyć bazę, utworzyć osobną gałąź od wskazanego commitu lub kopii. Nie wymuszać zmian historii produkcji.
