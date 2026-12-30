# #DRYFTEM BETA — model jazdy PRO

## 1. Architektura matematyczna

Gra wywołuje integrator z częstotliwością 120 Hz. Na każdy krok przypada osiem podkroków dynamiki. Oś x jest skierowana w przód, y w prawo. Dodatnia prędkość kątowa r oznacza obrót w prawo. Wszystkie wielkości wewnętrzne są w SI, z wyjątkiem mocy konfigurowanej w KM oraz wskazań RPM.

1. Prędkość w punkcie styku koła położonego w (x,y) wynosi (u − ry, w + rx). Obrót o minus kąt skrętu koła daje prędkości lokalne Vx i Vy.
2. D = max(4 m/s, |Vx|), κ = (Rω − Vx)/D, α = atan2(Vy,D). Próg D stabilizuje ruszanie. Dla wektora s = (9κ, −10α) i n = |s| siła wynosi μ Fz C s f(n). C = clamp(1,09 − 0,09 Fz/3300, 0,82, 1,08) uwzględnia wrażliwość opony na obciążenie. Do szczytu f(n) = 2/(1+n²). Powyżej szczytu f(n) = (0,79 + 0,21 exp(−0,55(n−1)²))/n. Oba kierunki korzystają z jednego limitu przyczepności.
3. Nacisk przodu wynosi m(gp − h ax/L), tyłu mg − Fprzód. Przesunięcie nacisku z wewnętrznego na zewnętrzne koło wynosi m ay h/t pomnożone przez udział osi 54% lub 46%. Ograniczniki chronią przed ujemnym obciążeniem. Filtrowanie przyspieszeń imituje opóźnienie przechyłu. Brak osobnych stopni swobody sprężyn, amortyzatorów i nadwozia.
4. Siły z kół obracamy z powrotem do osi auta. Przyspieszenia to ΣFx/m i ΣFy/m. Przyspieszenie kątowe to Σ(xFy − yFx)/Iz − 0,23r. Po kroku prędkość jest przeliczana do nowej orientacji auta.
5. Silnik i koła mają oddzielną bezwładność. Sprzęgło dąży do zrównania ω silnika z i(ωL+ωP)/2, z ograniczeniem momentu. Uproszczona szpera 1,5-way przenosi moment z szybszego koła na wolniejsze. Limit wynosi 48 Nm + 36% momentu osi przy napędzaniu lub 15% przy hamowaniu silnikiem. Hydrauliczny ręczny odłącza napęd i zeruje obroty obu tylnych kół.
6. Częściowy Ackermann daje δi = atan2(L tan δ, L − 0,68 y tan δ). Moment prostujący zależy od sił bocznych przodu i ramienia R tan(7°) + 0,026/(1+12|α|). Dodatkowa asysta koryguje kontrę i ogranicza buksowanie na prostej. Wyłączenie asysty pozostawia mechaniczne samocentrowanie.

## 2. Implementacja i obsługa

- [DriftModel.js](src/physics/DriftModel.js) zawiera model kontaktu, napęd i całkowanie ruchu.
- [drift.js](drift.js) wybiera model, zachowuje parametry sześciu aut i wspólny uproszczony wsteczny.
- [game.js](game.js) odczytuje przyczepność pod kołami na ASPAL, klawiaturę i dotyk. Sudety mają wspólny współczynnik nawierzchni. [index.html](index.html) zawiera sterowanie.
- Przytrzymaj gaz i Shift lub SPRZĘGŁO, następnie puść samo sprzęgło. Spacja uruchamia ręczny. H zmienia asystę.
- V lub opcja „Siły opon w trybie PRO” pokazuje wypadkowe sił kół w widoku z góry. Dłuższa strzałka oznacza większą siłę do granicy skali. Pomarańcz oznacza κ²+α² > 0,04.
- Testy uruchom w katalogu beta poleceniem `node tests/drift-pro.mjs`.

## 3. Proponowane auto do strojenia

Punkt wyjścia do prób w grze to masa 1300 kg, moc 450 KM, udział przodu 53%, rozstaw osi 2,70 m, rozstaw kół 1,598 m, środek masy 0,51 m, Iz 2050 kg·m² i promień koła 0,326 m. Maksymalny skręt centralny to 0,84 rad (48°), caster 7°. Przełożenia całkowite wynoszą 12,10 / 8,35 / 6,03 / 4,63 / 3,72 / 3,06. To propozycja konfiguracji gry. Sześć istniejących samochodów zachowuje własne masy i moce.
