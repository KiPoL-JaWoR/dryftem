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
| Skalowanie i wyostrzanie obrazu (`src/visual/Upscaler.js`) | Algorytmy EASU i RCAS z AMD FidelityFX Super Resolution 1, przepisane na WebGL 2. Licencja MIT, poniżej |
| Skrót hasła (`bcrypt.js`) | bcryptjs 3.0.3, licencja BSD-3-Clause w `bcrypt-license.txt` |
| Silnik Three.js r160 | Był w grze wcześniej, licencja MIT |

Nazwy i znaki producentów samochodów były w grze przed remasterem i pozostają własnością ich właścicieli.

Jeżeli w kolejnych etapach dojdą zasoby zewnętrzne (np. Poly Haven, ambientCG), trzeba tu wpisać: nazwę, adres, autora, licencję i datę pobrania.

## AMD FidelityFX Super Resolution 1 (MIT)

Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
