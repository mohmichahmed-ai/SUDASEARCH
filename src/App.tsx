import { useEffect, useState } from 'react'
import './App.css'

type Language = 'ar' | 'en'
type Theme = 'light' | 'dark'
type SearchMode = 'ai' | 'traditional'
type SearchScope = 'global' | 'sudan'
type SearchResult = {
  title: string
  url: string
  snippet: string
  source: string
  date: string
}


const ARABIC_SUGGESTIONS = [
  'السودان اليوم', 'أخبار السودان', 'الخرطوم اليوم', 'اقتصاد السودان',
  'الرياضة في السودان', 'الطقس في السودان', 'التعليم في السودان',
  'الذكاء الاصطناعي', 'الصحة في السودان', 'السياحة في السودان',
]
const ENGLISH_SUGGESTIONS = [
  'Artificial intelligence', 'Artificial intelligence news', 'Latest technology news',
  'World news today', 'Sudan news today', 'Climate change', 'Space exploration',
  'Global economy', 'Education technology', 'Renewable energy',
  'US news today', 'USA news', 'US economy', 'US politics',
]

function getSuggestions(value: string) {
  const normalized = value.trim().toLocaleLowerCase()
  if (normalized.length < 2) return []
  // Detect the language from what the user is typing, not the interface language.
  const isArabicQuery = /[\u0600-\u06FF]/.test(normalized)
  const source = isArabicQuery ? ARABIC_SUGGESTIONS : ENGLISH_SUGGESTIONS
  return source.filter((item) => item.toLocaleLowerCase().startsWith(normalized)).slice(0, 5)
}

function App() {
  const [language, setLanguage] = useState<Language>(() =>
    (localStorage.getItem('sudasearch-language') as Language) || 'ar'
  )
  const [theme, setTheme] = useState<Theme>(() =>
    (localStorage.getItem('sudasearch-theme') as Theme) || 'light'
  )
  const [mode, setMode] = useState<SearchMode>('ai')
  const [scope, setScope] = useState<SearchScope>('global')
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [answer, setAnswer] = useState('')
  const [searchedMode, setSearchedMode] = useState<SearchMode | null>(null)
  const [searchedQuery, setSearchedQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)

  const isArabic = language === 'ar'

  const suggestions = getSuggestions(query)

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('sudasearch-language', language)
    localStorage.setItem('sudasearch-theme', theme)
  }, [language, theme, isArabic])

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const searchText = query.trim()
    if (!searchText) {
      setMessage(isArabic ? 'اكتب عبارة البحث أولاً' : 'Please enter a search query')
      return
    }

    setLoading(true)
    setShowSuggestions(false)
    setMessage('')
    setResults([])
    setAnswer('')
    setSearchedMode(mode)
    setSearchedQuery(searchText)

    try {
      const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
      const response = await fetch(`${apiBaseUrl}/api/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchText, scope, mode }),
      })
      const data = await response.json() as {
        results?: SearchResult[]
        answer?: string
        error?: string
      }

      if (!response.ok) {
        throw new Error(data.error || (isArabic ? 'تعذر تنفيذ البحث حالياً' : 'Search could not be completed'))
      }

      setResults(Array.isArray(data.results) ? data.results : [])
      setAnswer(typeof data.answer === 'string' ? data.answer : '')
      if (!data.results?.length) {
        setMessage(isArabic ? 'لم نعثر على نتائج لهذه العبارة. جرّب كلمات أخرى.' : 'No results found. Try different keywords.')
      }
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message
        : (isArabic ? 'حدث خطأ غير متوقع أثناء البحث' : 'An unexpected search error occurred'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="/" aria-label="SUDASEARCH">
          <span className="brand-emblem" aria-hidden="true"><span>🇸🇩</span></span>
          <span className="brand-name"><strong>SUDA<span>SEARCH</span></strong><b>سوداسيرش</b></span>
        </a>
        <div className="brand-tagline">
          <strong>{isArabic ? 'ابحث بذكاء .. اكتشف أكثر' : 'Search Smarter .. Discover More'}</strong>
          <span>{isArabic ? 'Search Smarter .. Discover More' : 'ابحث بذكاء .. اكتشف أكثر'}</span>
        </div>
        <div className="header-actions">
          <button className="language-button" onClick={() => setLanguage(isArabic ? 'en' : 'ar')}>
            {isArabic ? '🌐 العربية · English' : '🌐 English · العربية'}
          </button>
          <button
            className="control-button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            aria-label={isArabic ? 'تغيير المظهر' : 'Change theme'}
            title={isArabic ? 'تغيير المظهر' : 'Change theme'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <h1>{isArabic ? 'محرك بحث ذكي .. للسودان والعالم' : 'A Smart Search Engine .. for Sudan and the World'}</h1>
          <h2>{isArabic ? 'A Smart Search Engine ... for Sudan and the World' : 'Search Sudanese, Arabic and global content'}</h2>

          <div className="search-panel">
            <div className="scope-switch" role="group" aria-label={isArabic ? 'نطاق البحث' : 'Search scope'}>
              <button type="button" className={scope === 'global' ? 'scope-button active' : 'scope-button'} onClick={() => setScope('global')}>
                🌐 <span>{isArabic ? 'كل العالم' : 'Worldwide'}</span>
              </button>
              <button type="button" className={scope === 'sudan' ? 'scope-button active' : 'scope-button'} onClick={() => setScope('sudan')}>
                🇸🇩 <span>{isArabic ? 'السودان' : 'Sudan'}</span>
              </button>
            </div>
            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="search"
                value={query}
                onChange={(event) => { setQuery(event.target.value); setMessage(''); setShowSuggestions(true) }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setShowSuggestions(false)}
                placeholder={isArabic ? 'اكتب سؤالك أو كلمات البحث هنا...' : 'Type your query here...'}
                aria-label={isArabic ? 'عبارة البحث' : 'Search query'}
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={showSuggestions && suggestions.length > 0}
              />
              <button type="submit" className="search-button" aria-label={isArabic ? 'ابحث' : 'Search'} disabled={loading}>
                {loading ? '…' : '⌕'}
              </button>
              {showSuggestions && suggestions.length > 0 && (
                <div className="suggestions-list" role="listbox" aria-label={isArabic ? 'اقتراحات البحث' : 'Search suggestions'}>
                  {suggestions.map((suggestion) => (
                    <button
                      type="button"
                      className="suggestion-item"
                      role="option"
                      aria-selected="false"
                      key={suggestion}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => { setQuery(suggestion); setShowSuggestions(false) }}
                    >
                      <span aria-hidden="true">⌕</span>{suggestion}
                    </button>
                  ))}
                </div>
              )}
            </form>
          </div>

          <div className="search-modes">
            <button className={mode === 'ai' ? 'mode-button active' : 'mode-button'} onClick={() => setMode('ai')} type="button">
              ✨ {isArabic ? 'البحث الذكي' : 'AI Search'}
            </button>
            <button className={mode === 'traditional' ? 'mode-button active' : 'mode-button'} onClick={() => setMode('traditional')} type="button">
              ☷ {isArabic ? 'البحث التقليدي' : 'Traditional Search'}
            </button>
          </div>
          {message && <p className="search-message" role="status">{message}</p>}
        </div>
      </section>

      {(loading || (results.length > 0 && searchedMode === mode)) && (
        <section className="results-section" aria-live="polite">
          <div className="results-heading">
            <h2>{mode === 'ai' ? (isArabic ? 'الإجابة الذكية والمصادر' : 'AI answer & sources') : (isArabic ? 'نتائج البحث' : 'Search results')}</h2>
            {results.length > 0 && <span>{isArabic ? `${results.length} نتيجة` : `${results.length} results`}</span>}
          </div>
          {loading && <p className="results-status">{isArabic ? 'جاري البحث في المصادر...' : 'Searching sources...'}</p>}
          {mode === 'ai' && results.length > 0 && (
            <div className="ai-answer">
              <strong>{isArabic ? '✨ الإجابة المولّدة بالذكاء الاصطناعي' : '✨ AI-generated answer'}</strong>
              {answer
                ? <p>{answer}</p>
                : <p>{isArabic ? 'لم تتوفر إجابة مولّدة لهذا السؤال. يمكنك الاستفادة من المصادر أدناه.' : 'No generated answer was returned. You can use the sources below.'}</p>}
              <small>{isArabic ? 'الإجابة مبنية على نتائج البحث الظاهرة أدناه، ويُنصح بمراجعة المصادر الأصلية.' : 'Based on the search results below. Please check the original sources.'}</small>
            </div>
          )}
          {results.map((result) => (
            <article className="result-card" key={result.url}>
              <div className="result-meta">
                <span>{result.source || new URL(result.url).hostname}</span>
                {result.date && <span>{result.date}</span>}
              </div>
              <h3><a href={result.url} target="_blank" rel="noopener noreferrer">{result.title}</a></h3>
              {result.snippet && <p>{result.snippet}</p>}
              <a className="result-url" href={result.url} target="_blank" rel="noopener noreferrer">{result.url}</a>
            </article>
          ))}
          {searchedQuery && results.length > 0 && (
            <p className="results-footnote">{isArabic ? 'مصادر البحث لعبارة:' : 'Sources for:'} «{searchedQuery}»</p>
          )}
        </section>
      )}

      <section className="features">
        <article className="feature-card"><span className="feature-icon">✨</span><h3>{isArabic ? 'بدعم الذكاء الاصطناعي' : 'AI Powered'}</h3></article>
        <article className="feature-card"><span className="feature-icon">🌐</span><h3>{isArabic ? 'يغطي السودان والعالم' : 'Sudan & Worldwide'}</h3></article>
        <article className="feature-card"><span className="feature-icon">🛡️</span><h3>{isArabic ? 'نتائج موثوقة ومصادر واضحة' : 'Trusted Results & Clear Sources'}</h3></article>
        <article className="feature-card"><span className="feature-icon">⚡</span><h3>{isArabic ? 'بحث سريع وفعال' : 'Fast & Effective Search'}</h3></article>
      </section>

      <footer className="footer">
        <div className="footer-ad">
          <span className="whatsapp-icon">◉</span>
          <div><strong>{isArabic ? 'للإعلان على سوداسيرش، تواصل مع المطور عبر واتساب' : 'For advertising on SUDASEARCH, contact the developer on WhatsApp'}</strong><span>{isArabic ? 'تواصل معنا مباشرة' : 'Contact us directly'}</span></div>
          <a href="https://wa.me/249969557788" target="_blank" rel="noopener noreferrer">+249 96 955 7788</a>
        </div>
        <div className="footer-rights">© {isArabic ? 'جميع الحقوق محفوظة' : 'All Rights Reserved'} 2026–2027</div>
        <div className="footer-brand"><strong>🇸🇩 SUDA<span>SEARCH</span></strong><b>سوداسيرش</b></div>
      </footer>
    </main>
  )
}

export default App
