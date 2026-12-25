// Server-only Context.dev integration. Never put the API key in browser code.
// Free-tier proof 2026-12-25: account on Free plan, dashboard scrape of the
// live Rival Receipt page succeeded (1 credit used, 999 remaining).
// Deploy this file on a serverless host (e.g. Vercel) and set
// CONTEXT_DEV_API_KEY in that host's environment. GitHub Pages cannot run it,
// so the public site stays a labelled sample until this route is deployed.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  const key = process.env.CONTEXT_DEV_API_KEY;
  if (!key) return res.status(501).json({ ok: false, error: 'CONTEXT_DEV_API_KEY not set on server' });
  let url;
  try { url = new URL(req.body && req.body.url); } catch { return res.status(400).json({ ok: false, error: 'Valid url required' }); }
  if (!/^https?:$/.test(url.protocol)) return res.status(400).json({ ok: false, error: 'http(s) only' });
  const r = await fetch('https://api.context.dev/v1/web/scrape', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: url.href, formats: { markdown: true } })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return res.status(502).json({ ok: false, error: 'Context.dev scrape failed', status: r.status });
  return res.status(200).json({ ok: true, source: 'context.dev', url: url.href, data });
}
