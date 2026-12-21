export default async function handler(req, res) {
  const originalPath = req.query.path || '/';
  let backendUrl = process.env.VITE_API_URL;
  if (!backendUrl?.trim()) {
    return res.status(503).send('Missing VITE_API_URL');
  }

  try {
    // Strip trailing slash just in case
    backendUrl = backendUrl.replace(/\/$/, '');
    const targetUrl = `${backendUrl}/public/meta?path=${encodeURIComponent(originalPath)}`;

    const response = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return res.status(response.status).end();
    }

    const data = await response.json();
    const escapeHtml = (text) =>
      String(text).replace(
        /[&<>"']/g,
        (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
      );
    const meta = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, escapeHtml(value)]));

    // Validate the meta response
    if (!meta || !meta.title) {
      throw new Error('Backend returned invalid meta data');
    }

    // Generate the HTML stub
    const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${meta.title}</title>
  <meta name="description" content="${meta.description}" />
  
  <meta property="og:title" content="${meta.title}" />
  <meta property="og:description" content="${meta.description}" />
  <meta property="og:image" content="${meta.image}" />
  <meta property="og:url" content="${meta.url}" />
  <meta property="og:type" content="${meta.type}" />
  <meta property="og:site_name" content="Ruryfo CMS" />
  
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${meta.title}" />
  <meta name="twitter:description" content="${meta.description}" />
  <meta name="twitter:image" content="${meta.image}" />
  
  <meta http-equiv="refresh" content="0;url=${meta.url}" />
</head>
<body>
  <a href="${meta.url}">${meta.title}</a>
</body>
</html>`;

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(html);
  } catch {
    res.status(502).end();
  }
}
