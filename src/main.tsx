import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/index.css'
import { initWebVitals, consoleReporter, onWebVitals } from './utils/webVitals'
import { initializeClientConfig, nvestClientConfig } from './config/client'
import { initializeTheme } from './components/ui/ThemeSwitcher'

// Initialize Nvest client config (core app = Nvest)
initializeClientConfig(nvestClientConfig)

// Initialize theme AFTER client config is set
initializeTheme()

// Initialize Web Vitals monitoring
initWebVitals()

// Log Web Vitals to console in development
if (import.meta.env.DEV) {
    onWebVitals(consoleReporter)
}

// Initialize dark mode from sessionStorage before React renders
const initDarkMode = () => {
    const saved = sessionStorage.getItem('dark-mode')
    const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches

    if (saved === 'true' || (!saved && prefersDark)) {
        document.documentElement.classList.add('dark')
    } else {
        document.documentElement.classList.remove('dark')
    }
}

initDarkMode()

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
