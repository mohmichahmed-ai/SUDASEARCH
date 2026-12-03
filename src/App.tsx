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
        ? 'واجهة البحث جاهزة. سيتم ربط البحث العالمي والذكي بمصادر فعلية في المرحلة القادمة.'
        : 'The search interface is ready. Live global and AI search sources will be connected in the next phase.'
    )
  }

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="/" aria-label="SUDASEARCH">
          <span className="brand-icon">⌕</span>
          <span>SUDASEARCH</span>
        </a>
        <div className="header-actions">
          <button
            className="control-button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            aria-label={isArabic ? 'تغيير المظهر' : 'Change theme'}
            title={isArabic ? 'تغيير المظهر' : 'Change theme'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <button className="language-button" onClick={() => setLanguage(isArabic ? 'en' : 'ar')}>
            {isArabic ? 'English' : 'العربية'}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <div className="hero-mark">🇸🇩</div>
          <h1>{isArabic ? 'سوداسيرش' : 'SUDASEARCH'}</h1>
          <h2>
            {isArabic ? 'محرك بحث ذكي للسودان والعالم' : 'A Smart Search Engine for Sudan and the World'}
          </h2>
          <p>
            {isArabic
              ? 'ابحث في المحتوى السوداني والعربي والعالمي من مكان واحد'
              : 'Explore Sudanese, Arabic and global content in one place'}
          </p>

          <div className="scope-switch" role="group" aria-label={isArabic ? 'نطاق البحث' : 'Search scope'}>
            <button
              type="button"
              className={scope === 'global' ? 'scope-button active' : 'scope-button'}
              onClick={() => setScope('global')}
            >
              🌍 {isArabic ? 'العالم' : 'Worldwide'}
            </button>
            <button
              type="button"
              className={scope === 'sudan' ? 'scope-button active' : 'scope-button'}
              onClick={() => setScope('sudan')}
            >
              🇸🇩 {isArabic ? 'السودان' : 'Sudan'}
            </button>
          </div>

          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setMessage('')
              }}
              placeholder={isArabic ? 'اكتب ما تريد البحث عنه...' : 'What are you looking for?'}
              aria-label={isArabic ? 'عبارة البحث' : 'Search query'}
            />
            <button type="submit" className="search-button">
              {isArabic ? 'ابحث' : 'Search'}
            </button>
          </form>

          <div className="search-modes">
            <button
              className={mode === 'ai' ? 'mode-button active' : 'mode-button'}
              onClick={() => setMode('ai')}
              type="button"
            >
              ✨ {isArabic ? 'البحث الذكي' : 'AI Search'}
            </button>
            <button
              className={mode === 'traditional' ? 'mode-button active' : 'mode-button'}
              onClick={() => setMode('traditional')}
              type="button"
            >
              ☷ {isArabic ? 'البحث التقليدي' : 'Traditional Search'}
            </button>
          </div>

          {message && <p className="search-message" role="status">{message}</p>}
          <p className="search-caption">
            {scope === 'global'
              ? (isArabic ? '🌍 بحث مفتوح للسودان والعالم' : '🌍 Search across Sudan and the world')
              : (isArabic ? '🇸🇩 تركيز على المحتوى السوداني' : '🇸🇩 Focus on Sudanese content')}
          </p>
        </div>
      </section>

      <section className="features">
        <article className="feature-card">
          <span className="feature-icon">📚</span>
          <h3>{isArabic ? 'مصادر موثوقة' : 'Trusted Sources'}</h3>
          <p>{isArabic ? 'معلومات دقيقة وروابط للمصادر الأصلية' : 'Accurate information and original source links'}</p>
        </article>
        <article className="feature-card">
          <span className="feature-icon">🌍</span>
          <h3>{isArabic ? 'بحث عالمي' : 'Worldwide Search'}</h3>
          <p>{isArabic ? 'اكتشف محتوى من السودان والعالم' : 'Discover content from Sudan and around the world'}</p>
        </article>
        <article className="feature-card">
          <span className="feature-icon">⚡</span>
          <h3>{isArabic ? 'تجربة سهلة' : 'Simple Experience'}</h3>
          <p>{isArabic ? 'واجهة واضحة بالعربية والإنجليزية' : 'A clear Arabic and English interface'}</p>
        </article>
      </section>

      <footer className="footer">
        <div className="footer-ad">
          <strong>{isArabic ? 'للإعلان على سوداسيرش' : 'Advertise on SUDASEARCH'}</strong>
          <span>
            {isArabic ? 'تواصل مع المطور عبر واتساب:' : 'Contact the developer on WhatsApp:'}
          </span>
          <a href="https://wa.me/249969557788" target="_blank" rel="noopener noreferrer">
            {isArabic ? '249969557788' : '+249 96 955 7788'}
          </a>
        </div>
        <div className="footer-rights">
          © {isArabic ? 'جميع الحقوق محفوظة' : 'All Rights Reserved'} 2026–2027
        </div>
        <div className="footer-brand">SUDASEARCH — سوداسيرش</div>
      </footer>
    </main>
  )
}

export default App
