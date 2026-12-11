import { createRoot } from 'react-dom/client'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/orbitron'
import '@fontsource/ibm-plex-mono/latin-400.css'
import App from './App'
import './styles/base.css'
import './styles/city.css'
import './styles/panels.css'

createRoot(document.getElementById('root')!).render(<App />)
