// /api/kick-follow.js
//
// Proxy do Kick API: GET /api/v2/channels/{channel}/users/{user}
// Używane do sprawdzenia, czy nadawca wiadomości jest obserwującym
// (parametr overlay'a follower=on).
//
// Tak jak w przypadku /api/kick-channel - omija CORS w webview aplikacji
// mobilnych przez wykonanie requestu po stronie serwera.

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');

    const channel = req.query.channel;
    const user = req.query.user;

    if (!channel || !user) {
        res.status(400).json({ error: 'missing "channel" or "user" query param' });
        return;
    }

    try {
        const upstream = await fetch(
            'https://kick.com/api/v2/channels/' + encodeURIComponent(channel) + '/users/' + encodeURIComponent(user),
            {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                    'Accept': 'application/json'
                }
            }
        );

        if (!upstream.ok) {
            // Kick zwraca 404, gdy użytkownik nie obserwuje / nie istnieje
            // - nie traktujemy tego jako błąd serwera proxy.
            res.status(200).json({ following_since: null });
            return;
        }

        const data = await upstream.json();
        res.status(200).json(data);
    } catch (err) {
        res.status(502).json({ error: 'proxy error', details: String(err) });
    }
};
