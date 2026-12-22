const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'in',
  'is', 'it', 'of', 'on', 'or', 'the', 'to', 'was', 'were', 'with',
  'ما', 'ماذا', 'متى', 'من', 'في', 'على', 'عن', 'الى', 'إلى', 'أن', 'إن',
  'او', 'أو', 'هو', 'هي', 'هذا', 'هذه', 'ذلك', 'تلك', 'التي', 'الذي',
  'الذين', 'كما', 'ثم', 'قد', 'هل', 'كل', 'مع', 'بين',
])

function normalizeArabicText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\u200f\u200e]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
    .trim()
}

function getSearchTerms(value) {
  return normalizeArabicText(value)
    .split(/\s+/)
    .filter((term) => term.length > 1 && !STOP_WORDS.has(term))
}

function scoreResult(result, query, queryTerms) {
  const title = normalizeArabicText(result.title)
  const snippet = normalizeArabicText(result.snippet)
  const titleTerms = new Set(getSearchTerms(title))
  const snippetTerms = new Set(getSearchTerms(snippet))

  let titleHits = 0
  let snippetHits = 0
  for (const term of queryTerms) {
    if (titleTerms.has(term)) titleHits += 1
    if (snippetTerms.has(term)) snippetHits += 1
  }

  const normalizedQuery = normalizeArabicText(query)
  const phraseInTitle = normalizedQuery.length > 2 && title.includes(normalizedQuery)
  const phraseInSnippet = normalizedQuery.length > 2 && snippet.includes(normalizedQuery)

  return titleHits * 5 + snippetHits
    + (phraseInTitle ? 10 : 0)
    + (phraseInSnippet ? 3 : 0)
}

/**
 * Apply a lightweight, deterministic relevance pass to Tavily results.
 * Original provider order is retained whenever scores are tied or all are zero.
 */
export function rankResultsByRelevance(results, query) {
  if (!Array.isArray(results) || results.length < 2) return results || []

  const queryTerms = getSearchTerms(query)
  if (queryTerms.length === 0) return results

  return results
    .map((result, index) => ({
      result,
      index,
      score: scoreResult(result, query, queryTerms),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ result }) => result)
}
