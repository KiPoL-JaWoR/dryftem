# Zasoby graficzne remasteru i ich licencje

Stan: 31.12.2026, gałąź `claude/remaster`.

Remaster **nie dodaje żadnych pobranych zasobów**: modeli, tekstur, map HDRI ani czcionek z zewnątrz. Nie używa też płatnych usług.

| Zasób | Pochodzenie |
| --- | --- |
| Nadwozia, felgi, lampy, wnętrza, silniki | Własna geometria liczona w kodzie (`src/vehicles`, `src/garage`) |
| Garaż, budynki, brama, trybuny, widzowie, roślinność | Własna geometria liczona w kodzie (`src/garage`, `src/aspal`) |
| Asfalt, beton, ziemia, lakier, dym, niebo, chmury | Własne funkcje szumu i shadery GLSL |
| Mapa odbić (IBL) | Wypalana w przeglądarce z własnego nieba |
| Zdjęcia, logo #DRYFTEM / KiPoL / Classic Customs, banery | Istniejące pliki gry z `beta/` i `fabula/`, użyte bez zmian |
| Silnik Three.js r160 | Był w grze wcześniej, licencja MIT |

Nazwy i znaki producentów samochodów były w grze przed remasterem i pozostają własnością ich właścicieli.

Jeżeli w kolejnych etapach dojdą zasoby zewnętrzne (np. Poly Haven, ambientCG), trzeba tu wpisać: nazwę, adres, autora, licencję i datę pobrania.
