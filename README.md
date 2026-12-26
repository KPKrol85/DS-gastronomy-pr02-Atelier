# Atelier No.02

## PL

### Przegląd projektu

Atelier No.02 to demonstracyjna, wielostronicowa witryna fikcyjnej restauracji fine dining, opracowana przez KP_Code Digital Studio. Statyczne strony HTML są uzupełniane modułami JavaScript i wspólnym arkuszem CSS.

Projekt obejmuje stronę główną, informacje o restauracji, menu, galerię, kontakt, strony prawne oraz widoki offline, potwierdzenia formularza i 404. Nie zawiera systemu rezerwacji ani własnego backendu; formularz kontaktowy jest skonfigurowany do obsługi przez Netlify Forms. Menu, ceny, opinie i historia lokalu są przykładowe, natomiast telefon, e-mail, adres i mapa należą do autora projektu, KP_Code Digital Studio.

### Wersja online

[Witryna produkcyjna](https://ds-gastronomy-pr02-atelier.netlify.app/) jest publikowana ręcznie na Netlify przez właściciela projektu. Wdrożona wersja może być starsza niż bieżący stan repozytorium.

### Kluczowe funkcje

- Menu renderowane z `data/menu.json`, wyszukiwanie tekstowe i filtrowanie po tagach; statyczne karty pozostają dostępne bez JavaScript lub po nieudanym pobraniu danych.
- Galeria z grupowanym lightboxem, podpisami, licznikiem, nawigacją klawiaturą i gestami oraz trybem pełnoekranowym.
- Nawigacja z rozwijanymi sekcjami i mobilnym panelem z obsługą fokusa.
- Motywy jasny i ciemny, preferencja systemowa oraz lokalny zapis wyboru użytkownika.
- Formularz kontaktowy z natywnym POST, honeypotem, walidacją pól, komunikatem trwającej wysyłki i blokadą wysyłki bez połączenia. JavaScript nie symuluje udanej dostawy; rzeczywisty odbiór przez Netlify nie został sprawdzony.
- Komunikaty online/offline oraz informacja w stopce o fikcyjnej restauracji i demonstracyjnym projekcie KP_Code Digital Studio.

### Stack technologiczny

- **Interfejs:** HTML5, modułowy CSS, Vanilla JavaScript z ES Modules; lokalne fonty WOFF2.
- **Build:** Node.js i npm, PostCSS z `postcss-import` i `cssnano`, esbuild.
- **Obrazy:** Sharp i `fast-glob` do generowania wariantów AVIF, WebP i JPEG/PNG oraz kopiowania SVG.
- **Walidacja i development:** ESLint, html-validate, linkinator, pa11y-ci, http-server i lokalny runner Node.js.

### Architektura

Każda podstrona ma własny szablon HTML w katalogu głównym. Wspólny nagłówek, stopka i wczesny skrypt motywu istnieją wyłącznie w `partials/header.html`, `partials/footer.html` i `partials/theme-preload.html`; szablony wskazują je całowierszowymi znacznikami `<!-- partial:header -->`, `<!-- partial:footer -->` i `<!-- partial:theme-preload -->`. Funkcja `composeHtml()` w `scripts/build-config.js` wstawia partiale, zanim strona trafi do przeglądarki: serwer deweloperski w pamięci przy każdym żądaniu, a build przed zapisem do `dist/`. Przeglądarka zawsze otrzymuje więc kompletny statyczny dokument, także bez JavaScript.

Szablon ładuje jedno z dwóch wejść ES Modules oraz osobny bootstrap:

| Skrypt | Strony | Zakres |
| --- | --- | --- |
| `js/script.js` → `js/app/init.js` | `index`, `about`, `menu`, `gallery`, `contact`, `offline`, `thank-you` | Inicjalizatory wspólne, komunikaty o połączeniu i funkcje strony wybrane według `data-page` w `<body>`. |
| `js/core.js` | `cookies`, `privacy-policy`, `terms-of-use`, `404` | Wyłącznie inicjalizatory wspólne: ikony, linki i kotwice, nawigacja, reveal i przełącznik motywu. |
| `js/bootstrap.js` | wszystkie, poza bundle'ami | Synchronizacja koloru motywu i rejestracja Service Workera. |

Skrypt inline z `partials/theme-preload.html`, wstawiany w `<head>` każdej strony, ustawia motyw przed pierwszym renderowaniem: najpierw według zapisanego wyboru, potem atrybutu `data-theme` w `<html>`, a na końcu preferencji systemu. `css/style.css` importuje warstwy `base`, `layout`, `components` i `pages`; tokeny projektowe znajdują się w `css/base/tokens.css`. Źródłowy HTML ładuje zwykły CSS i wejścia ES Modules, a PostCSS i esbuild zapisują bundle `.min.css` i `.min.js` wyłącznie w `dist/`, gdzie build przekształca odwołania w złożonych kopiach HTML.

Podział na źródła i pliki generowane oraz kontrakty obejmujące wiele plików opisuje [referencja własności plików](docs/settings.md#file-ownership).

### Struktura projektu

```text
./
├── .github/workflows/ci.yml   # workflow CI: kontrole źródeł i paczki
├── index.html
├── about.html
├── menu.html
├── gallery.html
├── contact.html
├── cookies.html
├── privacy-policy.html
├── terms-of-use.html
├── offline.html
├── thank-you.html
├── 404.html
├── partials/                  # jedyne źródło wspólnego nagłówka, stopki i wczesnego skryptu motywu
│   ├── header.html
│   ├── footer.html
│   └── theme-preload.html
├── css/                       # wyłącznie źródła CSS
│   ├── style.css              # wejście importujące warstwy
│   └── base/, layout/, components/, pages/
├── js/                        # wyłącznie źródła JavaScript
│   ├── script.js              # pełne wejście
│   ├── core.js                # ograniczone wejście
│   ├── bootstrap.js           # kolor motywu i rejestracja Service Workera
│   └── app/, core/, features/
├── data/menu.json             # kanoniczne dane menu
├── assets/
│   ├── img-src/               # źródła obrazów i zapis ich pochodzenia
│   ├── img-optimized/         # wygenerowane warianty (śledzone w Git)
│   ├── fonts/                 # fonty WOFF2, licencja OFL 1.1 i opis pochodzenia
│   ├── icons/
│   └── docs/menu.pdf
├── scripts/
│   ├── build-config.js        # rejestr stron, partiali i plików paczki
│   ├── build-dist.js
│   ├── validate-dist.js
│   ├── dev-server.js
│   ├── qa-html.js
│   ├── qa-links.js
│   ├── qa-server.js
│   └── images/                # generator obrazów i rejestr rozmiarów responsywnych
├── docs/
│   ├── CHANGELOG.md           # zapis znaczących zmian
│   ├── settings.md            # referencja operacyjna i techniczna
│   └── archive/               # audits/, improvements/, plans/
├── dist/                      # wygenerowana paczka produkcyjna (ignorowana)
├── manifest.webmanifest
├── sw.js
├── robots.txt
├── sitemap.xml
├── _headers                   # nagłówki HTTP Netlify
├── _redirects                 # przekierowania Netlify i odpowiedź 404
├── .htmlvalidate.json
├── .pa11yci
├── eslint.config.mjs
├── postcss.config.js
├── package.json
├── package-lock.json
├── AGENTS.md                  # zasady pracy agentów w repozytorium
├── CLAUDE.md                  # odsyłacz do AGENTS.md
├── README.md
├── THIRD-PARTY-NOTICES.md     # informacje o licencjach fontów i ikon
└── LICENSE.md
```

### Instalacja

Wymagane są npm oraz Node.js w zakresie `^22.23.5` (od `22.23.5` do wersji poniżej `23.0.0`), zadeklarowanym w polu `engines` w `package.json` i używanym przez CI. Zweryfikowane środowisko: Node.js `22.23.5` i npm `10.9.9` na Windows x64; inne linie Node.js nie zostały zweryfikowane.

```bash
npm ci
```

`npm ci` pobiera również przeglądarkę Chrome dla audytów pa11y do `~/.cache/puppeteer` (na Windows ok. 0,7 GB po rozpakowaniu). Szczegółowy opis poleceń, ich wymagań i ograniczeń jest utrzymywany w [dokumentacji operacyjnej](docs/settings.md); wykonywalne definicje pozostają w `package.json` oraz wskazanych tam skryptach i konfiguracjach.

### Development lokalny

`npm run dev` serwuje źródła i składa strony z szablonów i partiali w pamięci; build produkcyjny nie jest potrzebny. Po zmianie szablonu, partiala, CSS lub JS odśwież stronę — serwer nie zapisuje plików ani nie obserwuje zmian. Szablon otwarty bezpośrednio z dysku nie zawiera nagłówka, stopki ani wczesnego skryptu motywu. Szczegóły tras i obsługi błędów opisuje [referencja dev](docs/settings.md#dev).

```bash
npm run dev
```

Serwis można otworzyć pod `http://127.0.0.1:5173`. Serwer wyłącza cache HTTP. Rejestracja Service Workera jest celowo pomijana na `localhost`, `127.0.0.1` i `::1`.

### Build produkcyjny

```bash
npm run build
npm run preview
```

Build odtwarza `dist/` ze złożonymi stronami, zasobami runtime, konfiguracją hostingu i produkcyjnymi CSS/JS, a następnie sprawdza kompletność wyniku. Preview wymaga wcześniejszego builda i udostępnia wyłącznie `dist/` na porcie 5173; zatrzymaj dev przed preview. Build nie generuje obrazów ani nie kopiuje `assets/img-src/`. Zoptymalizowane obrazy pozostają śledzone w Git; minifikowane CSS/JS i cały `dist/` są ignorowanym wynikiem builda. Etapy i zachowanie przy błędach opisuje [referencja builda](docs/settings.md#build).

Paczka zawiera `css/style.min.css`, `js/script-v2.min.js`, `js/core.min.js` i niezmieniony skrypt runtime `js/bootstrap.js`. Nie zawiera modułów źródłowych CSS/JS, szablonów, partiali ani narzędzi developerskich. Kanoniczne są szablony stron w katalogu głównym i partiale w `partials/`; osobne ręcznie edytowane wersje produkcyjne nie istnieją.

Po zmianie źródeł obrazów dostępny jest osobny workflow:

```bash
npm run images:build
```

Generator sprawdza źródła w `assets/img-src/`, tworzy komplet wariantów w katalogu tymczasowym i dopiero po jego weryfikacji zastępuje nim zawartość `assets/img-optimized/`. Błąd źródła, generacji lub podmiany nie usuwa poprzednich obrazów. Obsługiwane formaty, nazewnictwo, postępowanie po błędzie i skutki dla cache opisuje [referencja generatora](docs/settings.md#imagesbuild).

### Testy i walidacja

Skonfigurowane kontrole obejmują:

| Polecenie | Zakres |
| --- | --- |
| `npm run qa` | Pełne QA źródeł: lint, kontrakty, HTML, linki i dostępność; samo uruchamia serwer dev. |
| `npm run qa:dist` | QA istniejącego `dist/`: integralność, HTML, linki i dostępność; samo uruchamia preview. Najpierw uruchom build. |
| `npm run qa:links` | Lokalne linki i zasoby; wymaga działającego dev albo preview. |
| `npm run qa:a11y` | Audyt dostępności pa11y-ci według `.pa11yci`; wymaga działającego dev albo preview. |
| `npm run qa:links:external` | Opcjonalna kontrola także zewnętrznych linków na działającym serwerze. |

QA źródeł nie buduje produkcji; QA dist sprawdza przygotowaną paczkę i nie przebudowuje jej. Przed `npm run qa` lub `npm run qa:dist` zatrzymaj ręczny serwer, aby port 5173 był wolny. Bezpośrednie kontrole z tabeli wymagają natomiast działającego dev albo preview pod `http://127.0.0.1:5173`.

Do pojedynczych kontroli, które same uruchamiają serwer, używaj [`npm run qa:server`](docs/settings.md#qaserver) lub — po buildzie — [`npm run qa:dist:server`](docs/settings.md#qadistserver); port 5173 również musi być wolny. Referencja zawiera przykłady selektorów `--check=links` i `--check=a11y`; wybrana kontrola nie zastępuje pełnego QA. Znajdziesz tam również [opis diagnostyki HTML ze wskazaniem źródła](docs/settings.md#qahtml) oraz [zakres i ograniczenia scenariuszy dostępności](docs/settings.md#qaa11y). Są to skonfigurowane kontrole, nie potwierdzenie ich wykonania; automatyczny audyt nie potwierdza pełnej zgodności WCAG ani wszystkich stanów formularza.

### Ciągła integracja

Workflow GitHub Actions [CI](.github/workflows/ci.yml) uruchamia się przy push do `main`, przy pull requeście kierowanym do `main` oraz ręcznie przez `workflow_dispatch`. Nowsze uruchomienie anuluje wcześniejsze w tej samej grupie, wyznaczonej przez nazwę workflow, zdarzenie i referencję Git.

Jedno zadanie na `ubuntu-latest` używa Node.js według `engines.node` z `package.json` i wykonuje kolejno poniższe polecenia. Limit czasu, cache npm i zakres uprawnień opisuje [referencja CI](docs/settings.md#ci-and-manual-deployment).

1. `npm ci` — instalacja zależności z pliku lock.
2. `npm run qa` — ESLint, integralność źródeł, walidacja HTML, linki lokalne i dostępność.
3. `npm run build` — build paczki produkcyjnej.
4. `npm run qa:dist` — integralność paczki, walidacja HTML, linki lokalne i dostępność.

Workflow wyłącznie weryfikuje projekt i zbudowaną paczkę. Nie publikuje ani nie wdraża witryny; opisane niżej wdrożenie na Netlify pozostaje poza tym procesem.

### Wdrożenie

Repozytorium przygotowuje statyczną paczkę `dist/` oraz pliki `_headers` i `_redirects` w formacie Netlify. Reguły określają nagłówki bezpieczeństwa, cache HTTP, stałe przekierowania 301 z dawnych polskich adresów stron prawnych (`polityka-prywatnosci.html`, `regulamin.html`) i odpowiedź 404. Ścieżki manifestu, Service Workera i metadanych zakładają publikację w katalogu głównym domeny. Przed wdrożeniem wykonaj `npm run build`, a następnie opublikuj wyłącznie `dist/` ze złożonymi stronami, ręcznie przez Netlify CLI; szablony z katalogu głównego zawierają znaczniki partiali i nie są kompletnymi stronami. Zobacz też [wymagania operacyjne publikacji](docs/settings.md#ci-and-manual-deployment).

`_headers` stosuje do wszystkich adresów jedną politykę bezpieczeństwa z restrykcyjnym Content Security Policy. Strony, Service Worker, manifest, CSS, JS i dane mają `Cache-Control: no-cache`, a pliki w `assets/` — `public, max-age=86400`. Manifest ma jawny typ `application/manifest+json`. Lokalne serwery nie interpretują tego pliku, dlatego nagłówki trzeba sprawdzić po wdrożeniu. Uzasadnienie dyrektyw, utrzymanie skrótów CSP i ograniczenia opisuje [referencja nagłówków](docs/settings.md#http-headers-and-caching).

Formularz w `contact.html` ma oznaczenia Netlify Forms, ukryte pole `form-name`, honeypot i przekierowanie do `thank-you.html`. Obsługa zgłoszeń zależy od konfiguracji hostingu; lokalny serwer nie potwierdza ich dostawy. Pod adresem innym niż domena produkcyjna strona pokazuje dodatkowo bezpośredni kontakt do autora. Strona kontaktowa zawiera również osadzoną mapę Google Maps, jedyny zasób zewnętrzny dopuszczony przez CSP.

### Dostępność

Implementacja obejmuje semantyczne landmarki, skip linki, etykiety pól i widoczny fokus. Mobilna nawigacja i lightbox zarządzają fokusem oraz obsługują klawiaturę. Walidacja aktualizuje `aria-invalid`, a komunikaty stanu korzystają z regionów `aria-live`.

Animacje uwzględniają `prefers-reduced-motion`; moduł reveal pokazuje treść od razu także przy braku `IntersectionObserver`. Te mechanizmy i konfiguracja pa11y-ci nie stanowią potwierdzenia zgodności całego serwisu z WCAG.

### SEO

Każda strona zawiera tytuł, opis i autora (`KP_Code Digital Studio`). Osiem stron treściowych zawiera także linki canonical, metadane Open Graph i Twitter Cards oraz statyczny JSON-LD: wspólną encję `WebSite` z autorstwem KP_Code Digital Studio i powiązany z nią przez `isPartOf` typ strony (`WebPage`, `AboutPage`, `CollectionPage`, `ImageGallery` lub `ContactPage`), a poza stroną główną także `BreadcrumbList`. Strona O nas dodaje `FAQPage`, a menu — `Menu` bez ofert handlowych. Strony systemowe mają węższy zakres: `404.html` nie zawiera canonical, Open Graph, Twitter Cards ani JSON-LD; `offline.html` zawiera canonical i Open Graph, ale nie Twitter Cards ani JSON-LD; `thank-you.html` zawiera canonical, ale nie Open Graph, Twitter Cards ani JSON-LD. Osiem stron treściowych ma dyrektywę `index, follow` i tworzy pełną listę `sitemap.xml`; `404.html` i `thank-you.html` mają `noindex, follow`, a `offline.html` — `noindex, nofollow`. Zgodność tych zasad sprawdza [`qa:source`](docs/settings.md#qasource). Dane restauracji opisują fikcyjną markę demonstracyjną; obecność metadanych nie potwierdza indeksacji ani pozycji w wyszukiwarkach.

### PWA i obsługa offline

`manifest.webmanifest` definiuje widok `standalone`, `start_url` i `scope` ustawione na `/`, ikony 192/512 px, zrzuty ekranu oraz skróty do menu, galerii i kontaktu. Źródłem Service Workera jest ręcznie utrzymywany `sw.js` z odwołaniami źródłowymi; build przekształca wyłącznie ścieżki CSS/JS w jego kopii w `dist/`.

Precache obejmuje siedem stron treściowych, `offline.html`, arkusz CSS, oba bundle JS, bootstrap, dane menu, manifest, ikony 16/32/192/512 px i jeden wariant obrazu hero. `contact.html`, `thank-you.html` i `404.html` nie są precache'owane; strona kontaktowa jest dostępna offline dopiero po wcześniejszym otwarciu. Fonty i pozostałe obrazy trafiają do cache przy pierwszym użyciu.

Nazwa cache workera ma postać `atelierno02-v${CACHE_VERSION}`, gdzie `CACHE_VERSION` jest utrzymywane w `sw.js`. Nawigacja korzysta z sieci, następnie zapisanej strony lub `offline.html`, a pozostałe żądania GET najpierw z cache. Podczas instalacji worker pobiera precache z pominięciem cache HTTP, a podczas aktywacji usuwa cache o innych nazwach. Cache Storage działa niezależnie od nagłówków `Cache-Control`.

Obsługa offline zależy od udanej rejestracji, instalacji i dostępnych zasobów cache; żądania POST formularza nie są obsługiwane przez worker. W lokalnym Chrome sprawdzono instalację produkcyjnego workera w wersji 1.25, wszystkie 21 wpisów precache, migrację z cache 1.24, zapisane strony i favicony offline oraz fallback nawigacji. Instalowalności PWA ani wdrożonej witryny nie zweryfikowano.

### Wydajność

Skonfigurowano minifikację CSS i bundling/minifikację JS. Obrazy korzystają z `picture`, `srcset`, AVIF/WebP, wymiarów i selektywnego `loading="lazy"`. Osiem stron treściowych preloaduje dwa fonty, a strona główna także obraz hero; deklaracje fontów używają `font-display: swap`. Nie podano wyników Lighthouse ani Core Web Vitals.

### Dane i trwałość stanu

`data/menu.json` zawiera statyczne pozycje menu, kategorie, opisy, ceny, tagi i warianty obrazów. Stan wyszukiwania i filtrów jest utrzymywany w pamięci strony.

`localStorage` przechowuje motyw pod `kp-theme`. Dostęp do storage jest zabezpieczony `try/catch`. Cache Storage przechowuje zasoby witryny; projekt nie implementuje kont ani synchronizacji między urządzeniami.

### Utrzymanie projektu

- Edytuj źródła CSS i moduły JS; przed preview lub wydaniem uruchom `npm run build`; nie poprawiaj ręcznie plików `.min.css` i `.min.js`.
- Wspólny nagłówek, stopkę i wczesny skrypt motywu edytuj wyłącznie w `partials/header.html`, `partials/footer.html` i `partials/theme-preload.html`. Każdy szablon strony zawiera dokładnie jeden znacznik `<!-- partial:header -->`, jeden `<!-- partial:footer -->` i, w `<head>` przed `js/bootstrap.js`, jeden `<!-- partial:theme-preload -->`; brakujący, powtórzony lub nieznany znacznik oraz wklejona kopia wspólnego bloku przerywają QA i build. Lokalne ścieżki w partialach oraz w `404.html` i `offline.html` zapisuj od `/`, ponieważ obie strony są serwowane pod dowolnym adresem; ścieżkę względną odrzuca QA.
- Pozycje menu utrzymuj w `data/menu.json` razem ze statycznymi kartami, danymi strukturalnymi i plikiem `assets/docs/menu.pdf`. QA nie sprawdza zgodności PDF, więc po zmianie menu porównaj go ręcznie.
- Każda strona z `htmlPages` w `scripts/build-config.js` musi mieć w `.pa11yci` audyt bazowy, czyli zwykły adres bez parametrów i akcji. Brak takiego wpisu, adres niezarejestrowanej strony lub innego serwera oraz błędny wpis przerywają `npm run qa` i `npm run build`. To kontrola konfiguracji, a nie wynik audytu dostępności; [zasady](docs/settings.md#qasource) opisuje referencja operacyjna.
- Przed dodaniem strony, zmianą danych menu, domeny, obrazów lub zasobów precache skorzystaj z [listy zmian obejmujących wiele plików](docs/settings.md#changes-that-span-several-files).
- Po zmianach zasobów cache aktualizuj `CACHE_VERSION` w `sw.js`. Wydanie zmieniające zawartość precache wymaga także nowego `PRECACHE_FINGERPRINT`; build odrzuca niezgodny fingerprint. [Sposób obliczania, postępowanie przy błędzie i ograniczenia kontroli](docs/settings.md#qadistintegrity) są opisane w referencji operacyjnej.
- Po zmianie skryptu inline w `partials/theme-preload.html` lub `offline.html` zaktualizuj jego skrót SHA-256 w `_headers`; brakujący lub zbędny skrót odrzucają `npm run qa` i `npm run build`, podając oczekiwaną wartość. To kontrola statyczna: działanie CSP w przeglądarce i nagłówki trzeba sprawdzić po wdrożeniu. [Zasady i ograniczenia](docs/settings.md#content-security-policy) opisuje referencja operacyjna.
- Wymuszone wersje zależności w `package.json` (`overrides`) i warunki ich usunięcia opisuje [referencja zależności](docs/settings.md#dependencies).

### Dokumentacja

| Dokument | Rola |
| --- | --- |
| [README.md](README.md) | Dwujęzyczny przegląd projektu, architektury i podstawowych instrukcji. |
| [docs/settings.md](docs/settings.md) | Szczegóły poleceń, własności plików, zależności, nagłówków HTTP, CI i wdrożenia. |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Znaczące ukończone zmiany i zasady ich zapisu. |
| [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) | Informacje o licencjach fontów i ikon, publikowane z paczką produkcyjną. |
| [assets/fonts/README.md](assets/fonts/README.md) | Wykaz, metadane i pochodzenie plików fontów (po angielsku). |
| [AGENTS.md](AGENTS.md) | Zasady pracy agentów oraz cyklu życia planów, audytów i raportów. |
| [docs/archive/](docs/archive/) | Zamknięte [audyty](docs/archive/audits/), [plany](docs/archive/plans/) i [raporty usprawnień](docs/archive/improvements/). Mają charakter historyczny i mogą wskazywać dawne ścieżki. |

### Licencja

Atelier No.02 jest projektem własnościowym objętym [Własnościową Licencją Projektu KP_CODE, wersja 1.0](LICENSE.md), z prawami zastrzeżonymi przez Kamila Króla — KP_Code. Publiczne udostępnienie nie oznacza licencji open source. Materiały podmiotów trzecich podlegają własnym warunkom.

### Atrybucje

Fonty Montserrat i Playfair Display są objęte licencją [SIL Open Font License 1.1](assets/fonts/OFL-1.1.txt). Build publikuje jej tekst i [informacje o materiałach podmiotów trzecich](THIRD-PARTY-NOTICES.md) razem z fontami; [opis pochodzenia](assets/fonts/README.md) obejmuje także pliki pozostające poza paczką.

Siedem ikon SVG w `assets/icons/svg-icon/` zawiera informacje o Font Awesome Free 7.1.0, m.in. [ikona GitHub](assets/icons/svg-icon/github-icon.svg). Zachowaj zawarte w plikach informacje o autorstwie i licencji. Ikony przełącznika motywu w `partials/header.html` pochodzą z Lucide 1.96.0 (licencje ISC i MIT); ich noty zawiera [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## EN

### Project Overview

Atelier No.02 is a multi-page demonstration website for a fictional fine dining restaurant, developed by KP_Code Digital Studio. Static HTML pages are enhanced with JavaScript modules and a shared CSS stylesheet.

The project includes a homepage, restaurant information, menu, gallery, contact, legal pages, and offline, form confirmation and 404 views. It has no booking system or custom backend; the contact form is configured for Netlify Forms handling. The menu, prices, reviews and restaurant history are sample content, while the phone number, email, address and map belong to the project author, KP_Code Digital Studio.

### Live Version

[The production website](https://ds-gastronomy-pr02-atelier.netlify.app/) is published manually to Netlify by the project owner. The deployed version may be older than the current state of the repository.

### Key Features

- Menu rendered from `data/menu.json`, text search and tag filters; static cards remain available without JavaScript or when data fetching fails.
- Gallery with grouped lightboxes, captions, counters, keyboard and gesture navigation, and fullscreen mode.
- Navigation with dropdown sections and a mobile panel with focus handling.
- Light and dark themes, system preference support and browser-local persistence of the user's choice.
- Contact form with native POST, a honeypot, field validation, submission progress feedback and blocked submission without a connection. JavaScript does not simulate successful delivery; actual Netlify receipt has not been checked.
- Online/offline notices and a footer notice identifying the fictional restaurant and the KP_Code Digital Studio demonstration project.

### Tech Stack

- **Interface:** HTML5, modular CSS, Vanilla JavaScript with ES Modules; local WOFF2 fonts.
- **Build:** Node.js and npm, PostCSS with `postcss-import` and `cssnano`, esbuild.
- **Images:** Sharp and `fast-glob` for AVIF, WebP and JPEG/PNG generation and SVG copying.
- **Validation and development:** ESLint, html-validate, linkinator, pa11y-ci, http-server and a local Node.js runner.

### Architecture

Each page has its own HTML template at the repository root. The shared header, footer and early theme script exist only in `partials/header.html`, `partials/footer.html` and `partials/theme-preload.html`; templates reference them with the whole-line markers `<!-- partial:header -->`, `<!-- partial:footer -->` and `<!-- partial:theme-preload -->`. `composeHtml()` in `scripts/build-config.js` inserts the partials before a page reaches the browser: the development server does so in memory on every request, the build before writing `dist/`. The browser therefore always receives a complete static document, including without JavaScript.

A template loads one of two ES Module entries and a separate bootstrap script:

| Script | Pages | Scope |
| --- | --- | --- |
| `js/script.js` → `js/app/init.js` | `index`, `about`, `menu`, `gallery`, `contact`, `offline`, `thank-you` | Common initializers, connection notices and page features selected by `data-page` on `<body>`. |
| `js/core.js` | `cookies`, `privacy-policy`, `terms-of-use`, `404` | Common initializers only: icons, links and anchors, navigation, reveal and the theme toggle. |
| `js/bootstrap.js` | all, outside the bundles | Theme color synchronization and Service Worker registration. |

The inline script from `partials/theme-preload.html`, composed into the `<head>` of every page, sets the theme before first render: from the stored choice, then the `data-theme` attribute on `<html>`, then the system preference. `css/style.css` imports the `base`, `layout`, `components` and `pages` layers; design tokens are in `css/base/tokens.css`. Source HTML loads ordinary CSS and ES Module entry points, while PostCSS and esbuild write `.min.css` and `.min.js` bundles only into `dist/`, where the build transforms references in the composed HTML copies.

The [file ownership reference](docs/settings.md#file-ownership) describes the split between sources and generated files and the contracts that span several files.

### Project Structure

```text
./
├── .github/workflows/ci.yml   # CI workflow: source and package checks
├── index.html
├── about.html
├── menu.html
├── gallery.html
├── contact.html
├── cookies.html
├── privacy-policy.html
├── terms-of-use.html
├── offline.html
├── thank-you.html
├── 404.html
├── partials/                  # sole source of the shared header, footer and early theme script
│   ├── header.html
│   ├── footer.html
│   └── theme-preload.html
├── css/                       # CSS sources only
│   ├── style.css              # entry importing the layers
│   └── base/, layout/, components/, pages/
├── js/                        # JavaScript sources only
│   ├── script.js              # full entry
│   ├── core.js                # reduced entry
│   ├── bootstrap.js           # theme color and Service Worker registration
│   └── app/, core/, features/
├── data/menu.json             # canonical menu data
├── assets/
│   ├── img-src/               # image sources and their provenance record
│   ├── img-optimized/         # generated variants (tracked in Git)
│   ├── fonts/                 # WOFF2 fonts, OFL 1.1 license and provenance record
│   ├── icons/
│   └── docs/menu.pdf
├── scripts/
│   ├── build-config.js        # registry of pages, partials and package files
│   ├── build-dist.js
│   ├── validate-dist.js
│   ├── dev-server.js
│   ├── qa-html.js
│   ├── qa-links.js
│   ├── qa-server.js
│   └── images/                # image generator and responsive size registry
├── docs/
│   ├── CHANGELOG.md           # record of significant changes
│   ├── settings.md            # operational and technical reference
│   └── archive/               # audits/, improvements/, plans/
├── dist/                      # generated production package (ignored)
├── manifest.webmanifest
├── sw.js
├── robots.txt
├── sitemap.xml
├── _headers                   # Netlify HTTP headers
├── _redirects                 # Netlify redirects and the 404 response
├── .htmlvalidate.json
├── .pa11yci
├── eslint.config.mjs
├── postcss.config.js
├── package.json
├── package-lock.json
├── AGENTS.md                  # repository rules for coding agents
├── CLAUDE.md                  # pointer to AGENTS.md
├── README.md
├── THIRD-PARTY-NOTICES.md     # font and icon licensing notices
└── LICENSE.md
```

### Installation

npm and Node.js in the `^22.23.5` range (from `22.23.5` up to, but excluding, `23.0.0`) are required; the range is declared in the `engines` field of `package.json` and used by CI. Verified environment: Node.js `22.23.5` and npm `10.9.9` on Windows x64; other Node.js release lines have not been verified.

```bash
npm ci
```

`npm ci` also downloads the Chrome browser used by the pa11y audits into `~/.cache/puppeteer` (about 0.7 GB unpacked on Windows). Detailed command behavior, prerequisites and limitations are maintained in the [operational reference](docs/settings.md); executable definitions remain in `package.json` and the scripts and configuration it references.

### Local Development

`npm run dev` serves sources and composes pages from templates and partials in memory; no production build is needed. Reload the page after changing a template, partial, CSS or JS — the server writes no files and does not watch for changes. A template opened directly from disk has no header, footer or early theme script. Route and error-handling details are in the [dev reference](docs/settings.md#dev).

```bash
npm run dev
```

Open the website at `http://127.0.0.1:5173`. The server disables HTTP caching. Service Worker registration is deliberately skipped on `localhost`, `127.0.0.1` and `::1`.

### Production Build

```bash
npm run build
npm run preview
```

Build recreates `dist/` with composed pages, runtime assets, hosting configuration and production CSS/JS, then checks output integrity. Preview requires a prior build and serves only `dist/` on port 5173; stop dev before preview. Build does not generate images or copy `assets/img-src/`. Optimized images remain tracked in Git; minified CSS/JS and the entire `dist/` are ignored build output. Stages and failure behavior are described in the [build reference](docs/settings.md#build).

The package includes `css/style.min.css`, `js/script-v2.min.js`, `js/core.min.js` and the unchanged runtime script `js/bootstrap.js`. It excludes CSS/JS source modules, templates, partials and development tools. The root page templates and `partials/` are canonical; no separate manually edited production pages are maintained.

A separate workflow is available after changing image sources:

```bash
npm run images:build
```

The generator validates the sources in `assets/img-src/`, creates the complete set of variants in a temporary directory and replaces the contents of `assets/img-optimized/` only after verifying it. A source, generation or replacement error does not delete the previous images. The [generator reference](docs/settings.md#imagesbuild) covers supported formats, naming, failure handling and the effect on the cache.

### Testing and Validation

Configured checks include:

| Command | Scope |
| --- | --- |
| `npm run qa` | Full source QA: lint, contracts, HTML, links and accessibility; starts its own dev server. |
| `npm run qa:dist` | QA of existing `dist/`: integrity, HTML, links and accessibility; starts its own preview server. Run build first. |
| `npm run qa:links` | Local links and resources; requires a running dev or preview server. |
| `npm run qa:a11y` | pa11y-ci accessibility audit configured in `.pa11yci`; requires a running dev or preview server. |
| `npm run qa:links:external` | Optional external link checking against a running server. |

Source QA does not build production; dist QA checks the prepared package without rebuilding it. Stop any manual server before `npm run qa` or `npm run qa:dist` so port 5173 is free. The direct checks in the table instead require dev or preview running at `http://127.0.0.1:5173`.

For individual checks that manage their own server, use [`npm run qa:server`](docs/settings.md#qaserver) or — after building — [`npm run qa:dist:server`](docs/settings.md#qadistserver); port 5173 must also be free. The reference includes `--check=links` and `--check=a11y` examples; a selected check does not replace full QA. It also documents [HTML diagnostics with source locations](docs/settings.md#qahtml) and [accessibility scenarios and their limitations](docs/settings.md#qaa11y). These are configured checks, not evidence that they have run; automated auditing does not establish full WCAG compliance or cover every form state.

### Continuous Integration

The GitHub Actions [CI workflow](.github/workflows/ci.yml) runs on pushes to `main`, on pull requests targeting `main`, and manually through `workflow_dispatch`. A newer run cancels an earlier run in the same group, defined by the workflow name, event and Git ref.

One job on `ubuntu-latest` uses Node.js according to `engines.node` in `package.json` and runs the following commands in order. The [CI reference](docs/settings.md#ci-and-manual-deployment) covers the timeout, npm cache and permissions.

1. `npm ci` — install locked dependencies.
2. `npm run qa` — ESLint, source integrity, HTML validation, local link checks and accessibility audits.
3. `npm run build` — production package build.
4. `npm run qa:dist` — package integrity, HTML validation, local link checks and accessibility audits.

The workflow only validates the project and the built package. It does not publish or deploy the website; the Netlify deployment described below remains outside this process.

### Deployment

The repository prepares a static `dist/` package and `_headers` and `_redirects` files in Netlify format. Rules define security headers, HTTP caching, permanent 301 redirects from the former Polish legal-page URLs (`polityka-prywatnosci.html`, `regulamin.html`) and the 404 response. Manifest, Service Worker and metadata paths assume deployment at the domain root. Before deployment, run `npm run build`, then publish only `dist/`, which holds the composed pages, manually through Netlify CLI; the root templates carry partial markers and are not complete pages. See also the [operational deployment requirements](docs/settings.md#ci-and-manual-deployment).

`_headers` applies one security policy with a restrictive Content Security Policy to every route. Pages, the Service Worker, manifest, CSS, JS and data use `Cache-Control: no-cache`, while files in `assets/` use `public, max-age=86400`. The manifest has an explicit `application/manifest+json` type. Local servers do not interpret this file, so headers must be checked after deployment. The [header reference](docs/settings.md#http-headers-and-caching) covers directive rationale, CSP hash maintenance and limitations.

The form in `contact.html` has Netlify Forms attributes, a hidden `form-name` field, a honeypot and a redirect to `thank-you.html`. Submission handling depends on hosting configuration; the local server does not confirm delivery. On any host other than the production domain, the page also shows the author's direct contact details. The contact page also embeds a Google Maps iframe, the only external resource the CSP allows.

### Accessibility

The implementation includes semantic landmarks, skip links, field labels and visible focus states. Mobile navigation and lightboxes manage focus and keyboard interaction. Validation updates `aria-invalid`, and status messages use `aria-live` regions.

Animations account for `prefers-reduced-motion`; the reveal module also exposes content immediately when `IntersectionObserver` is unavailable. These mechanisms and the pa11y-ci configuration do not confirm WCAG compliance across the website.

### SEO

Every page includes a title, description and author (`KP_Code Digital Studio`). The eight content pages also include canonical links, Open Graph and Twitter Cards metadata, and static JSON-LD: a shared `WebSite` entity attributed to KP_Code Digital Studio and a page type linked to it through `isPartOf` (`WebPage`, `AboutPage`, `CollectionPage`, `ImageGallery` or `ContactPage`), plus `BreadcrumbList` on every page except the homepage. The About page adds `FAQPage`, and the menu page adds `Menu` without commercial offers. System pages have narrower coverage: `404.html` has no canonical, Open Graph, Twitter Cards or JSON-LD; `offline.html` has canonical and Open Graph, but no Twitter Cards or JSON-LD; `thank-you.html` has canonical, but no Open Graph, Twitter Cards or JSON-LD. The eight content pages use `index, follow` and form the complete `sitemap.xml` list; `404.html` and `thank-you.html` use `noindex, follow`, and `offline.html` uses `noindex, nofollow`. [`qa:source`](docs/settings.md#qasource) checks these rules. Restaurant data describes a fictional demonstration brand; metadata does not confirm indexing or search rankings.

### PWA and Offline Support

`manifest.webmanifest` defines `standalone` display, `start_url` and `scope` set to `/`, 192/512 px icons, screenshots and menu, gallery and contact shortcuts. The Service Worker source is the manually maintained `sw.js` with source references; the build transforms only CSS/JS paths in its `dist/` copy.

Precache covers seven content pages, `offline.html`, the CSS stylesheet, both JS bundles, bootstrap, menu data, the manifest, 16/32/192/512 px icons and one hero image variant. `contact.html`, `thank-you.html` and `404.html` are not precached; the contact page is available offline only after an earlier visit. Fonts and other images enter the cache on first use.

The worker's cache name follows `atelierno02-v${CACHE_VERSION}`, with `CACHE_VERSION` maintained in `sw.js`. Navigation tries the network, then a saved page or `offline.html`, while other GET requests try the cache first. During installation, the worker fetches the precache past the HTTP cache; during activation, it removes caches with other names. Cache Storage works independently of the `Cache-Control` headers.

Offline support depends on successful registration, installation and available cached resources; form POST requests are not handled by the worker. Local Chrome tests verified installation of the production worker at version 1.25, all 21 precache entries, migration from the 1.24 cache, saved pages and favicons offline, and the navigation fallback. PWA installability and the deployed website were not verified.

### Performance

CSS minification and JS bundling/minification are configured. Images use `picture`, `srcset`, AVIF/WebP, dimensions and selective `loading="lazy"`. The eight content pages preload two fonts, and the homepage also preloads the hero image; font declarations use `font-display: swap`. No Lighthouse or Core Web Vitals results are reported.

### Data and State Persistence

`data/menu.json` contains static menu items, categories, descriptions, prices, tags and image variants. Search and filter state is kept in page memory.

`localStorage` stores the theme under `kp-theme`. Storage access is guarded with `try/catch`. Cache Storage holds website resources; the project does not implement accounts or synchronization across devices.

### Project Maintenance

- Edit CSS sources and JS modules; run `npm run build` before preview or release; do not manually patch `.min.css` and `.min.js` files.
- Edit the shared header, footer and early theme script only in `partials/header.html`, `partials/footer.html` and `partials/theme-preload.html`. Every page template contains exactly one `<!-- partial:header -->`, one `<!-- partial:footer -->` and, in `<head>` before `js/bootstrap.js`, one `<!-- partial:theme-preload -->` marker; a missing, repeated or unknown marker and a pasted copy of a shared block stop QA and the build. Start local paths in the partials, `404.html` and `offline.html` with `/`, because both pages are served at any requested address; QA rejects a relative path.
- Maintain menu items in `data/menu.json` together with the static cards, structured data and `assets/docs/menu.pdf`. QA does not check the PDF for consistency, so compare it manually after a menu change.
- Every page in `htmlPages` in `scripts/build-config.js` needs a baseline audit in `.pa11yci`: its plain address without a query or actions. A missing entry, an address of an unregistered page or another server, and a malformed entry stop `npm run qa` and `npm run build`. This checks the configuration, not the outcome of an accessibility audit; the operational reference describes the [rules](docs/settings.md#qasource).
- Before adding a page or changing menu data, the domain, images or precached resources, use the [list of changes that span several files](docs/settings.md#changes-that-span-several-files).
- Update `CACHE_VERSION` in `sw.js` when cached resources change. A release that changes precached content also needs a new `PRECACHE_FINGERPRINT`; the build rejects a mismatched fingerprint. The operational reference describes [calculation, failure handling and check limitations](docs/settings.md#qadistintegrity).
- After changing the inline script in `partials/theme-preload.html` or `offline.html`, update its SHA-256 hash in `_headers`; `npm run qa` and `npm run build` reject a missing or obsolete hash and report the expected value. This is a static check: browser CSP enforcement and response headers must be verified after deployment. The operational reference describes the [rules and limitations](docs/settings.md#content-security-policy).
- The [dependency reference](docs/settings.md#dependencies) describes the version `overrides` in `package.json` and when to remove them.

### Documentation

| Document | Role |
| --- | --- |
| [README.md](README.md) | Bilingual overview of the project, its architecture and basic instructions. |
| [docs/settings.md](docs/settings.md) | Details of commands, file ownership, dependencies, HTTP headers, CI and deployment. |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Significant completed changes and the entry policy. |
| [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) | Font and icon licensing notices published with the production package (in Polish). |
| [assets/fonts/README.md](assets/fonts/README.md) | Inventory, metadata and provenance of the font files. |
| [AGENTS.md](AGENTS.md) | Rules for coding agents and the lifecycle of plans, audits and reports. |
| [docs/archive/](docs/archive/) | Closed [audits](docs/archive/audits/), [plans](docs/archive/plans/) and [improvement reports](docs/archive/improvements/). They are historical and may name former paths. |

### License

Atelier No.02 is a proprietary project governed by the [KP_CODE Proprietary Project License, version 1.0](LICENSE.md), with rights reserved by Kamil Król — KP_Code. Public availability does not grant an open source license. Third-party materials remain subject to their own terms.

### Attributions

The Montserrat and Playfair Display fonts are licensed under the [SIL Open Font License 1.1](assets/fonts/OFL-1.1.txt). The build publishes its text and the [third-party notices](THIRD-PARTY-NOTICES.md) with the fonts; the [provenance record](assets/fonts/README.md) also covers files kept outside the package.

Seven SVG icons in `assets/icons/svg-icon/` contain Font Awesome Free 7.1.0 notices, including the [GitHub icon](assets/icons/svg-icon/github-icon.svg). Preserve the attribution and license information included in these files. The theme toggle icons in `partials/header.html` come from Lucide 1.96.0 (ISC and MIT licenses); their notices are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
