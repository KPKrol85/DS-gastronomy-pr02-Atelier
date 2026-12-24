# Atelier No.02 — referencja operacyjna i techniczna

## Rola dokumentu i źródła definicji

Ten dokument opisuje szczegóły publicznych poleceń npm, zależności, własność plików i kontrakty między nimi, nagłówki HTTP, CI oraz wdrożenie. Wykonywalne definicje pozostają w [`package.json`](../package.json) oraz wskazanych niżej skryptach i konfiguracjach; opis nie zastępuje tych plików.

[`README.md`](../README.md) jest dwujęzycznym przeglądem projektu, architektury i podstawowych instrukcji. Szczegóły aktualizuj tutaj, a w README tylko dotknięte instrukcje, kontrakty i odsyłacze, zawsze w obu językach.

## Wymagania

Polecenia uruchamiaj z katalogu głównego repozytorium po `npm ci`. Wymagane są npm oraz Node.js w zakresie `^22.23.5` (od `22.23.5` do wersji poniżej `23.0.0`), zadeklarowanym w polu `engines` w [`package.json`](../package.json); ten sam zakres stosuje CI. Zakres mieści się w wymaganiach `engines` wszystkich pakietów z `package-lock.json` poza opcjonalnym `@img/sharp-win32-ia32` (`^20.9.0`, wyłącznie 32-bitowy Windows). Dolną granicę ustalono w grudniu 2026 r. na ówczesne wydanie bezpieczeństwa linii LTS 22. Inne linie Node.js nie zostały zweryfikowane. Zweryfikowane środowisko: Node.js `22.23.5` i npm `10.9.9` na Windows x64.

## Zależności

Projekt ma wyłącznie zależności deweloperskie. `npm ci` uruchamia także skrypt instalacyjny Puppeteera, który pobiera Chrome dla audytów pa11y do `~/.cache/puppeteer` (na Windows ok. 0,7 GB po rozpakowaniu). Jeśli instalacja pominie skrypty, pobierz przeglądarkę poleceniem `npx puppeteer browsers install`.

`overrides` w `package.json` wymuszają wydania z poprawkami bezpieczeństwa tam, gdzie pakiet nadrzędny nie dopuszcza ich w swoim zakresie:

| Override | Powód |
| --- | --- |
| `css-what` `^8.1.0` | Poprawki są tylko w 8.x; `cheerio-select`, `css-select` i `svgo` deklarują starsze linie. |
| `dom-serializer` `^3.2.0` | `cheerio` deklaruje `^2`, a poprawki GHSA-w993-rw2g-cjqj i GHSA-q2fm-67v7-6h8w są od 3.1.2. `npm audit` ich jeszcze nie zgłasza, więc jego czysty wynik nie wystarcza do usunięcia wpisu. Pełna ochrona HTML wymaga też `htmlparser2` 12 (zainstalowane 10.x), ale w projekcie `cheerio` niczego nie serializuje. |
| `domutils` `^4.1.2` | Poprawki są tylko od 4.1.0; `css-select`, `cheerio-select`, `cheerio` i `htmlparser2` deklarują `^3`. Linia 4.x nie eksportuje `isTag`, więc selektory `cheerio` nie działają: nieużywana w projekcie opcja `pa11y-ci --sitemap` kończy się błędem. Lista `urls` w `.pa11yci`, linkinator i SVGO działają bez zmian. |
| `parse5` `^8.1.1` | Poprawka jest tylko w 8.x; `cheerio` deklaruje `^7`. |
| `linkinator` → `glob` `^14.0.9` | `linkinator` deklaruje `^13`, którego wszystkie wydania zgłasza `npm audit`. |

Wpis usuń, gdy pakiet nadrzędny sam dopuści poprawioną wersję, a `npm audit` pozostanie czysty bez niego. Zależności zmieniaj przez npm; po zmianie wykonaj `npm ci`, `npm audit` i pełny workflow. `npm ls` może oznaczać `@img/sharp-wasm32`, `@emnapi/runtime` i `tslib` jako `extraneous`: wariant WASM pakietu `sharp` 0.35 nie ogranicza platformy, więc npm instaluje go także na x64.

## Publiczny workflow

`npm run dev` → `npm run qa` → `npm run build` → `npm run preview` → `npm run qa:dist`.

Dev i preview używają portu 5173; uruchamiaj je osobno. Przed `qa`, `qa:dist`, `qa:server` lub `qa:dist:server` zatrzymaj ręczny serwer, aby runner QA miał wolny port i mógł uruchomić właściwy serwer. Bezpośrednie kontrole `qa:links`, `qa:links:external` i `qa:a11y` wymagają natomiast działającego dev albo preview pod `http://127.0.0.1:5173`. QA źródeł nie generuje produkcji, QA dist nie przebudowuje paczki; przed preview lub kontrolą dist wykonaj `npm run build`.

Runner QA uruchamia dla źródeł ten sam składający serwer co `npm run dev`, a dla dist zwykły http-server. Domyślnie sprawdza linki, następnie dostępność, i zamyka serwer także po błędzie. Przykłady wyboru jednej kontroli znajdują się przy [`qa:server`](#qaserver) i [`qa:dist:server`](#qadistserver).

Poniższe opisy dotyczą skonfigurowanych kontroli, nie wyników ich wykonania. Projekt nie ma testów jednostkowych. Automatyczny audyt nie potwierdza pełnej zgodności WCAG, dostawy formularza, instalowalności PWA ani działania wdrożonej witryny.

## package.json scripts

### `dev`

- command: `npm run dev`
- definition: [`scripts/dev-server.js`](../scripts/dev-server.js)
- what it does: Serwuje źródła repozytorium na 127.0.0.1:5173 bez cache i bez builda. Każdą stronę (`/`, `/strona.html`, `/strona`) składa w pamięci z szablonu i partiali przy każdym żądaniu; nieistniejący adres zwraca złożoną stronę 404 ze statusem 404. Błąd składania daje odpowiedź 500 w postaci tekstu wskazującego stronę. CSS, moduły ES, bootstrap, dane i zasoby serwuje bez zmian. Nie zapisuje plików, nie obserwuje zmian ani nie minifikuje; zmiana źródeł jest widoczna po odświeżeniu. Szablon otwarty bezpośrednio z dysku nie zawiera nagłówka, stopki ani wczesnego skryptu motywu. Rejestracja Service Workera przez `js/bootstrap.js` jest pomijana na localhost, 127.0.0.1 i ::1.

### `build`

- command: `npm run build`
- definition: [`package.json`](../package.json); etapy opisano poniżej przy `build:static`, `build:css`, `build:js` i `qa:dist:integrity`.
- what it does: Najpierw sprawdza obecność wymaganych plików i składa wszystkie 11 stron z szablonów i partiali; błąd na tym etapie pozostawia poprzedni dist. Następnie zastępuje dist złożonymi stronami, zasobami runtime i konfiguracją hostingu, przekształca referencje HTML/SW, buduje CSS oraz oba wejścia JS i sprawdza kompletność. Nie generuje obrazów ani nie kopiuje assets/img-src/. Szczegóły kontroli i postępowanie przy niezgodnym skrócie precache opisuje [`qa:dist:integrity`](#qadistintegrity).

### `preview`

- command: `npm run preview`
- definition: [`package.json`](../package.json)
- what it does: Serwuje wyłącznie istniejący dist na 127.0.0.1:5173 bez cache. Najpierw build; zatrzymaj dev.

### `qa`

- command: `npm run qa`
- definition: [`package.json`](../package.json); poszczególne kontrole opisano poniżej.
- what it does: Waliduje źródła: ESLint, kontrakt zasobów i partiali, HTML złożonych stron oraz linki/fragmenty/CSS i dostępność na składającym serwerze dev.

### `qa:dist`

- command: `npm run qa:dist`
- definition: [`package.json`](../package.json); poszczególne kontrole opisano poniżej.
- what it does: Waliduje istniejącą produkcję: kompletność, HTML oraz linki/fragmenty/CSS i dostępność na preview. Nie buduje.

### `build:static`

- command: `npm run build:static`
- definition: [`scripts/build-dist.js`](../scripts/build-dist.js), [`scripts/build-config.js`](../scripts/build-config.js)
- what it does: Składa wszystkie strony z szablonów i partiali, zanim usunie dist; błąd składania pozostawia poprzedni dist. Następnie zastępuje dist statycznymi plikami runtime, złożonymi stronami HTML i kopią SW. Nie minifikuje.

### `build:css`

- command: `npm run build:css`
- definition: [`package.json`](../package.json), [`postcss.config.js`](../postcss.config.js)
- what it does: PostCSS/postcss-import/cssnano przetwarza css/style.css; wyjście wyłącznie dist/css/style.min.css, bez source map.

### `build:js`

- command: `npm run build:js`
- definition: [`package.json`](../package.json)
- what it does: esbuild bundluje i minifikuje oba wejścia js/script.js i js/core.js dla targetu es2018; wyjście wyłącznie dist/js/script.min.js i dist/js/core.min.js.

### `images:build`

- command: `npm run images:build`
- definition: [`scripts/images/build-images.js`](../scripts/images/build-images.js)
- what it does: Osobny generator obrazów assets/img-src/ → assets/img-optimized/, niebędący częścią builda. Sprawdza źródła, tworzy komplet plików w katalogu tymczasowym, weryfikuje go i dopiero wtedy zastępuje nim cały katalog wynikowy; wynik pozostaje śledzony w Git.
- sources: Ze źródeł `.jpg`, `.jpeg` i `.png` powstają AVIF, WebP i plik w formacie źródła, a `.svg` jest kopiowany. Pliki w innych formatach są pomijane bez komunikatu. Końcówka `-SZERxWYS` w nazwie źródła (np. `hero-768x614.jpg`) wyznacza wymiary wyniku; obraz o innych wymiarach jest skalowany i kadrowany do środka. Bez tej końcówki pozostają wymiary źródła.
- source validation: Brak `assets/img-src/` lub obsługiwanych obrazów, uszkodzony plik albo źródła o tym samym wyniku (np. `a.jpg` i `a.png`, bez rozróżniania wielkości liter) przerywają polecenie, zanim powstanie jakikolwiek obraz. Komunikat wymienia wszystkie wykryte problemy. JPEG odczytywany przez dekoder z ostrzeżeniem też jest odrzucany; zapisz go ponownie w edytorze. SVG musi mieć poprawną składnię XML, kodowanie UTF-8 i główny element `<svg>` w przestrzeni nazw SVG. Nie musi mieć wymiarów ani widocznej treści, więc sprite'y symboli są dozwolone.
- output verification: Przed podmianą generator porównuje listę plików z planem, w całości dekoduje każdy AVIF, WebP, JPEG i PNG oraz porównuje bajtowo SVG ze źródłem. WebP nie ma sumy kontrolnej, więc zmiana danych bez zmiany długości pliku może pozostać niewykryta.
- failure behavior: Błąd zwraca niezerowy kod wyjścia i nazywa etap. `Source validation` i `Generation` nie zmieniają `assets/img-optimized/`. `Replacement` oznacza nieudaną podmianę katalogu, zwykle zablokowanego przez inny program; poprzednie obrazy pozostają na miejscu. `Recovery` wymaga działania opisanego w komunikacie. Ctrl+C kończy bieżący obraz, usuwa pliki tymczasowe i pozostawia poprzedni wynik.
- temporary files: Ignorowane przez Git `assets/.img-optimized.staging` (nowy wynik) i `.img-optimized.previous` (poprzedni wynik podczas podmiany) znikają po zakończeniu. Po nagłym zamknięciu procesu uruchom polecenie ponownie: przywróci brakujący katalog wynikowy z `.previous` i usunie pozostałości. Nie usuwaj ręcznie `.previous`, gdy brakuje `assets/img-optimized/`.
- concurrent runs: Drugie uruchomienie na tej samej kopii repozytorium kończy się błędem `Startup`. Blokadę utrzymuje system (nazwany potok w Windows, abstrakcyjne gniazdo w Linuksie) i zwalnia ją wraz z końcem procesu, także zabitego, więc nie ma pliku blokady do usuwania. Nie chroni ona przed równoczesnym uruchomieniem z Windows i WSL, z różnych kontenerów ani z różnych komputerów na wspólnym dysku. W innych systemach blokadą jest plik gniazda w katalogu tymczasowym; po zabiciu procesu trzeba go usunąć według komunikatu.
- encoder: AVIF powstaje z `quality: 45` i `tune: "ssim"` (sharp 0.35 domyślnie używa `iq`). Śledzone obrazy wygenerował sharp 0.33.5, z wyjątkiem wariantów `og-img/` z sharp 0.35.6. Ponowna generacja sharp 0.35.6 daje identyczne JPEG, WebP i SVG, ale inne bajty wszystkich AVIF oraz obu PNG w `og-img/`. Zmieni się więc także precache'owany `hero/hero-768x614.avif`, co wymaga podniesienia `CACHE_VERSION` i nowego fingerprintu.

### `lint`

- command: `npm run lint`
- definition: [`package.json`](../package.json), [`eslint.config.mjs`](../eslint.config.mjs)
- what it does: ESLint dla `js/**/*.js`, Service Workera `sw.js` i `scripts/**/*.js`; konfiguracja flat config ustawia odpowiednie zmienne globalne i typ modułu dla kodu przeglądarki, workera i Node.js.

### `qa:source`

- command: `npm run qa:source`
- definition: [`scripts/validate-dist.js`](../scripts/validate-dist.js)
- what it does: Sprawdza źródła i złożone strony bez uruchamiania serwera; pierwszy błąd przerywa kontrolę. Zakres obejmuje poniższe kontrakty.
- pages: Brak wygenerowanych plików `.min.css` i `.min.js` w css/ i js/, poprawne znaczniki partiali bez ręcznie wklejonego nagłówka, stopki lub skryptu motywu, właściwe wejście JS strony, zgodność klasy `page--<nazwa>` z `data-page` oraz bootstrap i metadane motywu w `<head>`.
- theme script: Każda złożona strona zawiera skrypt z `partials/theme-preload.html` dokładnie raz, w `<head>`, jako zwykły `<script>` bez atrybutów, przed `js/bootstrap.js` i przed arkuszem CSS. `404.html` i `thank-you.html` (`STYLESHEET_FIRST_PAGES`) ładują arkusz przed skryptem; motyw i tak jest ustawiony przed pierwszym renderowaniem, bo arkusz je wstrzymuje. Znacznik musi mieć w każdym szablonie to samo wcięcie, ponieważ wcięcie należy do treści objętej skrótem CSP.
- metadata: Niepusty tytuł i opis każdej strony, unikalne tytuły, opisy, `og:title`, nazwy w breadcrumb i adresy canonical oraz zgodność `og:url` i breadcrumb z canonical.
- SEO: Autor, dyrektywa robots i zestaw typów JSON-LD każdej strony (`PAGE_CONTRACTS`), wspólna encja `WebSite`, referencje `@id`, zgodność węzła strony z canonical, tytułem i opisem, zgodność `FAQPage` z widocznym FAQ i `Menu` z `data/menu.json`, `sitemap.xml` równy liście indeksowanych adresów canonical oraz adres sitemapy w `robots.txt`. Kontrola nie sprawdza słownika Schema.org ani uprawnień do wyników rozszerzonych.
- menu: Zgodność statycznych kart w `menu.html` i wyróżnionych kart w `index.html` z `data/menu.json` (wybór, kategoria, cena, opis, kolejność tagów) oraz istnienie tagu dla każdego filtra. `assets/docs/menu.pdf` nie jest sprawdzany, bo zależności projektu nie odczytują tekstu PDF; po zmianie menu porównaj ręcznie jego kategorie, nazwy, ceny, opisy i tagi z `data/menu.json`.
- accessibility coverage: Każda strona z `htmlPages` ma w `.pa11yci` dokładnie jeden audyt bazowy: adres `http://127.0.0.1:5173/<plik>`, a dla `index.html` sam `/`, zapisany jako tekst albo obiekt zawierający tylko `url`. Wpis z parametrem, fragmentem, `actions` lub inną opcją jest dodatkowym scenariuszem i nie zastępuje audytu bazowego. Kontrola odrzuca brakujące strony, adresy spoza `htmlPages` lub innego serwera, powtórzone adresy i błędne wpisy, i wypisuje wszystkie problemy naraz. Jest potrzebna, bo pa11y-ci pomija status HTTP: adres usuniętej strony przechodzi jako audyt strony 404. Nie uruchamia audytów, nie ocenia ustawień `defaults` i nie pilnuje, czy istniejący scenariusz dodatkowy nie został usunięty.
- image provenance: Każdy plik AVIF, WebP, JPEG, PNG i SVG w `assets/img-optimized/` musi mieć odpowiadające mu źródło w `assets/img-src/`. Kontrola porównuje nazwy, nie treść, i nie wykrywa brakujących wariantów.
- any-address pages: `404.html` i `offline.html` są serwowane pod dowolnym żądanym adresem, więc każdy lokalny `href`, `src`, `srcset` i `action` na tych złożonych stronach, także we wspólnym nagłówku i stopce, musi zaczynać się od `/`. Ścieżka względna przerywa kontrolę ze wskazaniem strony i wartości. Dozwolone są też fragmenty `#` i pełne adresy URL.
- social images: Strony z `socialImage: true` w `PAGE_CONTRACTS` (osiem stron treściowych) deklarują dokładnie raz każdy wpis z `SOCIAL_IMAGE_METADATA`; strony systemowe nie deklarują żadnego `og:image*` ani `twitter:image*`. `og:image` i `twitter:image` wskazują ten sam znormalizowany, bezwzględny adres w domenie produkcyjnej i istniejący plik w `assets/img-optimized/`, z uwzględnieniem wielkości liter. Sharp dekoduje plik i porównuje jego format, szerokość i wysokość z `og:image:type`, `og:image:width` i `og:image:height`. Obsługiwane formaty to PNG, JPEG, WebP i GIF. Kontrola nie używa sieci i nie ocenia treści grafiki ani podglądu w serwisach społecznościowych.
- CSP hashes: Porównuje skróty w `script-src` z `_headers` ze skryptami inline wszystkich złożonych stron. Brakujący skrót zgłasza z oczekiwaną wartością i miejscem skryptu (szablon lub partial i linia; dla skryptu motywu raz, jako `partials/theme-preload.html`), a zbędny jako `obsolete`. Zasady i ograniczenia opisuje [Content Security Policy](#content-security-policy).

### `qa:html`

- command: `npm run qa:html`
- definition: [`scripts/qa-html.js`](../scripts/qa-html.js), [`scripts/build-config.js`](../scripts/build-config.js), [`.htmlvalidate.json`](../.htmlvalidate.json)
- what it does: Waliduje html-validate 11 złożonych stron źródłowych z konfiguracją .htmlvalidate.json, takich jak z `npm run dev`. Każdy komunikat zachowuje stronę oraz linię i kolumnę w złożonym HTML, a dodatkowo wskazuje kanoniczny plik do edycji i jego oryginalną linię (szablon strony lub jeden z partiali: partials/header.html, partials/footer.html albo partials/theme-preload.html). Kolumny źródłowe nie są przeliczane; brak wiarygodnego mapowania jest jawnie zgłaszany przy zachowaniu diagnostyki złożonej strony.

### `qa:links`

- command: `npm run qa:links`
- definition: [`scripts/qa-links.js`](../scripts/qa-links.js)
- what it does: Sprawdza wszystkie 11 stron, lokalne linki, zasoby, fragmenty, importy CSS i fonty. Pomija zewnętrzne adresy, a nie bundle produkcyjne. Wymaga działającego dev albo preview na porcie 5173.

### `qa:links:external`

- command: `npm run qa:links:external`
- definition: [`scripts/qa-links.js`](../scripts/qa-links.js)
- what it does: Opcjonalnie sprawdza również linki zewnętrzne na działającym serwerze. Odpowiedź 999, stosowaną m.in. przez LinkedIn do blokowania automatów, linkinator oznacza jako pominiętą, więc brak błędu nie potwierdza działania takiego adresu.

### `qa:a11y`

- command: `npm run qa:a11y`
- definition: [`package.json`](../package.json), [`.pa11yci`](../.pa11yci)
- what it does: pa11y-ci, WCAG2AA/htmlcs, 12 scenariuszy — wszystkie 11 stron po załadowaniu oraz `contact.html?a11y=form-errors`. Dodatkowy scenariusz przenosi fokus przez trzy puste pola i czeka na `aria-invalid="true"` oraz niepuste komunikaty błędów dla każdego pola. Wymaga działającego dev albo preview na porcie 5173; nie sprawdza wysyłki formularza ani wszystkich jego stanów, np. komunikatu po próbie wysłania. Kompletność listy stron sprawdza [`qa:source`](#qasource). Przeglądarkę dostarcza Puppeteer (zobacz [Zależności](#zależności)).

### `qa:server`

- command: `npm run qa:server`
- definition: [`scripts/qa-server.js`](../scripts/qa-server.js)
- what it does: Zarządza składającym serwerem dev (scripts/dev-server.js) na 127.0.0.1:5173. Domyślnie uruchamia linki, następnie pa11y; nie wymaga builda.
- focused usage: `npm run qa:server -- --check=links` uruchamia tylko kontrolę linków; `npm run qa:server -- --check=a11y` tylko dostępność. Selektor można podać raz, wyłącznie w jednej z tych postaci; błędny wybór przerywa polecenie przed uruchomieniem serwera. Wybrana kontrola nie zastępuje pełnego `npm run qa`.

### `qa:dist:integrity`

- command: `npm run qa:dist:integrity`
- definition: [`scripts/validate-dist.js`](../scripts/validate-dist.js), [`scripts/build-config.js`](../scripts/build-config.js), [`sw.js`](../sw.js)
- what it does: Sprawdza 11 stron, zasoby, CSS, manifest, obrazy menu, bootstrap, `sitemap.xml`, `robots.txt` i precache SW; wymaga `THIRD-PARTY-NOTICES.md` i `assets/fonts/OFL-1.1.txt` zgodnych ze źródłami; porównuje każdą stronę dist ze złożonym szablonem po przekształceniu produkcyjnym; odrzuca źródła, znaczniki i partiale w dist. Oblicza również SHA-256 z wpisów `FILES_TO_CACHE` i wskazanych plików w dist, normalizując końce linii plików tekstowych do LF, i porównuje go z `PRECACHE_FINGERPRINT` w `sw.js`. Niezgodność przerywa kontrolę oraz `npm run build` i wypisuje `CACHE_VERSION`, zapisany oraz obliczony skrót. Dla wydania zmieniającego precache należy podnieść `CACHE_VERSION`, zapisać obliczony fingerprint i ponowić build; kontrola nie sprawdza wzrostu wersji względem poprzedniego wydania. Najpierw wykonuje pełną kontrolę [`qa:source`](#qasource), a potem powtarza reguły obrazów społecznościowych i skrótów CSP na stronach, obrazach i `_headers` z `dist/`; komunikaty wskazują wtedy pliki `dist/`.

### `qa:dist:html`

- command: `npm run qa:dist:html`
- definition: [`package.json`](../package.json), [`.htmlvalidate.json`](../.htmlvalidate.json)
- what it does: Waliduje wyłącznie HTML w dist.

### `qa:dist:server`

- command: `npm run qa:dist:server`
- definition: [`scripts/qa-server.js`](../scripts/qa-server.js)
- what it does: Zarządza serwerem preview na 127.0.0.1:5173 dla istniejącego `dist/`. Domyślnie uruchamia linki, następnie pa11y. Wymaga wcześniejszego `npm run build`; sam nie buduje paczki.
- focused usage: `npm run qa:dist:server -- --check=links` uruchamia tylko kontrolę linków; `npm run qa:dist:server -- --check=a11y` tylko dostępność. Selektor działa razem z `--dist` ustawionym przez ten skrypt npm i podlega tym samym zasadom co w `qa:server`. Wybrana kontrola nie zastępuje pełnego `npm run qa:dist`.

## Własność plików

| Pliki | Status | Zasada |
| --- | --- | --- |
| Szablony `*.html`, `partials/`, `css/`, `js/`, `sw.js`, `data/menu.json` | źródła | Edytuj bezpośrednio. Nagłówek, stopka i wczesny skrypt motywu istnieją wyłącznie w `partials/`; szablony wskazują je znacznikami `<!-- partial:header -->`, `<!-- partial:footer -->` i `<!-- partial:theme-preload -->`. |
| `scripts/build-config.js` | źródło | Rejestr stron, partiali, plików paczki i mapowania ścieżek produkcyjnych; zawiera `composeHtml()`. |
| `assets/img-src/` | źródła | Jedyne wejście generatora obrazów. |
| `assets/img-optimized/` | generowane, śledzone | Odtwarzaj przez [`images:build`](#imagesbuild) i zapisuj w Git razem ze źródłami. |
| `assets/docs/menu.pdf`, `assets/icons/`, `assets/fonts/` | utrzymywane ręcznie | Repozytorium nie zawiera ich generatora. Paczka obejmuje cztery zmienne fonty WOFF2 wskazane w `scripts/build-config.js`. |
| `THIRD-PARTY-NOTICES.md`, `assets/fonts/OFL-1.1.txt`, `assets/fonts/README.md` | utrzymywane ręcznie | Informacje o licencjach, tekst OFL 1.1 oraz [pochodzenie fontów](../assets/fonts/README.md). Dwa pierwsze (`licenseFiles` w `scripts/build-config.js`) build publikuje w paczce; ich brak przerywa build. |
| `dist/` | generowane, ignorowane | Odtwarza je [`build`](#build). Nie edytuj; nie twórz plików `.min.css` ani `.min.js` w źródłach. |

Build składa strony i zmienia tylko referencje zasobów w kopiach HTML i Service Workera; `js/bootstrap.js` kopiuje bez zmian.

`js/features/icons.js` zawiera ścieżki siedmiu ikon Font Awesome Free z `assets/icons/svg-icon/` i wypełnia nimi elementy `<svg data-icon="...">`. Zachowaj informacje o licencji w obu miejscach.

### Zmiany obejmujące wiele plików

| Zmiana | Zaktualizuj |
| --- | --- |
| Nowa, usunięta lub przemianowana strona | `htmlPages` w `scripts/build-config.js`; `PAGE_CONTRACTS` i, dla ograniczonego wejścia JS, `REDUCED_ENTRY_PAGES` w `scripts/validate-dist.js`; `urls` w `.pa11yci`; `sitemap.xml` dla strony indeksowanej; nawigację w `partials/`; w razie potrzeby `sw.js`, `manifest.webmanifest` i `_redirects`. Brak strony w `.pa11yci` wykrywa [`qa:source`](#qasource). |
| Pozycje menu | `data/menu.json`, karty i JSON-LD `Menu` w `menu.html`, wyróżnione karty w `index.html`, `assets/docs/menu.pdf` (zgodność PDF sprawdzana ręcznie). |
| FAQ | Widoczna treść i JSON-LD `FAQPage` w `about.html`. |
| Wczesny skrypt motywu | `partials/theme-preload.html`, skrót w `_headers` ([zasady](#content-security-policy)) i zawartość precache; przy zmianie klucza `kp-theme` lub atrybutu `data-theme` także `js/features/theme.js`, `js/bootstrap.js`, style i rozpoznawanie skryptu (`htmlPartials`) w `scripts/build-config.js`. |
| Zawartość precache | `CACHE_VERSION` i `PRECACHE_FINGERPRINT` w `sw.js` ([procedura](#qadistintegrity)). Dotyczy także HTML precache'owanych stron, partiali, CSS, JS, danych menu i manifestu. |
| Pliki fontów | `@font-face` w `css/base/typography.css`, preload w szablonach, `assetEntries` w `scripts/build-config.js` oraz noty, tekst licencji i sumy kontrolne w `THIRD-PARTY-NOTICES.md`, `assets/fonts/OFL-1.1.txt` i `assets/fonts/README.md`. |
| Domena produkcyjna | Adresy w szablonach HTML, `sitemap.xml`, `robots.txt`, `PRODUCTION_ORIGIN` w `scripts/validate-dist.js`, nazwa hosta w `js/features/form.js`, `homepage` w `package.json` i README. |

## Nagłówki HTTP i cache

Kanonicznym źródłem jest [`_headers`](../_headers); build kopiuje plik do `dist/` bez zmian. Netlify dopasowuje reguły do adresu żądania, także przy przekierowaniach i odpowiedzi 404. Stosuje wszystkie pasujące reguły, a gdy nagłówek się powtarza, wygrywa ostatnia z nich w pliku. Wzorzec `/*.html` nie obejmuje `/` ani adresów bez rozszerzenia, dlatego wspólna polityka należy do `/*`, a wyjątki umieszczaj po niej.

### Content Security Policy

Punktem wyjścia jest `default-src 'none'`; każda dopuszczona kategoria ma własną dyrektywę:

| Dyrektywa | Dozwolone źródło i powód |
| --- | --- |
| `script-src` | `'self'` oraz dwa skróty SHA-256: wczesny skrypt motywu z `partials/theme-preload.html` (wszystkie strony) i przycisk ponowienia w `offline.html`. |
| `style-src`, `font-src`, `manifest-src`, `worker-src` | `'self'`: arkusz CSS, lokalne fonty, manifest i Service Worker. |
| `img-src` | `'self'` i `data:`: ikony lightboxa w CSS oraz obraz zastępczy menu i galerii. |
| `connect-src` | `'self'`: `data/menu.json` i żądania Service Workera. |
| `frame-src` | `https://www.google.com`: mapa na stronie kontaktowej. |
| `form-action`, `frame-ancestors` | `'self'`: natywny POST Netlify Forms i osadzanie wyłącznie w tej samej domenie, zgodnie z `X-Frame-Options`. |
| `object-src`, `base-uri` | `'none'`: projekt ich nie używa. |

Zgodność skrótów ze skryptami sprawdzają [`qa:source`](#qasource) i [`qa:dist:integrity`](#qadistintegrity), a więc także `npm run build`. Po zmianie skryptu inline, nawet samych wcięć w partialu lub wcięcia jego znacznika w szablonach, uruchom `npm run qa:source`, sprawdź zmianę skryptu, przenieś skrót z komunikatu `missing` do `script-src` i usuń skrót oznaczony jako `obsolete`. Kontrola nigdy nie zmienia `_headers`. Skróty dotyczą treści z końcami linii LF; przeglądarka normalizuje CRLF, więc buildy z Windows i CI mają te same wartości.

Kontrola wymaga dokładnie jednej polityki `Content-Security-Policy`, pod `/*`, z dyrektywą `script-src` i bez `script-src-elem`. Skrótu wymagają skrypty klasyczne, moduły, import maps i speculation rules; pomijane są skrypty z `src`, puste, zakomentowane i bloki danych.

Bloki JSON-LD nie wymagają skrótu. Zmiany stylu przez `element.style` są dozwolone, a atrybuty `style`, elementy `<style>` i atrybuty zdarzeń są blokowane. Nowy zasób zewnętrzny wymaga jawnego źródła we właściwej dyrektywie; nie dodawaj `'unsafe-inline'` ani `'unsafe-eval'`.

### Pozostałe nagłówki

- `Content-Type: application/manifest+json` dla `/manifest.webmanifest` zastępuje domyślne `application/octet-stream` Netlify. `dev`, `preview` i serwery QA wysyłają właściwy typ bez tej reguły.
- `Strict-Transport-Security` ma roczny `max-age` bez `includeSubDomains` i `preload`. Netlify dodaje te dyrektywy do własnej wartości domyślnej dla `netlify.app`; projekt nie składa takich deklaracji dla domeny.
- `Cross-Origin-Embedder-Policy` nie jest ustawiany: `require-corp` blokuje mapę Google, a projekt nie wymaga izolacji cross-origin.
- `ETag` i `Vary` pozostają po stronie Netlify. Wspólny, ręczny `ETag` powoduje odpowiedzi 304 także dla zmienionych plików.

### Cache HTTP

| Zasoby | `Cache-Control` |
| --- | --- |
| HTML (także `/` i adresy bez rozszerzenia), Service Worker, manifest, CSS, JS, JSON, `robots.txt`, `sitemap.xml` | `no-cache` |
| `assets/`: obrazy, fonty, ikony, PDF | `public, max-age=86400` |

Nazwy plików nie zawierają skrótu treści, dlatego nie używaj `immutable`; podmieniony plik w `assets/` może dotrzeć do przeglądarki z opóźnieniem do jednej doby. Taki sam okres dotyczy odpowiedzi 404 w `/assets/`. Netlify unieważnia własny cache CDN przy każdym wdrożeniu.

Cache HTTP jest niezależny od Cache Storage Service Workera, opisanego przy [`qa:dist:integrity`](#qadistintegrity). Zmiana samego `_headers` nie zmienia fingerprintu precache, a odpowiedzi zapisane wcześniej w Cache Storage zachowują dawne nagłówki do instalacji workera z nową `CACHE_VERSION`. Podczas instalacji worker pobiera precache z pominięciem cache HTTP przeglądarki (`cache: "reload"`): odpowiedź 304 z Netlify nie zawiera `Content-Type`, więc rewalidacja utrwaliłaby dawny typ. Pozostałe pliki z `assets/` worker zapisuje przy pierwszym użyciu przez cache HTTP, dlatego podmienionemu zasobowi nadaj nową nazwę.

### Ograniczenia weryfikacji

Kontrola skrótów CSP jest statyczna: porównuje pliki, ale nie uruchamia polityki w przeglądarce. `dev`, `preview` i serwery QA nie interpretują `_headers`, więc polecenia QA nie wykryją zasobu, atrybutu zdarzenia ani stylu zablokowanego przez CSP, ani nagłówków faktycznie wysyłanych przez Netlify. Po wdrożeniu sprawdź nagłówki odpowiedzi (np. `curl -I`) dla `/`, `/contact`, `/sw.js`, `/manifest.webmanifest` (`Content-Type: application/manifest+json`) i pliku z `/assets/` oraz konsolę przeglądarki na stronie kontaktowej.

## CI i ręczne wdrożenie

Workflow [CI](../.github/workflows/ci.yml) działa przy push do `main`, przy pull requeście do `main` i przez `workflow_dispatch`. Uruchamia jedno zadanie na `ubuntu-latest` z limitem 30 minut i uprawnieniem `contents: read`. Nowsze uruchomienie anuluje wcześniejsze w grupie o tej samej nazwie workflow, zdarzeniu i referencji Git.

Po pobraniu repozytorium bez zapisywania poświadczeń Git akcja `setup-node` odczytuje `engines.node` z [`package.json`](../package.json) i używa cache npm opartego na `package-lock.json`. Zadanie wykonuje kolejno `npm ci`, `npm run qa`, `npm run build` i `npm run qa:dist`. Kontrole obejmują ESLint, integralność źródeł i paczki, HTML, linki lokalne i audyt Pa11y dla źródeł i produkcji. Błąd zatrzymuje dalsze kroki. Publikacja na Netlify jest osobnym procesem.

Przed ręcznym wdrożeniem przez Netlify CLI wykonaj `npm run build` i publikuj wyłącznie `dist/`, w katalogu głównym domeny. Szablony źródłowe z markerami partiali nie są gotową witryną. Paczka zawiera `_headers` i `_redirects`; politykę nagłówków i jej utrzymanie opisuje sekcja [Nagłówki HTTP i cache](#nagłówki-http-i-cache). Dostawa Netlify Forms zależy od konfiguracji hostingu i nie jest potwierdzana przez lokalne kontrole. Kontekst publikacji opisuje sekcja [Wdrożenie](../README.md#wdrożenie).
