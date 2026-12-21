export default async function handler(req, res) {
  let backendUrl = process.env.VITE_API_URL;
  if (!backendUrl?.trim()) {
    return res.status(503).send('Missing VITE_API_URL');
  }

  try {
    // Strip trailing slash just in case
    backendUrl = backendUrl.replace(/\/$/, '');
    const targetUrl = `${backendUrl}/public/sitemap.xml`;

    const response = await fetch(targetUrl, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      return res.status(response.status).end();
    }

    const xml = await response.text();

    // Validate the XML has content beyond just the urlset wrapper
    if (!xml || xml.trim().length < 50) {
      throw new Error('Backend returned empty sitemap');
    }

    // Cache successful responses for one hour.
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.setHeader('Content-Type', 'application/xml');
    res.status(200).send(xml);
  } catch {
    res.status(502).end();
  }
}
