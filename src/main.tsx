import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { initLocaleFromStorage } from './i18n/initLocale'
import { LocaleProvider } from './i18n/LocaleProvider'
import { ThemeProvider } from './theme/ThemeProvider'
import { initThemeFromStorage } from './theme/initTheme'
import { GpuInfoDatabaseProvider } from './gpuInfo/GpuInfoDatabaseContext'

initThemeFromStorage()
initLocaleFromStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <ThemeProvider>
        <GpuInfoDatabaseProvider>
          <App />
        </GpuInfoDatabaseProvider>
      </ThemeProvider>
    </LocaleProvider>
  </StrictMode>,
)
