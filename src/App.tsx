import { useEffect, useState } from 'react'
import './App.css'

type Language = 'ar' | 'en'
type Theme = 'light' | 'dark'
type SearchMode = 'ai' | 'traditional'
type SearchScope = 'global' | 'sudan'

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

  const isArabic = language === 'ar'

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('sudasearch-language', language)
    localStorage.setItem('sudasearch-theme', theme)
  }, [language, theme, isArabic])

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!query.trim()) {
      setMessage(isArabic ? 'اكتب عبارة البحث أولاً' : 'Please enter a search query')
      return
    }
    setMessage(
      isArabic
        ? 'واجهة البحث جاهزة. سيتم ربط البحث الذكي والتقليدي بمصادر فعلية في المرحلة القادمة.'
        : 'The search interface is ready. Live AI and traditional search sources will be connected in the next phase.'
    )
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
                🌐 <span>{isArabic ? 'الكل العالم' : 'Worldwide'}</span>
              </button>
              <button type="button" className={scope === 'sudan' ? 'scope-button active' : 'scope-button'} onClick={() => setScope('sudan')}>
                🇸🇩 <span>{isArabic ? 'السودان' : 'Sudan'}</span>
              </button>
            </div>
            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="search"
                value={query}
                onChange={(event) => { setQuery(event.target.value); setMessage('') }}
                placeholder={isArabic ? 'اكتب سؤالك أو كلمات البحث هنا...' : 'Type your query here...'}
                aria-label={isArabic ? 'عبارة البحث' : 'Search query'}
              />
              <button type="submit" className="search-button" aria-label={isArabic ? 'ابحث' : 'Search'}>⌕</button>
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
