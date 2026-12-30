import '@fontsource/andika/latin-400.css'
import '@fontsource/andika/latin-700.css'
import { createRoot } from 'react-dom/client'
import { App } from './app/App.tsx'
import { paintGrain } from './app/grain.ts'
import './app/styles.css'
import { workOffline } from './app/offline.ts'
import { keepUpToDate } from './app/update.ts'
import { settlePage } from './core/page.ts'

keepUpToDate()
workOffline()
settlePage()
paintGrain()
const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
