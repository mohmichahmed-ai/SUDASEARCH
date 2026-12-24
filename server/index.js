import { rankResultsByRelevance } from './searchRanking.js'

import http from 'node:http'

const PORT = Number(process.env.PORT || 8787)
const API_KEY = process.env.TAVILY_API_KEY
const FRONTEND_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://sudasearch.onrender.com,http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((value) => value.trim().replace(/\/$/, ''))
    .filter(Boolean),
)
const rateBuckets = new Map()
const MAX_REQUESTS_PER_MINUTE = 20
const MAX_QUERY_LENGTH = 400

function normalizeArabicQuery(query) {
  return query.replace(/[أإآٱ]/g, 'ا').replace(/\s+/g, ' ').trim()
}

function isNewsQuery(query) {
  const normalized = normalizeArabicQuery(query)
  return /(?:\bnews\b|\blatest\b|\btoday\b|\bbreaking\b|\bcurrent\b|\bupdates?\b|\bheadlines?\b|اخبار|خبر|عاجل|اليوم|اخر\s+التطورات|مستجدات|اخر\s+الاخبار|انتخابات|مؤتمر|اشتباكات|الحرب|مفاوضات|تصريحات)/i.test(normalized)
}

function isLatestNewsQuery(query) {
  const normalized = normalizeArabicQuery(query)
  return /(?:\blatest\b|\bbreaking\b|اخر\s+(?:ال)?اخبار|اخر\s+التطورات|عاجل|اليوم)/i.test(normalized)
}

function isArabicQuery(query) {
  return /[\u0600-\u06FF]/.test(query)
}

function cleanMetadata(value) {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, 240)
}

function sendJson(response, status, data, origin) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
  })
  response.end(JSON.stringify(data))
}

function getClientAddress(request) {
  // Render supplies the connecting client address in this header.
  return request.headers['x-forwarded-for']?.split(',')[0]?.trim() || 'unknown'
}

function isRateLimited(address) {
  const now = Date.now()
  const bucket = rateBuckets.get(address)
  if (!bucket || now - bucket.startedAt >= 60_000) {
    rateBuckets.set(address, { startedAt: now, count: 1 })
    return false
  }
  bucket.count += 1
  return bucket.count > MAX_REQUESTS_PER_MINUTE
}

async function readJson(request) {
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 10_000) throw new Error('Request body too large')
  }
  return JSON.parse(body || '{}')
}

const server = http.createServer(async (request, response) => {
  const origin = request.headers.origin
  const normalizedOrigin = origin?.replace(/\/$/, '')

  if (origin && !FRONTEND_ORIGINS.has(normalizedOrigin)) {
    return sendJson(response, 403, { error: 'Origin not allowed' })
  }

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    })
    return response.end()
  }

  if (request.method === 'GET' && request.url === '/health') {
    return sendJson(response, 200, { status: 'ok', service: 'sudasearch-api' }, origin)
  }

  if (request.method !== 'POST' || !['/api/search', '/api/images'].includes(request.url)) {
    return sendJson(response, 404, { error: 'Not found' }, origin)
  }

  if (isRateLimited(getClientAddress(request))) {
    return sendJson(response, 429, { error: 'Too many searches. Please wait a minute and try again.' }, origin)
  }

  let payload
  try {
    payload = await readJson(request)
  } catch {
    return sendJson(response, 400, { error: 'Invalid request body' }, origin)
  }

  const query = typeof payload.query === 'string' ? payload.query.trim() : ''
  const scope = payload.scope === 'sudan' ? 'sudan' : 'global'
  const mode = payload.mode === 'ai' ? 'ai' : 'traditional'
  if (!query) return sendJson(response, 400, { error: 'Please enter a search query' }, origin)
  if (query.length > MAX_QUERY_LENGTH) {
    return sendJson(response, 400, { error: `Search query must be no longer than ${MAX_QUERY_LENGTH} characters` }, origin)
  }

  const searchQuery = scope === 'sudan' && !/السودان|sudan/i.test(query)
    ? `${query} Sudan`
    : query

  if (request.url === '/api/images') {
    console.info('[images] request received:', { query: query.slice(0, 80), scope, mode })
    try {
      const isArabicImageQuery = /[\u0600-\u06FF]/.test(query)
      const imageQueries = [searchQuery]
      if (isArabicImageQuery) {
        if (/ذكاء\s*اصطناعي|الذكاء\s*الاصطناعي/.test(query)) {
          imageQueries.push('AI generated image', 'artificial intelligence generated images')
        } else if (/صورة|صور|تصوير/.test(query)) {
          imageQueries.push('photography')
        }
      }

      const searchOpenverseImages = async (imageQuery) => {
        console.info('[images] querying Openverse:', { query: imageQuery.slice(0, 80) })
        const openverseUrl = new URL('https://api.openverse.org/v1/images/')
        openverseUrl.search = new URLSearchParams({
          q: imageQuery,
          page_size: '12',
          mature: 'false',
        }).toString()

        try {
          const openverseResponse = await fetch(openverseUrl, {
            headers: {
              Accept: 'application/json',
              'User-Agent': 'SUDASEARCH/1.0 (https://sudasearch.onrender.com)',
            },
            signal: AbortSignal.timeout(6_500),
          })

          if (!openverseResponse.ok) {
            console.warn('[images] Openverse response not OK:', {
              query: imageQuery.slice(0, 80),
              status: openverseResponse.status,
            })
            return []
          }

          const openverseData = await openverseResponse.json()
          const results = Array.isArray(openverseData.results) ? openverseData.results : []
          const mappedImages = results.map((item) => {
            const imageUrl = typeof item.url === 'string' ? item.url : ''
            const thumbnail = typeof item.thumbnail === 'string' ? item.thumbnail : imageUrl
            const pageUrl = typeof item.foreign_landing_url === 'string'
              ? item.foreign_landing_url
              : (typeof item.detail_url === 'string' ? item.detail_url : '')
            if (!/^https:\/\//i.test(imageUrl) || !/^https:\/\//i.test(thumbnail) || !/^https:\/\//i.test(pageUrl)) {
              return null
            }

            const licenseCode = cleanMetadata(item.license).toUpperCase()
            const licenseVersion = cleanMetadata(item.license_version)
            const license = licenseCode
              ? 'CC ' + licenseCode + (licenseVersion ? ' ' + licenseVersion : '')
              : ''
            return {
              title: cleanMetadata(item.title) || 'Untitled image',
              thumbnail,
              imageUrl,
              pageUrl,
              license,
              artist: cleanMetadata(item.creator),
              provider: cleanMetadata(item.provider || item.source),
            }
          }).filter(Boolean)

          console.info('[images] Openverse response parsed:', {
            query: imageQuery.slice(0, 80),
            status: openverseResponse.status,
            results: results.length,
            usable: mappedImages.length,
          })
          return mappedImages.slice(0, 12)
        } catch (error) {
          console.warn('[images] Openverse request failed:', {
            query: imageQuery.slice(0, 80),
            error: error instanceof Error ? error.name : 'UnknownError',
          })
          return []
        }
      }

      let images = []
      for (const imageQuery of [...new Set(imageQueries)]) {
        const openversePromise = searchOpenverseImages(imageQuery)
        let wikimediaImages = []

        console.info('[images] querying Wikimedia Commons:', { query: imageQuery.slice(0, 80) })
        const commonsUrl = new URL('https://commons.wikimedia.org/w/api.php')
        commonsUrl.search = new URLSearchParams({
          action: 'query',
          generator: 'search',
          gsrsearch: imageQuery,
          gsrnamespace: '6',
          gsrlimit: '18',
          prop: 'imageinfo',
          iiprop: 'url|extmetadata',
          iiurlwidth: '640',
          format: 'json',
        }).toString()

        // Wikimedia can occasionally return HTTP 200 with an empty query.pages object.
        // Prefer a fast Openverse fallback over making users wait through repeated empty retries.
        let usedOpenverseFallback = false
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          try {
            const commonsResponse = await fetch(commonsUrl, {
              headers: { 'User-Agent': 'SUDASEARCH/1.0 (https://sudasearch.onrender.com)' },
              signal: AbortSignal.timeout(8_000),
            })
            if (!commonsResponse.ok) {
              console.error('[images] Wikimedia response not OK:', {
                query: imageQuery.slice(0, 80),
                status: commonsResponse.status,
                attempt,
              })
              break
            }

            const commonsData = await commonsResponse.json()
            const pages = Object.values(commonsData.query?.pages || {})
            console.info('[images] Wikimedia response parsed:', {
              query: imageQuery.slice(0, 80),
              status: commonsResponse.status,
              pages: pages.length,
              attempt,
            })
            const orderedPages = pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
            wikimediaImages = orderedPages.map((page) => {
              const info = page.imageinfo?.[0]
              if (!info?.thumburl || !info?.descriptionurl) return null
              const metadata = info.extmetadata || {}
              return {
                title: String(page.title || '').replace(/^File:/, ''),
                thumbnail: info.thumburl,
                imageUrl: info.url || info.thumburl,
                pageUrl: info.descriptionurl,
                license: cleanMetadata(metadata.LicenseShortName?.value || metadata.UsageTerms?.value),
                artist: cleanMetadata(metadata.Artist?.value || metadata.Credit?.value),
              }
            }).filter(Boolean).slice(0, 12)

            console.info('[images] usable Wikimedia images:', {
              query: imageQuery.slice(0, 80),
              count: wikimediaImages.length,
              attempt,
            })

            if (pages.length > 0 || wikimediaImages.length > 0 || attempt === 3) break

            // If Wikimedia is empty but Openverse is already ready, return its usable
            // results now instead of waiting through more retries. Openverse may itself
            // index Commons images, so retain those when Wikimedia returned nothing.
            if (attempt === 1) {
              const fallbackImages = await openversePromise
              if (fallbackImages.length > 0) {
                const fallbackSeen = new Set()
                images = fallbackImages.filter((item) => {
                  const imageKey = String(item.imageUrl || '').split(/[?#]/)[0].replace(/\\/+$/, '').toLowerCase()
                  const pageKey = String(item.pageUrl || '').split(/[?#]/)[0].replace(/\\/+$/, '').toLowerCase()
                  const titleKey = String(item.title || '').trim().toLowerCase() + '|' + String(item.artist || '').trim().toLowerCase()
                  const keys = [imageKey, pageKey, titleKey].filter((value) => value && value !== '|')
                  if (keys.some((key) => fallbackSeen.has(key))) return false
                  keys.forEach((key) => fallbackSeen.add(key))
                  return true
                }).slice(0, 12)
                usedOpenverseFallback = true
                console.info('[images] using fast Openverse fallback while Wikimedia is empty:', {
                  query: imageQuery.slice(0, 80),
                  total: images.length,
                })
                break
              }
            }

            console.warn('[images] Wikimedia returned no pages; retrying:', {
              query: imageQuery.slice(0, 80),
              nextAttempt: attempt + 1,
            })
            await new Promise((resolve) => setTimeout(resolve, 350))
          } catch (error) {
            console.warn('[images] Wikimedia request failed:', {
              query: imageQuery.slice(0, 80),
              attempt,
              error: error instanceof Error ? error.name : 'UnknownError',
            })
            break
          }
        }

        if (usedOpenverseFallback) break

        const openverseImages = await openversePromise
        // Openverse can index Wikimedia items too; skip its Wikimedia/Commons entries
        // and deduplicate remaining items before combining the two independent sources.
        const independentOpenverseImages = openverseImages.filter((item) =>
          !/wikimedia|commons/i.test(item.provider || '')
        )
        const combined = [
          ...wikimediaImages.slice(0, 6),
          ...independentOpenverseImages.slice(0, 6),
          ...wikimediaImages.slice(6),
          ...independentOpenverseImages.slice(6),
        ]
        const seen = new Set()
        images = combined.filter((item) => {
          const imageKey = String(item.imageUrl || '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase()
          const pageKey = String(item.pageUrl || '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase()
          const titleKey = String(item.title || '').trim().toLowerCase() + '|' + String(item.artist || '').trim().toLowerCase()
          const keys = [imageKey, pageKey, titleKey].filter((value) => value && value !== '|')
          if (keys.some((key) => seen.has(key))) return false
          keys.forEach((key) => seen.add(key))
          return true
        }).slice(0, 12)

        console.info('[images] combined provider results:', {
          query: imageQuery.slice(0, 80),
          wikimedia: wikimediaImages.length,
          openverse: independentOpenverseImages.length,
          total: images.length,
        })
        if (images.length) break
      }

      console.info('[images] request completed:', { query: query.slice(0, 80), totalImages: images.length })
      return sendJson(response, 200, { images, query }, origin)
    } catch (error) {
      console.error('[images] request failed:', {
        query: query.slice(0, 80),
        error: error instanceof Error ? error.name : 'UnknownError',
      })
      return sendJson(response, 502, { error: 'Image search is temporarily unavailable. Please try again.' }, origin)
    }
  }

  if (!API_KEY) {
    return sendJson(response, 503, { error: 'Search service is not configured yet' }, origin)
  }

  try {
    const tavilyResponse = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: mode === 'ai' && isArabicQuery(query)
          ? `${searchQuery} — أجب باللغة العربية فقط وبأسلوب واضح ومختصر.`
          : searchQuery,
        search_depth: 'basic',
        topic: isNewsQuery(query) ? 'news' : 'general',
        ...(isLatestNewsQuery(query) ? { time_range: 'week' } : isNewsQuery(query) ? { time_range: 'month' } : {}),
        max_results: 15,
        include_published_date: true,
        include_answer: mode === 'ai' ? 'basic' : false,
        include_raw_content: false,
      }),
      signal: AbortSignal.timeout(20_000),
    })

    if (!tavilyResponse.ok) {
      if (tavilyResponse.status === 429) {
        return sendJson(response, 429, { error: 'Search provider limit reached. Please try again later.' }, origin)
      }
      if (tavilyResponse.status === 401 || tavilyResponse.status === 403) {
        console.error('Tavily authentication/permission error:', tavilyResponse.status)
        return sendJson(response, 502, { error: 'Search provider authentication failed. Please contact the administrator.' }, origin)
      }
      console.error('Tavily request failed with status:', tavilyResponse.status)
      return sendJson(response, 502, { error: 'The search provider could not complete this request.' }, origin)
    }

    const data = await tavilyResponse.json()
    const seenUrls = new Set()
    const results = Array.isArray(data.results) ? data.results.map((item) => {
      let source = ''
      try { source = new URL(item.url).hostname.replace(/^www\./, '') } catch { /* omit invalid hostname */ }
      return {
        title: typeof item.title === 'string' ? item.title : item.url,
        url: typeof item.url === 'string' ? item.url : '',
        snippet: typeof item.content === 'string' ? item.content : '',
        source,
        date: typeof item.published_date === 'string' ? item.published_date : '',
      }
    }).filter((item) => {
      if (!/^https?:\/\//.test(item.url) || seenUrls.has(item.url)) return false
      seenUrls.add(item.url)
      return true
    }) : []

    // Arabic queries should return Arabic-titled pages, not English pages merely matching the topic.
    // Do not machine-translate titles: keep the publisher's original title and avoid misleading users.
    const languageFilteredResults = isArabicQuery(query)
      ? results.filter((item) => /[\\u0600-\\u06FF]/.test(item.title))
      : results
    const rankedResults = rankResultsByRelevance(languageFilteredResults, query)
    // Explicit latest-news searches must not fall back to stale or undated pages.
    const now = Date.now()
    const latestCutoff = now - 7 * 24 * 60 * 60 * 1000
    const freshNewsResults = isLatestNewsQuery(query)
      ? rankedResults.filter((item) => {
          const timestamp = Date.parse(item.date)
          return Number.isFinite(timestamp) && timestamp >= latestCutoff && timestamp <= now + 24 * 60 * 60 * 1000
        })
      : rankedResults
    // News results are ordered newest-first; undated results remain last for ordinary news searches.
    const orderedResults = isNewsQuery(query)
      ? freshNewsResults
        .map((item, index) => ({ item, index, timestamp: Date.parse(item.date) }))
        .sort((a, b) => {
          const aHasDate = Number.isFinite(a.timestamp)
          const bHasDate = Number.isFinite(b.timestamp)
          if (aHasDate && bHasDate) return b.timestamp - a.timestamp || a.index - b.index
          if (aHasDate) return -1
          if (bHasDate) return 1
          return a.index - b.index
        })
        .map(({ item }) => item)
      : rankedResults
    const answer = typeof data.answer === 'string' ? data.answer : ''
    return sendJson(response, 200, { results: orderedResults, query, ...(mode === 'ai' && answer ? { answer } : {}) }, origin)
  } catch (error) {
    console.error('Search request failed:', error instanceof Error ? error.name : 'UnknownError')
    return sendJson(response, 502, { error: 'Search is temporarily unavailable. Please try again.' }, origin)
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`SUDASEARCH API listening on port ${PORT}`)
})
