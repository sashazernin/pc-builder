import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { LanguageSelect } from './components/LanguageSelect'
import { PcBuildPage } from './components/PcBuildPage'
import { ThemeToggle } from './components/ThemeToggle'
import { useLocale } from './i18n/LocaleProvider'
import { TestPage } from './pages/TestPage'
import './App.css'

function App() {
  const { t } = useLocale()
  const isDev = import.meta.env.DEV
  const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined

  return (
    <BrowserRouter basename={routerBasename}>
      <div className="app">
        <header className="app-header">
          <h1 className="app-header__title">
            <span className="app-header__title-brand">
              <img
                className="app-header__icon"
                src={`${import.meta.env.BASE_URL}favicon.ico`}
                alt=""
                width={36}
                height={36}
                decoding="async"
              />
              <span className="app-header__title-text">{t('appTitle')}</span>
            </span>
          </h1>
          <div className="app-header__actions">
            {isDev ? (
              <Link to="/test" className="app-header__dev-link header-control">
                Test
              </Link>
            ) : null}
            <LanguageSelect />
            <ThemeToggle />
          </div>
        </header>
        <Routes>
          <Route path="/" element={<PcBuildPage />} />
          <Route
            path="/test"
            element={isDev ? <TestPage /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App