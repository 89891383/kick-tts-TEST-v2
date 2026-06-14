# Polish Kick TTS — overlay + mini-backend (Vercel)

Overlay Text-to-Speech dla polskiego czatu Kick.com. Działa jako Browser
Source w OBS/Streamlabs, jako Web Overlay w **IRL Pro**, oraz jako dodatkowy
widget w **StreamElements**.

## Co się zmieniło względem oryginalnej wersji i dlaczego

Główny problem: oryginalny plik działał w OBS, ale nie działał (lub działał
niestabilnie) w aplikacjach mobilnych typu IRL Pro. Przyczyny i poprawki:

1. **`corsproxy.io` jako proxy do Google Translate TTS**
   `corsproxy.io` w darmowej wersji działa tylko dla konkretnej listy
   "wolnych originów" (localhost, CodePen, JSFiddle, GitHub Pages, Replit
   itp.). Domena z Twojego własnego wdrożenia na Vercelu **nie jest** na tej
   liście, więc głos "Google Polish" może w ogóle nie grać albo grać losowo
   (rate-limit).
   → **Poprawka:** dodano własny endpoint `/api/google-tts`, który robi to
   samo po stronie serwera (Vercel Serverless Function). Nie ma już żadnego
   zewnętrznego proxy CORS.

2. **`fetch()` do `kick.com/api/...` w webview mobilnym**
   Niektóre webview (w tym te używane przez aplikacje IRL) mają bardziej
   restrykcyjne zasady CORS/sieciowe niż przeglądarka na komputerze albo CEF
   w OBS, co może powodować, że overlay nigdy nie pobierze ID czatu i w
   ogóle się nie połączy.
   → **Poprawka:** dodano `/api/kick-channel` i `/api/kick-follow` —
   overlay zapytuje teraz Twoją własną domenę, a ta po stronie serwera
   odpytuje Kick (serwer-serwer = brak CORS).

3. **Blokada autoodtwarzania audio na telefonach**
   Wiele aplikacji mobilnych blokuje odtwarzanie dźwięku z `<audio>`, dopóki
   nie wystąpi jedna interakcja użytkownika (dotyk/klik).
   → **Poprawka:** overlay nasłuchuje na pierwszy dotyk/klik/klawisz i
   "odblokowuje" audio. W OBS taki event po prostu nigdy się nie zdarzy i
   nic to nie zmienia — ale jeśli na telefonie dźwięk nie gra od razu,
   **dotknij raz ekran** po starcie streamu.

4. **Głos "Adam" (Microsoft / Web Speech API)**
   Ten głos korzysta z wbudowanego silnika TTS systemu/przeglądarki. W OBS
   (silnik CEF) i w większości aplikacji mobilnych **nie ma zarejestrowanych
   głosów** — wcześniej taka wiadomość mogła zawiesić kolejkę w nieskończoność
   czekając na zdarzenie, które nigdy nie nadejdzie.
   → **Poprawka:** jeśli głosy Web Speech API są niedostępne, wiadomość jest
   pomijana (z logiem w trybie debug), a kolejka idzie dalej. Na telefonie/IRL
   Pro polecane są głosy **Oddcast**, **Google** lub **StreamElements**.

5. **Brak widoczności błędów na telefonie**
   Na telefonie nie masz łatwego dostępu do konsoli przeglądarki.
   → **Poprawka:** dodano parametr `&debug=on`, który wyświetla mały panel z
   logami na dole overlayu (połączenie WS, kolejka, błędy audio).

6. **Większa odporność na rozłączenia**
   WebSocket teraz reconnectuje z narastającym opóźnieniem (5s, 10s, ... do
   30s) zamiast sztywnych 5s, a każdy fragment audio ma 20s "bezpiecznika" —
   jeśli coś się nie odtworzy, kolejka i tak idzie dalej.

## Struktura projektu

```
.
├── index.html              ← overlay + generator linku (front-end)
└── api/
    ├── kick-channel.js      ← proxy: dane kanału Kick (chatroom id)
    ├── kick-follow.js        ← proxy: sprawdzanie obserwujących
    └── google-tts.js          ← proxy: audio z Google Translate TTS
```

## Wdrożenie na GitHub + Vercel

1. **Stwórz repozytorium na GitHub** i wgraj do niego całą zawartość tego
   folderu (`index.html` oraz folder `api/`).

   ```bash
   git init
   git add .
   git commit -m "Polish Kick TTS overlay"
   git branch -M main
   git remote add origin https://github.com/TWOJ_NICK/polish-kick-tts.git
   git push -u origin main
   ```

2. **Wejdź na [vercel.com](https://vercel.com)**, zaloguj się przez GitHub.

3. Kliknij **"Add New" → "Project"**, wybierz repozytorium `polish-kick-tts`.

4. Vercel wykryje to jako prosty projekt statyczny + Serverless Functions
   (folder `api/`) — **nie trzeba nic zmieniać** w ustawieniach build (Framework
   Preset: "Other" jest ok, Build Command: brak / `Output Directory`: `.`).

5. Kliknij **Deploy**. Po chwili dostaniesz adres typu:
   `https://polish-kick-tts-twoj-nick.vercel.app`

6. Otwórz ten adres w przeglądarce — powinien pokazać się generator linku
   (dokumentacja). Wygeneruj swój link TTS, podając nazwę kanału Kick.

Każdy `git push` na `main` automatycznie aktualizuje wdrożenie na Vercel.

## Jak dodać overlay w różnych miejscach

### OBS Studio / Streamlabs
`Źródła` → `+` → `Browser` (Przeglądarka) → wklej wygenerowany link → ustaw
wymiary np. 800x600 (overlay jest i tak niewidoczny, dźwięk leci przez OBS).

### IRL Pro (Android)
`Ustawienia` (ikona koła zębatego) → `Overlays` → `Web Overlays` →
`New web overlay` → wklej wygenerowany link.

Jeśli po starcie streamu nie słychać dźwięku:
- dotknij raz ekran telefonu (odblokowanie audio),
- sprawdź czy w IRL Pro overlay nie jest "Muted",
- dodaj do linku `&debug=on` i sprawdź, czy w lewym dolnym rogu pojawiają się
  logi (np. "WebSocket połączony", "Połączono z czatem Kick").

### StreamElements
StreamElements nie ma natywnego "Browser Source" wewnątrz swojego edytora
overlayów w taki sposób jak OBS — najprościej jest:
- dodać ten link jako **zwykły Browser Source w OBS**, razem z resztą
  overlayów StreamElements (overlay SE też jest dodawany jako jeden
  Browser Source) — obie warstwy będą się nakładać i działać niezależnie, lub
- jeśli chcesz mieć to "w" overlayu SE, sprawdź w edytorze SE opcję
  dodania widgetu typu **Custom/Static** i wklej tam link jako adres iframe
  (dostępność tej opcji zależy od aktualnej wersji edytora SE).

Funkcje czatu/TTS w samym BotRix/StreamElements (np. moduł "Voice Messages"
w BotRix) to osobny, alternatywny system — możesz go używać zamiast tego
overlayu, jeśli wystarczają Ci dostępne tam głosy. Ten projekt daje Ci
natomiast pełną kontrolę nad głosami, uprawnieniami i formatem wiadomości.

## Parametry URL (bez zmian względem oryginału + nowy `debug`)

Patrz sekcja "Parametry URL" w dokumentacji na stronie głównej. Nowy
parametr:

- `debug=on` — pokazuje panel logów na overlayu (połączenie, kolejka, błędy
  audio). Włącz na czas testów na telefonie, wyłącz na "prawdziwym" streamie.

## Najczęstsze problemy

| Problem | Co sprawdzić |
|---|---|
| Brak dźwięku na IRL Pro, działa na OBS | Dotknij raz ekran po starcie streamu (autoplay). Sprawdź `&debug=on`. |
| Głos "Google Polish" nie gra | Sprawdź, czy korzystasz z wersji wdrożonej na Vercel (z folderem `api/`), a nie z samego pliku `index.html` otwartego lokalnie — `/api/google-tts` musi być dostępne. |
| Overlay się nie łączy z czatem | `&debug=on` → szukaj "Błąd pobierania danych kanału" — sprawdź, czy nazwa kanału jest poprawna (wielkość liter, myślniki). |
| Głos "Adam" nigdy nie gra | To normalne na telefonie/OBS — Web Speech API zwykle tam nie istnieje. Wybierz inny głos. |
| TTS "zawiesza się" w środku kolejki | Zaktualizowana wersja ma 20s bezpiecznik na każdy fragment audio — jeśli mimo to się zawiesza, włącz `&debug=on` i sprawdź ostatni log przed zawieszeniem. |

## Lokalne testy

```bash
npm i -g vercel
vercel dev
```

Otworzy lokalny serwer (domyślnie `http://localhost:3000`) z działającymi
endpointami `/api/...`, dzięki czemu możesz testować cały overlay (włącznie z
Google TTS i danymi Kick) przed wdrożeniem.
