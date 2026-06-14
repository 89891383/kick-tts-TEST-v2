// /api/kick-channel.js
//
// Proxy do Kick API: GET /api/v2/channels/{nazwa_kanalu}
//
// Dlaczego to istnieje:
// Wywołanie kick.com/api/... bezpośrednio z przeglądarki może być
// blokowane przez CORS w niektórych webview (np. aplikacje mobilne typu
// IRL Pro). Ten endpoint wykonuje request po stronie serwera (Vercel),
// gdzie CORS nie ma zastosowania, i odsyła wynik do overlayu.

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');

    const name = req.query.name;
    if (!name) {
        res.status(400).json({ error: 'missing "name" query param' });
        return;
    }

    try {
        const upstream = await fetch('https://kick.com/api/v2/channels/' + encodeURIComponent(name), {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                'Accept': 'application/json'
            }
        });

        if (!upstream.ok) {
            res.status(upstream.status).json({ error: 'kick.com responded with ' + upstream.status });
            return;
        }

        const data = await upstream.json();

        // Krótki cache, żeby nie bić w Kick API za każdym razem
        res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
        res.status(200).json(data);
    } catch (err) {
        res.status(502).json({ error: 'proxy error', details: String(err) });
    }
};
