export default async function handler(req, res) {
  let backendUrl = process.env.VITE_API_URL;
  if (!backendUrl?.trim()) {
    return res.status(503).send('Missing VITE_API_URL');
  }

  try {
    backendUrl = backendUrl.replace(/\/$/, '');
    const targetUrl = `${backendUrl}/public/robots.txt`;

    const response = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return res.status(response.status).end();
    }

    const txt = await response.text();

    res.setHeader('Cache-Control', 's-maxage=86400');
    res.setHeader('Content-Type', 'text/plain');
    res.status(200).send(txt);
  } catch {
    res.status(502).end();
  }
}
