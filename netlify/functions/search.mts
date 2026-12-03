const requestCounts = new Map<string, { count: number; resetAt: number }>()

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const apiKey = process.env.SEARCHAPI_KEY
  if (!apiKey) {
    return json({ error: 'Search service is not configured yet' }, 503)
  }

  let body: { query?: unknown; scope?: unknown }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request body' }, 400)
  }

  const query = typeof body.query === 'string' ? body.query.trim() : ''
  const scope = body.scope === 'sudan' ? 'sudan' : 'global'

  if (!query) return json({ error: 'Please enter a search query' }, 400)
  if (query.length > 300) return json({ error: 'Search query is too long' }, 400)

  // A lightweight per-instance limit to discourage accidental rapid requests.
  const ip = req.headers.get('x-nf-client-connection-ip') || 'unknown'
  const now = Date.now()
  const previous = requestCounts.get(ip)
  if (previous && previous.resetAt > now && previous.count >= 12) {
    return json({ error: 'Too many searches. Please wait a minute and try again.' }, 429)
  }
  if (!previous || previous.resetAt <= now) {
    requestCounts.set(ip, { count: 1, resetAt: now + 60_000 })
  } else {
    previous.count += 1
  }

  const isArabic = /[\u0600-\u06FF]/.test(query)
  const params = new URLSearchParams({
    engine: 'google',
    q: query,
    hl: isArabic ? 'ar' : 'en',
  })
  if (scope === 'sudan') params.set('gl', 'sd')

  try {
    const upstream = await fetch(`https://www.searchapi.io/api/v1/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    })

    if (!upstream.ok) {
      if (upstream.status === 429) {
        return json({ error: 'Search limit reached. Please try again later.' }, 429)
      }
      return json({ error: 'The search provider could not complete this request.' }, 502)
    }

    const data = await upstream.json() as {
      organic_results?: Array<{
        title?: string
        link?: string
        snippet?: string
        displayed_link?: string
        date?: string
      }>
    }

    const results = (data.organic_results || [])
      .filter((item) => typeof item.title === 'string' && typeof item.link === 'string' && /^https?:\/\//i.test(item.link))
      .slice(0, 10)
      .map((item) => ({
        title: item.title,
        url: item.link,
        snippet: item.snippet || '',
        source: item.displayed_link || '',
        date: item.date || '',
      }))

    return json({ results, query, scope, count: results.length })
  } catch {
    return json({ error: 'Unable to reach the search provider. Please try again.' }, 502)
  }
}
