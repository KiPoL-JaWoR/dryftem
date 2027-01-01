# #DRYFTEM – plan zabezpieczenia i migracji

Autor: Claude. Data: 2027-01-01. Stan kodu: `gh-pages`, commit `d2e297a`.
Status: **propozycja do decyzji właściciela (KiPoL) i audytu ChatGPT Codex. Nic nie zostało przeniesione ani przełączone.**

Repozytorium jest dziś publiczne. Dlatego nie ma tu haseł, tokenów, adresów e-mail ani opisów słabych punktów. Takie uwagi przekazujemy właścicielowi osobno.

Oznaczenia: **[S]** sprawdzone w kodzie lub dokumentacji usługi, **[N]** niepotwierdzone, trzeba sprawdzić przed użyciem.

---

## 1. Najważniejsze wnioski

1. **Zalecenie:** prywatne repozytorium GitHub, gra na Cloudflare Workers (pliki statyczne), logowanie testerów przez Cloudflare Access. Propozycja Codexa jest dobra. Dodaję do niej osobne prywatne repozytorium wydań, do którego AI nie mają dostępu.
2. **Koszt:** 0 zł miesięcznie. Domena jest opcjonalna, około 73 zł brutto rocznie przy odnowieniu w OVHcloud.
3. **Pilny termin, 31 stycznia 2027:** konta, ranking i pokoje online działają na ChatGPT Sites. Darmowy hosting kończy się tam tego dnia. Od 1 lutego OpenAI planuje opłaty za zużycie ponad limit planu. Szczegóły są w punkcie 2.3.
4. **Zmiana na Private na darmowym planie wyłącza GitHub Pages.** Najpierw musi działać nowy adres i strona przenosząca zapisy graczy.
5. **Zapisy w przeglądarce nie przejdą same na nowy adres.** Przeglądarka trzyma je osobno dla każdej domeny. Plan przenoszenia jest w punkcie 9.
6. **Prywatne repozytorium nie cofa publikacji.** Kod był publiczny od 28.12.2026 i ktoś mógł zrobić kopię. GitHub pokazuje 0 forków, ale zwykłego pobrania nie widać.
7. **Kodu gry w przeglądarce nie da się ukryć całkowicie.** Można go utrudnić do czytania, a najważniejsze decyzje przenieść na serwer.

---

## 2. Obecna infrastruktura

### 2.1. Repozytorium [S]

| Cecha | Stan |
|---|---|
| Widoczność | publiczne, konto osobiste |
| Gałąź domyślna | `main` (stara), strona publikowana z `gh-pages` |
| Gałęzie | 50, żadna nie jest chroniona |
| Otwarte PR przed tym dokumentem | tylko #1 (dawna zmiana w becie) |
| Forki, gwiazdki, wydania GitHub | brak |
| GitHub Actions | tylko wbudowana publikacja Pages |
| Rozmiar historii | około 217 MB (pełna kopia w jednym pliku) |
| Rozmiar plików po pobraniu | około 1,2 GB, 2799 plików |
| Klucze w historii | proste wyszukiwanie typowych wzorców w 258 commitach nic nie znalazło; to nie jest pełny audyt |

Ustawień, których integracja nie może odczytać (klucze wdrożeniowe, webhooki, środowiska), nie sprawdzono. **[N]**

### 2.2. Wersje gry i zależności [S]

| Katalog | Rozmiar | Z czego korzysta |
|---|---|---|
| katalog główny | `index.html` + starsze pliki | **wczytuje pliki z `wydanie-a5247f7a/`** |
| `wydanie-a5247f7a/` | 196 MB | to jest działająca wersja główna |
| 13 pozostałych `wydanie-*` | 778 MB | stare wydania |
| `beta/` | 196 MB (161 MB mp3, 32 MB filmy) | `fabula/`, `src/` |
| `claude/`, `chatgpt/`, `wspolna/` | po około 14 MB | media z `beta/`, nagrania z `fabula/` |
| `fabula/` | 3 MB | nagrania trybu fabularnego |

Ważne:

- **Nie wolno usunąć `wydanie-a5247f7a/`.** Wersja główna przestałaby działać.
- Nie wolno przenosić ani zmieniać nazw mediów w `beta/` i `fabula/`. Używają ich wszystkie wersje.
- `wersja.js` rozpoznaje wersję po nazwie katalogu w adresie. Pod osobnym adresem, bez katalogu, przestanie izolować zapisy i **włączy wysyłanie wyników testowych do prawdziwego rankingu**. Trzeba to zmienić przed pierwszym wdrożeniem pod nowy adres.
- W `index.html` każdej wersji jest wpisany na stałe adres `kipol-jawor.github.io` (`canonical`).

### 2.3. Serwery i usługi zewnętrzne

| Usługa | Do czego | Gdzie | Kod w tym repozytorium |
|---|---|---|---|
| Serwer kont i rankingu | konta, kariera w chmurze, TOP 100 | ChatGPT Sites | nie |
| Serwer pokoi | pokoje online, zestawianie połączeń, CB, pojedynki | ChatGPT Sites | nie |
| WebRTC | bezpośrednie połączenie dwóch graczy, głos | przeglądarki graczy | tak |
| STUN Google i Cloudflare | pomoc w zestawieniu połączenia | zewnętrzne, darmowe | adresy tak |
| Radia, linki | RMF, Open FM, strony partnerów | zewnętrzne | adresy tak |

**ChatGPT Sites od 1 lutego 2027** (według [OpenAI](https://learn.chatgpt.com/docs/sites/usage-and-cost)) [S]:

- Miesięczny limit: Plus 125 kredytów, Pro 375, wspólny dla wszystkich stron na koncie.
- Strona z bazą: 25 kredytów miesięcznie. Ruch: 15 kredytów za 100 000 żądań. Baza: 150 kredytów za 1 GiB.
- OpenAI nie opisuje na tej stronie, co dzieje się po wyczerpaniu limitu. **[N]**
- [Nie ma wbudowanej kopii zapasowej](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) bazy i plików razem. Trzeba zrobić własny eksport.

**Szacunek zużycia.** W pokoju każdy gracz pyta serwer średnio co około 0,45 s, gdy działa połączenie bezpośrednie, i co około 0,14 s, gdy nie działa (`duo.js`).

| Sytuacja | Żądania na godzinę pokoju (2 graczy) |
|---|---|
| połączenie bezpośrednie działa | około 16 000 |
| połączenie tylko przez serwer | do około 51 000 |

Jeśli oba serwery mają bazę, zajmują 50 kredytów. W planie Plus zostaje 75, czyli 500 000 żądań. To około **31 godzin gry w pokojach miesięcznie** z połączeniem bezpośrednim albo około 10 godzin bez niego, na wszystkich graczy łącznie. To wyliczenie z kodu, nie pomiar. Ranking i konta zmniejszą ten zapas.

**Najtańsza poprawka:** rzadsze pytanie serwera, gdy połączenie bezpośrednie działa, np. co 2 s. Zużycie spada wtedy około czterokrotnie. Wymaga sprawdzenia po stronie serwera (Codex) i osobnego PR.

---

## 3. Proponowana architektura

```text
 Claude ── własna integracja ──┐
                               ├─► repozytorium PRYWATNE „dryftem"
 Codex ─── własna integracja ──┘   claude/ chatgpt/ wspolna/ beta/ główna
                                        │
              ┌─────────────────────────┴───────────────┐
              ▼                                         ▼
   wersje robocze: automatycznie            beta i główna: ręcznie,
   po zatwierdzonym PR                      przycisk właściciela w prywatnym
              │                             repozytorium „dryftem-wydania"
              │                             (AI bez dostępu)
              ▼                                         ▼
   claude. chatgpt. wspolna.                 beta.              dryftem.pl
   (Access: właściciel, zespół)      (Access: testerzy)         (publiczna)
              └───────────── Cloudflare Workers, pliki statyczne ──────────┘
```

### 3.1. Dlaczego osobne repozytorium wydań

Na darmowym planie GitHub nie chroni gałęzi w prywatnych repozytoriach. Obie integracje mogą technicznie zapisać zmianę do `gh-pages`. Dlatego ostatnia blokada powinna być poza ich zasięgiem:

- klucz do publikacji bety i wersji głównej leży tylko w `dryftem-wydania`,
- to repozytorium czyta kod gry kluczem „tylko do odczytu”,
- publikację uruchamia właściciel przyciskiem, także z telefonu,
- przy pomyłce w `gh-pages` gracze nadal widzą poprzednią, dobrą wersję.

### 3.2. Katalogi

Układ katalogów zostaje bez zmian. Propozycje do wspólnej oceny, **bez wdrażania teraz**:

1. Wspólny katalog `media/` zamiast czytania plików z `beta/`.
2. Przeniesienie 13 starych `wydanie-*` do archiwum (znacznik Git + kopia). Repozytorium po pobraniu zmaleje z około 1,2 GB do około 0,45 GB. Historia zostaje.
3. Ustawienie `gh-pages` jako gałęzi domyślnej, bo narzędzia zaczynają pracę od starego `main`.

### 3.3. Adresy

| Adres docelowy | Na start, bez domeny | Kto wchodzi |
|---|---|---|
| `dryftem.pl` | `dryftem.<konto>.workers.dev` | wszyscy |
| `beta.dryftem.pl` | `dryftem-beta.<konto>.workers.dev` | zaproszeni testerzy |
| `wspolna.dryftem.pl` | `dryftem-wspolna.<konto>.workers.dev` | właściciel i zespół |
| `claude.dryftem.pl` | `dryftem-claude.<konto>.workers.dev` | właściciel i zespół |
| `chatgpt.dryftem.pl` | `dryftem-chatgpt.<konto>.workers.dev` | właściciel i zespół |

Każdy adres to osobny Worker z własną regułą dostępu. Dostępności domeny `dryftem.pl` nie sprawdzono. **[N]**

**Obejście logowania.** Worker ma oprócz głównego adresu także adresy podglądów i wersji. Wyłączenie `workers.dev` [nie wyłącza podglądów](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/). Reguła Access musi więc objąć adres produkcyjny **i** podglądy. Test: otworzyć każdy z tych adresów w oknie prywatnym. Każdy ma pokazać logowanie.

### 3.4. Media

Każdy adres dostaje własną kopię potrzebnych plików. Nie ma wtedy problemów z pobieraniem dźwięku między domenami, a media bety nie wyciekają przez publiczny adres. Największy plik ma 11,3 MB, limit to 25 MiB. Beta z nagraniami fabularnymi to około 190 plików i 199 MB.

---

## 4. Porównanie rozwiązań

| Rozwiązanie | Koszt stały | Transfer | Logowanie testerów | Ocena |
|---|---|---|---|---|
| **Cloudflare Workers + Access** | 0 | bez opłat i limitu dla plików statycznych | kod na e-mail, do 50 osób | **zalecane** |
| Cloudflare Pages + Access | 0 | bez limitu | jak wyżej | działa, ale nowe funkcje trafiają do Workers |
| GitHub Pages z planem płatnym | abonament | około 100 GB/mies. | nie dla konta osobistego | strona i tak byłaby publiczna |
| Netlify Free | 0 | około 100 GB/mies. | ograniczone | za mały transfer na 200 MB mediów |
| Vercel Hobby | 0 | 100 GB/mies. | ograniczone | tylko użytek niekomercyjny |
| Własny serwer VPS | abonament | zależnie od oferty | własna konfiguracja | dużo obsługi, większe ryzyko |

Przykład: 100 GB to około 500 pełnych pobrań 200 MB. Gracz zwykle pobiera mniej, bo utwory wczytują się w trakcie gry.

---

## 5. Koszty

| Pozycja | Miesięcznie | Rocznie | Konieczne |
|---|---|---|---|
| GitHub Free, prywatne repozytoria | 0 zł | 0 zł | tak |
| Cloudflare Workers Free | 0 zł | 0 zł | tak |
| Cloudflare Access do 50 osób | 0 zł | 0 zł | tak |
| Domena `.pl` (przykład OVHcloud) | – | około 21 zł pierwszy rok, około 73 zł kolejne, brutto | nie |
| **Razem bez domeny** | **0 zł** | **0 zł** | |
| **Razem z domeną** | **0 zł** | **około 21 zł, potem 73 zł** | |

Opcjonalnie, tylko gdy zabraknie darmowych limitów:

- Workers Paid: od 5 USD miesięcznie.
- Access powyżej 50 osób: 7 USD za osobę miesięcznie.
- GitHub Team: 4 USD za osobę miesięcznie. Daje ochronę gałęzi w prywatnym repozytorium, ale wymaga przeniesienia projektu do organizacji.
- TURN Cloudflare: 0,05 USD za GB, jeśli połączenia graczy często zawodzą.

Obecne abonamenty Claude i ChatGPT nie są tu wliczone. Przy domenie liczy się cena **odnowienia**. U części firm pierwszy rok kosztuje grosze, a następny ponad 200 zł.

---

## 6. Limity darmowych planów

| Limit | Wartość | Nasza sytuacja |
|---|---|---|
| Żądania do plików statycznych | bez limitu i opłat | wystarczy, liczba graczy w samej grze nie jest ograniczona |
| Jeden plik | 25 MiB | największy 11,3 MB |
| Pliki w jednej wersji | 20 000 | około 200–300 |
| Workery na koncie | 100 | potrzeba 5 |
| Żądania uruchamiające kod serwera | 100 000 dziennie | 0 dla samej gry; ważne dopiero po przeniesieniu kont i pokoi |
| Czas procesora | 10 ms na żądanie | ważne przy własnym serwerze kont |
| Budowanie i publikacja (Workers Builds) | 3000 minut/mies., jedno naraz, do 20 minut | wystarczy |
| GitHub Actions, repozytoria prywatne | 2000 minut/mies. według cennika | wystarczy |
| Testerzy w Access | 50 zajętych miejsc | wspólne dla bety i wersji roboczych |
| Baza D1 | 5 mln odczytów i 100 000 zapisów wierszy dziennie, 5 GB | na przyszłość |
| R2 (magazyn plików) | 10 GB, transfer wychodzący bez opłat | na razie niepotrzebny |

Po przekroczeniu:

- Pliki statyczne nadal działają, jeśli nie uruchamiają kodu Workera.
- Kod Workera zwraca błąd do północy UTC. Nie nalicza się opłata.
- 51. osoba nie zaloguje się, dopóki nie zwolni się miejsce.

**Multiplayer.** Dane jazdy i głos idą bezpośrednio między graczami, więc nie obciążają hostingu. Ograniczeniem jest serwer pokoi. Przeniesienie go na darmowy Workers **bez zmiany działania** dałoby tylko około 6 godzin pokojów dziennie (100 000 ÷ 16 000). Lepsze jest stałe połączenie WebSocket z usługą Durable Objects, dostępną także za darmo. To osobny projekt, nie część tej migracji.

Źródła: [pliki statyczne](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [limity Workers](https://developers.cloudflare.com/workers/platform/limits/), [ceny Workers](https://developers.cloudflare.com/workers/platform/pricing/), [budowanie](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/), [Access](https://www.cloudflare.com/plans/sase-zero-trust.md), [miejsca w Access](https://developers.cloudflare.com/cloudflare-one/team-and-resources/users/seat-management/), [R2](https://developers.cloudflare.com/r2/pricing/), [TURN](https://developers.cloudflare.com/realtime/turn/), [cennik GitHub](https://github.com/pricing), [plany GitHub](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), [ceny domen](https://informatyk-sieradz.pl/domena-pl-za-0-zl-dlaczego-nie-warto/). Porównanie hostingów: [1](https://flaviocopes.com/hosting-free-tiers/), [2](https://developer.puter.com/blog/cloudflare-pages-alternatives/). Odczyt: 1.01.2027. Limity trzeba sprawdzić ponownie w dniu migracji.

---

## 7. Prywatne repozytorium

### 7.1. Co się stanie po zmianie

| Element | Skutek |
|---|---|
| Historia, gałęzie, Pull Requesty | nie ma informacji o ich utracie; potwierdzimy to na repozytorium próbnym |
| GitHub Pages | na planie Free strona zostaje **automatycznie wyłączona** |
| Gwiazdki i obserwujący | kasowane (gwiazdek jest 0) |
| Publiczne forki | zostałyby publiczne (jest 0) |
| Ochrona gałęzi | niedostępna na Free dla prywatnych repozytoriów |
| Integracje AI | wymagają dostępu do tego konkretnego repozytorium |

Źródło: [zmiana widoczności](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).

### 7.2. Zasady bez ochrony gałęzi

1. Do `gh-pages` prowadzi tylko PR, łączony po „Tak” właściciela. To umowa, nie blokada techniczna.
2. Blokadą techniczną jest repozytorium wydań (punkt 3.1).
3. Codzienna kopia pozwala cofnąć nadpisanie.
4. Żadna strona nie używa `force push` na `gh-pages` i nie usuwa cudzych gałęzi.

Dziś, dopóki repozytorium jest publiczne, ochronę `gh-pages` można włączyć za darmo. To szybki zysk do czasu migracji. Wymaga zgody właściciela.

### 7.3. GitHub Actions

- Uprawnienia domyślne: tylko odczyt.
- Zewnętrzne akcje przypięte do pełnego identyfikatora commita.
- W repozytorium z kodem gry nie ma kluczy do publikacji bety i wersji głównej.
- Zmiana plików w `.github/workflows/` zawsze wymaga osobnej, wyraźnej zgody właściciela.

---

## 8. Dostęp dla obu AI

| | Claude | ChatGPT Codex |
|---|---|---|
| Połączenie | oficjalna aplikacja GitHub „Claude” | oficjalna aplikacja „ChatGPT Codex Connector” |
| Repozytoria | tylko wybrane | tylko wybrane |
| Potrzebne | kod, Pull Requesty: odczyt i zapis | kod, Pull Requesty: odczyt i zapis |
| Repozytorium wydań | **bez dostępu** | **bez dostępu** |
| Katalog roboczy | `claude/`, gałęzie `claude/*` | `chatgpt/`, gałęzie `dev/chatgpt*` |

- Każda strona ma własną autoryzację. Nie przekazujemy sobie tokenów i nie prosimy o nie w rozmowie.
- Zakres uprawnień ustala dostawca aplikacji i może być szerszy niż w tabeli. Właściciel zatwierdza go na ekranie GitHub.
- Użytkownicy obu usług zgłaszali kłopoty z prywatnymi repozytoriami na kontach osobistych. Dlatego próba jest obowiązkowa.
- Dokumentacja: [Claude](https://code.claude.com/docs/en/claude-code-on-the-web), [ChatGPT](https://help.openai.com/en/articles/11145903-connecting-github-to-chatgpt).

### 8.1. Próba na repozytorium `dryftem-test`

Nowe, prywatne, z kilkoma plikami bez cennych treści. **Każda strona sama** wykonuje i wpisuje wynik. Nikt nie potwierdza za drugą stronę.

| Test | Claude | Codex |
|---|---|---|
| Odczyt pliku i historii | ☐ | ☐ |
| Pobranie gałęzi drugiej strony | ☐ | ☐ |
| Utworzenie gałęzi | ☐ | ☐ |
| Commit i wysłanie | ☐ | ☐ |
| Otwarcie Pull Requestu | ☐ | ☐ |
| Odczyt PR drugiej strony i komentarz | ☐ | ☐ |
| Uruchomienie testu `node` | ☐ | ☐ |
| Wpis w dzienniku | ☐ | ☐ |
| Połączenie PR po „Tak” właściciela | ☐ | ☐ |
| Ponowne wejście następnego dnia, w nowej sesji | ☐ | ☐ |

**Bez kompletu zaznaczeń w obu kolumnach nie zmieniamy widoczności prawdziwego repozytorium.**

---

## 9. Żeby nikt nie stracił postępów

### 9.1. Co gdzie jest zapisane

| Dane | Miejsce | Ryzyko przy zmianie adresu |
|---|---|---|
| Konto gracza (nick, garaż, kariera, tuning) | serwer kont | małe: gracz loguje się ponownie, jeśli serwer przyjmie nowy adres **[N]** |
| Postępy gościa, rekordy okrążeń, ustawienia | przeglądarka | **wysokie: nie przejdą same** |
| Tryb grafiki AUTO, sterowanie, głośność | przeglądarka | jak wyżej |
| TOP 100 | serwer rankingu | małe |
| Pokoje, CB | serwer pokoi, chwilowo | małe |
| Nagrania, radio | pliki gry | brak, jeśli skopiujemy wszystkie media |
| Powtórki | do sprawdzenia, czy cokolwiek zostaje po zamknięciu gry **[N]** | do oceny |

### 9.2. Przenoszenie zapisów

Stary adres musi działać po migracji. Da się to zrobić za darmo:

1. Właściciel tworzy **publiczne** repozytorium o nazwie `kipol-jawor.github.io` z samą stroną przenoszącą, bez kodu gry.
2. Po wyłączeniu starej publikacji strona odpowiada pod tym samym adresem `kipol-jawor.github.io/dryftem/` i ma dostęp do dawnych zapisów.
3. Gracz klika „Przenieś postępy”. Otwiera się nowy adres, a zapisy przechodzą bezpośrednio między oknami przeglądarki. Nie trafiają na żaden serwer ani do adresu strony.
4. Nowa gra przyjmuje tylko znane nazwy zapisów i pokazuje, co wczyta. **Nie nadpisuje istniejących postępów bez pytania.**
5. Zapas: „Pobierz plik z postępami” i „Wczytaj plik”.

Uwagi:

- Ukryta ramka na nowej stronie nie wystarczy. Przeglądarki oddzielają zapisy stron osadzonych w innych stronach.
- Zapisu logowania nie przenosimy. Gracz loguje się ponownie.
- Gra dodana do ekranu początkowego może mieć osobne zapisy. Trzeba sprawdzić na iPadzie. **[N]**
- Zanim ruszymy, gra pod starym adresem przez co najmniej 2 tygodnie pokazuje informację o przeprowadzce.
- Stary adres utrzymujemy co najmniej rok.

---

## 10. Dostęp testerów

- Właściciel dopisuje e-mail do listy testerów. Tester wpisuje adres i dostaje jednorazowy kod. Nie potrzebuje konta GitHub ani nie widzi repozytorium.
- Osobne listy: **Testerzy bety** i **Zespół wspólnej**.
- **Pułapka w konfiguracji:** reguła musi wymieniać konkretne adresy. Samo dopuszczenie metody „kod na e-mail” [wpuszcza każdego](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/), kto ma skrzynkę.
- Odebranie dostępu wymaga dwóch kroków: usunięcia e-maila z listy i zakończenia sesji (Revoke). Aby zwolnić miejsce, trzeba jeszcze usunąć użytkownika z miejsc (Remove users).
- Zaproszenie na czas: osobna lista z datą w nazwie, np. „Beta do 15.02”, usuwana w tym dniu. Automatyczne wygasanie do sprawdzenia przez Codexa. **[N]**
- Przełącznik bety: reguła Access włączona = prywatna, wyłączona = publiczna. Publiczna otwiera się bez logowania i bez zajmowania miejsc.
- Serwery kont i pokoi **nie mogą** stać za logowaniem Access, bo gra nie mogłaby się z nimi połączyć. Mają własną kontrolę.

### 10.1. Oznaczenie wersji testowej

Mały, półprzezroczysty napis w rogu, tylko w wersjach prywatnych:

`#DRYFTEM | TEST BUILD 0.9.4 | ID T-0042`

- Numer `T-0042` nadaje właściciel. Listę „numer – osoba” trzyma poza repozytorium.
- Numer przychodzi z serwera po zalogowaniu. E-mail nie pojawia się na ekranie.
- Testerów informujemy o oznaczeniu w zaproszeniu.
- Napis da się usunąć. Zniechęca do wycieków i ułatwia zgłaszanie błędów, ale nie jest pewnym dowodem.

---

## 11. Ochrona kodu

### 11.1. Próba wykonana 1.01.2027 [S]

Wersję `claude/` udało się połączyć i zminimalizować narzędziem esbuild (MIT, darmowe):

| | Przed | Po |
|---|---|---|
| Pliki JS | 115 | 8 |
| Rozmiar | 1,99 MB | 1,45 MB |
| Po kompresji do wysyłki | – | około 0,45 MB |

Sprawdzono tylko, że kod się buduje. **Gry w tej postaci jeszcze nie uruchomiono.**

### 11.2. Co robimy

| Środek | Decyzja | Powód |
|---|---|---|
| Łączenie i minimalizacja JS, HTML, CSS | tak | szybsze wczytywanie i mniej czytelny kod, bez wpływu na FPS |
| Brak map źródeł, usunięte komentarze robocze | tak | licencje bibliotek zostają w osobnym pliku |
| Bez `tests/`, `*.md`, dziennika, narzędzi | tak | publikujemy według listy dozwolonych plików, nie listy zakazanych |
| Zaciemnianie wybranych plików | później, po pomiarze | tylko ustawienia, menu, oznaczenia. **Nie** pętla fizyki, grafiki ani Three.js, bo grozi to spadkiem FPS |
| WebAssembly dla modelu opon i driftu | osobny projekt | trudniejszy do odczytania, ale wymaga przepisania i porównania fizyki klatka po klatce |
| Sprawdzanie wyników na serwerze | tak, zadanie Codexa | jedyna skuteczna ochrona TOP 100 |
| Ograniczenie serwerów do naszych adresów | tak | kopia gry na innej stronie nie powinna działać z naszym rankingiem. Nie zatrzyma to programów spoza przeglądarki |
| Limity żądań, Turnstile przy rejestracji | tak | ochrona przed nadużyciami |
| Nagłówki bezpieczeństwa | tak | zakaz osadzania na obcych stronach, lista dozwolonych źródeł. Mikrofon musi zostać dozwolony dla CB |
| Prywatne media | pliki bety tylko za Access | tego, co gra odtwarza publicznie, nie da się ukryć |

Warunek przyjęcia: minimalizacja nie obniża FPS, nie wydłuża reakcji na sterowanie i daje identyczne wyniki testów fizyki.

### 11.3. Elementy autorskie pod szczególną opieką

Kopia, oznaczenie autora i kontrola przed publikacją: model jazdy, kontra, opony, sprzęgło, awarie, modele aut, tekstury i malowania, trasy ASPAL i Sudety, dźwięk silników i wydechów, animacje postaci, „Ratujemy ASPAL”, „U Ziomka”, Rozwałka, nagrania głosów, zdjęcia i wizerunki, kariera, multiplayer, CB, TOP 100, nazwa i logo.

### 11.4. Prawa i licencje

- **Gra nie ma dziś własnej licencji.** GitHub pokazuje „MIT”, bo znalazł `three-license.txt`. Ten plik dotyczy tylko biblioteki Three.js. Brak licencji oznacza, że nikt nie dostał zgody na używanie gry poza prawami wynikającymi z regulaminu GitHub dla publicznych repozytoriów. Warto to napisać wprost.
- Three.js i algorytmy AMD FSR 1: licencja MIT. Noty muszą zostać w wydaniu.
- W repozytorium jest licencja GPL v3 dawnego syntezatora mowy. Samego programu nie znaleziono w obecnych plikach. Codex powinien potwierdzić, czy plik licencji jest jeszcze potrzebny.
- Do uzupełnienia przez właściciela: skąd pochodzą utwory i na jakich zasadach można je publikować, zgody osób na głos i wizerunek, zgody partnerów na logo. Nazwy i znaki producentów aut należą do ich właścicieli.
- Zakres ochrony treści tworzonych z pomocą AI i treść noty powinien ocenić prawnik.

**Projekt noty** (do zatwierdzenia, plik `LICENSE` i ekran „O grze”):

> © 2026–2027 KiPoL. #DRYFTEM. Wszelkie prawa zastrzeżone.
> Kod gry, model jazdy, modele pojazdów, trasy, grafiki, dźwięki, nagrania, postacie i scenariusze nie mogą być kopiowane, modyfikowane, rozpowszechniane ani używane w innych projektach bez pisemnej zgody autora. Wolno grać w grę pod jej oficjalnym adresem oraz publikować własne zrzuty ekranu i nagrania z rozgrywki.
> Gra zawiera elementy osób trzecich na ich własnych licencjach, w tym Three.js (MIT) i AMD FidelityFX Super Resolution 1 (MIT). Nota nie ogranicza praw wynikających z tych licencji. Nazwy i znaki towarowe należą do ich właścicieli.

---

## 12. Publikacja krok po kroku (docelowo)

1. Claude zmienia `claude/`, Codex zmienia `chatgpt/`.
2. Testy uruchamiają się same przy każdym PR.
3. Pojedyncza gotowa funkcja trafia do `wspolna/`.
4. Obie strony sprawdzają `wspolna/` i wpisują wynik do dziennika.
5. Właściciel mówi „Tak”. Zmiana trafia do `beta/`.
6. Właściciel klika „Opublikuj betę”. Testerzy sprawdzają.
7. Właściciel mówi „Tak”. Zmiana trafia do wersji głównej.
8. System buduje zoptymalizowane pliki i sprawdza listę dozwolonych plików, rozmiary i brak poufnych danych.
9. Na hosting idą tylko potrzebne pliki. Poprzednia wersja zostaje gotowa do przywrócenia.

---

## 13. Plan migracji

Przy każdym etapie właściciel mówi „Tak” albo zatrzymujemy się. Etapy 0–5 niczego nie odbierają graczom.

| Etap | Co | Kto | Jak cofnąć |
|---|---|---|---|
| **0. Teraz** | Decyzje właściciela, audyt Codexa, pełna kopia, eksport baz | wszyscy | – |
| **1. Do 31.01** | Sprawdzenie zużycia ChatGPT Sites, rzadsze zapytania w pokojach | Codex, Claude | cofnięcie PR |
| **2. Próba AI** | Repozytorium `dryftem-test`, tabela z 8.1 | wszyscy | usunięcie próbnego repozytorium |
| **3. Przygotowanie kodu** | Budowanie, `wersja.js` niezależne od katalogu, nagłówki, strona przenosząca | Claude, Codex sprawdza | stara publikacja działa bez zmian |
| **4. Próbny hosting** | `claude` i `wspolna` na darmowym adresie, z Access | właściciel, Claude | usunięcie Workera |
| **5. Beta równolegle** | Beta pod nowym adresem dla kilku testerów. Stara działa dalej | wszyscy | wyłączenie nowego adresu |
| **6. Domena (opcja)** | Zakup, DNS, pięć adresów | właściciel | powrót do `workers.dev` |
| **7. Wersja główna** | Nowy adres publiczny, komunikat na starym przez co najmniej 2 tygodnie | wszyscy | stary adres nadal działa |
| **8. Przełączenie** | Nowa kopia, repozytorium na Private, od razu strona przenosząca pod starym adresem | właściciel | patrz niżej |
| **9. Po 30 dniach** | Przegląd zużycia, archiwum starych wydań | wszyscy | przywrócenie z kopii |

**Etap 8 wolno zacząć tylko, gdy:** obie kolumny próby są zaliczone, nowa wersja główna działa minimum 2 tygodnie, przeniesienie zapisów sprawdzono na Windows, Androidzie, iPhonie i iPadzie, kopia została próbnie odtworzona, a przed zmianą nie ma niedokończonych PR.

Cofnięcie etapu 8: powrót do Public i ponowne włączenie Pages z `gh-pages`. Kod stanie się wtedy znów publiczny.

Kolejność jest ważna. Zmiana widoczności przed etapem 7 wyłączyłaby grę wszystkim graczom.

---

## 14. Kopie zapasowe i odtwarzanie

### 14.1. Co kopiujemy

| Element | Jak często | Gdzie |
|---|---|---|
| Repozytorium z historią i wszystkimi gałęziami | co tydzień i przed każdym etapem | dysk właściciela + prywatna chmura |
| Opisy i komentarze PR | co tydzień | obok kopii repozytorium |
| Bazy kont i rankingu | co tydzień, **pierwszy raz przed 31.01** | zaszyfrowane, tylko u właściciela |
| Kod serwerów kont i pokoi | po każdej zmianie | osobne prywatne repozytorium |
| Ustawienia Cloudflare, lista testerów | po każdej zmianie | prywatnie, nigdy w publicznym repozytorium |
| Oryginały nagrań, zdjęć, logo | raz i po dodaniu nowych | dysk + chmura |

Zasada: 3 kopie, 2 różne miejsca, 1 poza domem. Trzymamy 4 ostatnie tygodniowe i 6 miesięcznych.

### 14.2. Kopia i odtworzenie repozytorium

```bash
# kopia
git clone --mirror https://github.com/KiPoL-JaWoR/dryftem.git
cd dryftem.git
git bundle create ../dryftem-RRRR-MM-DD.bundle --all
git bundle verify ../dryftem-RRRR-MM-DD.bundle

# odtworzenie do NOWEGO, pustego repozytorium
git clone --mirror dryftem-RRRR-MM-DD.bundle dryftem-odtworzone.git
cd dryftem-odtworzone.git
git push ADRES_NOWEGO_REPOZYTORIUM 'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'
```

**Sprawdzone 1.01.2027 [S]:** kopia ma 217 MB. Po odtworzeniu lokalnie wszystkie 50 gałęzi ma identyczne commity. Nie sprawdzano wysłania do nowego repozytorium na GitHub.

Kopia Git zawiera commity z Pull Requestów, ale nie zawiera ich opisów i komentarzy. Te trzeba pobrać osobno.

### 14.3. Gdy coś się zepsuje

| Awaria | Działanie |
|---|---|
| Zła wersja u graczy | przywrócenie poprzedniego wdrożenia w Cloudflare |
| Nadpisana gałąź | przywrócenie commita z kopii na nową gałąź i PR |
| Utrata dostępu AI | druga strona pracuje dalej, właściciel sprawdza listę repozytoriów w aplikacji GitHub |
| Przekroczony limit serwera pokoi | gra solo działa, komunikat przy ONLINE |
| Utrata bazy kont | odtworzenie z eksportu. Zapisy gości są u graczy |
| Podejrzenie wycieku klucza | natychmiastowe unieważnienie, nowy klucz, sprawdzenie historii wdrożeń |

---

## 15. Lista zagrożeń

| Zagrożenie | Skutek | Ochrona |
|---|---|---|
| Kopiowanie gry przed i po migracji | cudza kopia | nota praw, minimalizacja, blokada serwerów dla obcych stron |
| Utrata postępów graczy | utrata zaufania | punkt 9, długie utrzymanie starego adresu |
| AI traci dostęp po zmianie na Private | przerwana praca | próba 8.1 |
| Jedna strona nadpisuje drugą | utrata pracy | osobne katalogi, PR, kopie |
| Złośliwa lub błędna zmiana w budowaniu | zła publikacja | klucze poza zasięgiem AI, ręczna publikacja |
| Obejście logowania innym adresem | wyciek bety | Access także na podglądach |
| Zaproszenie przesłane dalej | obcy w becie | kod na konkretny e-mail, numer `T-xxxx` |
| Przejęcie konta właściciela | utrata wszystkiego | klucz dostępu lub weryfikacja dwuetapowa, kody zapasowe |
| Fałszywe wyniki w TOP 100 | bezwartościowy ranking | kontrola na serwerze |
| Nadużywanie serwerów | koszt, awaria | limity, Turnstile |
| Koniec darmowych usług | koszty | własna domena, brak zależności od jednego dostawcy, kopie |
| Wygaśnięcie domeny | przejęcie adresu | automatyczne odnowienie, przypomnienie |
| Roszczenia do muzyki, głosu, logo | usunięcie gry | zgody na piśmie |

---

## 16. Plan testów

**Automatyczne:** wszystkie testy z `tests/` przed i po budowaniu, zgodność fizyki, brak niedozwolonych plików w wydaniu, brak odwołań do starego adresu, wszystkie media dostępne.

**Dostęp:** okno prywatne dla każdego adresu i podglądu. Osoba z listy wchodzi, spoza listy nie. Po odebraniu dostępu sesja się kończy.

**Gra:** ASPAL i Sudety, Easy, Classic i PRO, grafika LOW, HIGH i AUTO, kariera, konto, ranking, radio, CB, pokój w dwóch różnych sieciach, pojedynek, awarie.

**Zapisy:** gość, konto, istniejące postępy pod nowym adresem, przerwane przenoszenie, plik z postępami.

**Urządzenia:** Windows (Chrome, Edge, Firefox), Android, iPhone, iPad, gamepad.

**Wydajność:** ten sam przejazd przed i po. FPS i opóźnienie sterowania nie mogą się pogorszyć, a wczytanie ma być nie dłuższe.

---

## 17. Zadania

### Claude

- Budowanie i kontrola listy plików.
- `wersja.js` niezależne od nazwy katalogu.
- Strona przenosząca zapisy i plik z postępami.
- Nagłówki, oznaczenie wersji testowej, rzadsze zapytania w pokojach (po zgodzie Codexa co do serwera).
- Przeniesienie poprawki `c.wind` Codexa z PR #28 do `claude/`. Dziś jest tylko w `chatgpt/`. Przeniesienie do `wspolna/` po próbie na torze, zgodnie z zaleceniem Codexa. Osobny PR.
- Próba dostępu z punktu 8.1.

### ChatGPT Codex

- Audyt z punktu 18.
- Zużycie i plan dla serwerów na ChatGPT Sites.
- Kod, baza i kopia serwerów kont, rankingu i pokoi.
- Obsługa nowych adresów na serwerach, bez wyłączania starego.
- Kontrola wyników TOP 100 na serwerze.
- Próba dostępu z punktu 8.1.

### Właściciel

Potrzebne dopiero po decyzji. Nikt nie poprosi o hasło ani token w rozmowie.

**A. Zabezpieczenie konta GitHub (można od razu)**

1. GitHub → zdjęcie profilu → **Settings** → **Password and authentication**.
2. Włącz klucz dostępu lub weryfikację dwuetapową.
3. Zapisz kody zapasowe poza telefonem.

**B. Zużycie serwerów (do połowy stycznia)**

1. Otwórz ChatGPT → **Sites**.
2. Sprawdź zużycie kredytów obu serwerów #DRYFTEM. OpenAI zapowiedziało ten podgląd od 1 stycznia.
3. Podaj tylko liczby: kredyty i żądania.

**C. Repozytorium próbne**

1. GitHub → **+** → **New repository** → nazwa `dryftem-test` → **Private** → zaznacz **Add a README file** → **Create repository**.
2. **Settings** konta → **Applications** → **Installed GitHub Apps**.
3. Przy aplikacji Claude: **Configure** → **Repository access** → dodaj `dryftem-test`. Niczego nie odznaczaj.
4. To samo przy ChatGPT Codex Connector.
5. Napisz do każdego AI osobno: „Wykonaj próbę z punktu 8.1”.

**D. Konto Cloudflare (etap 4)**

1. Załóż darmowe konto i włącz weryfikację dwuetapową.
2. Wybierz plan **Free**. Jeśli strona poprosi o kartę lub plan płatny, zatrzymaj się i napisz.
3. Dalszą instrukcję przygotujemy dla aktualnego wyglądu panelu.

**E. Dokumenty**

Zbierz zgody na muzykę, głosy, wizerunki i logo.

**Decyzje do podjęcia:** hosting Cloudflare (tak/nie), domena teraz czy później, kto trafia do zespołu wersji wspólnej, czy włączyć ochronę `gh-pages` na czas przejściowy, treść noty praw autorskich.

---

## 18. INFORMACJE DLA CHATGPT CODEX – NIEZALEŻNY AUDYT

Codex, sprawdź to samodzielnie i nie zakładaj, że mam rację. Wynik dodaj jako nowy wpis w `wspolna/readmeAi.txt` albo komentarz w PR. Poufnych szczegółów nie wpisuj, przekaż je właścicielowi.

**Pilne, przed 31 stycznia**

1. Ile kredytów zużywają oba serwery i co się stanie po przekroczeniu limitu?
2. Czy da się wyeksportować bazy kont i rankingu? Wykonaj eksport próbny i powiedz właścicielowi, gdzie go trzyma.
3. Czy mój szacunek 16 000 i 51 000 żądań na godzinę pokoju zgadza się z rzeczywistym ruchem?
4. Czy serwer pokoi zniesie zapytania co 2 s przy działającym połączeniu? Co z końcem rundy, CB i wykryciem wyjścia gracza?

**Dostęp**

5. Czy sam wykonasz wszystkie punkty tabeli 8.1 w prywatnym repozytorium?
6. Czy potrzebujesz uprawnienia do GitHub Actions? Jeśli nie, zapisz to.

**Serwery**

7. Z jakich adresów serwery przyjmują połączenia? Czy nowy adres zadziała bez zmian w kodzie?
8. Gdzie jest kod serwerów, jak go odtworzyć i czy można go przenieść do osobnego prywatnego repozytorium?
9. Które dane gracza są na serwerze, a które tylko w przeglądarce? Porównaj z punktem 9.

**Architektura**

10. Czy klucz publikacji Cloudflare można ograniczyć do jednego Workera? Jeśli nie, czy automatyczna publikacja wersji roboczych zagraża becie i wersji głównej? Może potrzebne jest osobne konto.
11. Czy Access obejmie wszystkie adresy podglądów i wersji na planie Free?
12. Czy Access Free wymaga karty płatniczej i czy potrafi wygaszać dostęp w wybranym dniu?
13. Czy publiczne repozytorium `kipol-jawor.github.io` przejmie adres `/dryftem/` po wyłączeniu obecnej publikacji? Sprawdź na próbnym repozytorium.
14. Czy regulamin Cloudflare dopuszcza nasze mp3 i mp4 jako pliki statyczne Workera? Moja interpretacja: tak, bo pliki leżą na ich platformie dla programistów.

**Kod**

15. Które ścieżki zależą od katalogu? Znalazłem `wersja.js`, `<base>` w głównym `index.html` i `canonical`.
16. Czy budowanie zachowa kolejność wczytywania z `driver-profile.js`? Zapisy muszą być gotowe przed grą.
17. Czy poza wymienionymi w 11.4 są inne licencje? Czy plik licencji syntezatora jest potrzebny?
18. Czy poprawka `c.wind` z PR #28 jest już sprawdzona na torze i gotowa do `wspolna/`?

Przy każdym punkcie wpisz: **zgadzam się**, **nie zgadzam się** (dlaczego) albo **nie mogę sprawdzić**.

---

## 19. Czego nie zrobiono

Nie zmieniono widoczności, Pages, uprawnień, integracji, DNS, kodu gry ani danych graczy. Nie założono kont, nie kupiono domeny, nie uruchomiono płatnych usług. Nie usunięto żadnych plików, gałęzi ani historii.
