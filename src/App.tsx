
import { useEffect, useState } from 'react'
import './App.css'

type Language = 'ar' | 'en'
type Theme = 'light' | 'dark'
type SearchMode = 'ai' | 'traditional'

function App() {
  const [language, setLanguage] = useState<Language>(() =>
    (localStorage.getItem('sudasearch-language') as Language) || 'ar'
  )
  const [theme, setTheme] = useState<Theme>(() =>
    (localStorage.getItem('sudasearch-theme') as Theme) || 'light'
  )
  const [mode, setMode] = useState<SearchMode>('ai')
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
        ? 'واجهة البحث جاهزة، وسيتم ربط محرك البحث في المرحلة القادمة.'
        : 'The search interface is ready. The search engine will be connected in the next phase.'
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

          <button
            className="language-button"
            onClick={() => setLanguage(isArabic ? 'en' : 'ar')}
          >
            {isArabic ? 'English' : 'العربية'}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <div className="hero-mark">🇸🇩</div>
          <h1>{isArabic ? 'سوداسيرش' : 'SUDASEARCH'}</h1>

          <h2>
            {isArabic
              ? 'ابحث بذكاء... واكتشف السودان'
              : 'Search smarter... Discover Sudan'}
          </h2>

          <p>
            {isArabic
              ? 'محرك بحثك للمعلومات والمصادر'
              : 'Your search engine for knowledge and sources'}
          </p>

          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setMessage('')
              }}
              placeholder={
                isArabic ? 'اكتب ما تريد البحث عنه...' : 'What are you looking for?'
              }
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

          {message && <p className="search-message">{message}</p>}

          <p className="search-caption">
            🇸🇩{' '}
            {isArabic
              ? 'ابدأ البحث في المحتوى السوداني والعربي والعالمي'
              : 'Explore Sudanese, Arabic and global content'}
          </p>
        </div>
      </section>

      <section className="features">
        <article className="feature-card">
          <span className="feature-icon">📚</span>
          <h3>{isArabic ? 'مصادر موثوقة' : 'Trusted Sources'}</h3>
          <p>
            {isArabic
              ? 'معلومات دقيقة وروابط للمصادر الأصلية'
              : 'Accurate information and original source links'}
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-icon">⚡</span>
          <h3>{isArabic ? 'بحث أسرع' : 'Faster Search'}</h3>
          <p>
            {isArabic
              ? 'نتائج مفيدة وتجربة بحث سهلة'
              : 'Useful results and a simple search experience'}
          </p>
        </article>
      </section>

      <footer className="footer">
        {isArabic ? 'سوداسيرش — معاً نحو معرفة أوسع ❤️' : 'SUDASEARCH — Together towards broader knowledge ❤️'}
      </footer>
    </main>
  )
}

export default App
