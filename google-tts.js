// /api/google-tts.js
//
// Proxy do Google Translate TTS: zwraca audio/mpeg dla danego tekstu (pl).
//
// Dlaczego to istnieje:
// Oryginalny overlay korzystał z publicznego CORS proxy (corsproxy.io),
// żeby ominąć blokadę CORS przy odtwarzaniu translate_tts. corsproxy.io ma
// jednak limit darmowych domen (localhost, CodePen, GitHub Pages, itp.) i
// własna domena na Vercelu zwykle NIE jest na tej liście, więc głos
// "Google Polish" może w ogóle nie działać po wdrożeniu.
//
// Ten endpoint robi to samo po stronie serwera (Vercel), więc:
// - nie ma problemu z CORS (serwer->serwer),
// - nie zależy od zewnętrznego, darmowego proxy z limitami,
// - działa identycznie w OBS, StreamElements i aplikacjach mobilnych.

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');

    const q = req.query.q;
    if (!q) {
        res.status(400).send('missing "q" query param');
        return;
    }

    try {
        const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pl&q=' + encodeURIComponent(q);

        const upstream = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                'Referer': 'https://translate.google.com/'
            }
        });

        if (!upstream.ok) {
            res.status(upstream.status).send('upstream error ' + upstream.status);
            return;
        }

        const arrayBuffer = await upstream.arrayBuffer();

        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=86400');
        res.status(200).send(Buffer.from(arrayBuffer));
    } catch (err) {
        res.status(502).send('proxy error: ' + String(err));
    }
};
