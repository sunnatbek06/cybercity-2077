import { useState } from 'react'
import { Menu, Settings2, Volume2, VolumeX, X } from 'lucide-react'
import { playCue, toggleAudio } from '../lib/audio'
import { useCity } from '../lib/store'
import type { Panel } from '../lib/store'
import { Brand } from './identity'

const links: { label: string; panel: Panel | null }[] = [
  { label: 'Explore', panel: null },
  { label: 'Districts', panel: 'districts' },
  { label: 'Technology Database', panel: 'database' },
  { label: 'Mission Log', panel: 'mission' },
  { label: 'About', panel: 'about' },
]

export function Header() {
  const panel = useCity(state => state.panel)
  const setPanel = useCity(state => state.setPanel)
  const audio = useCity(state => state.audio)
  const worldStatus = useCity(state => state.worldStatus)
  const [mobileMenu, setMobileMenu] = useState(false)

  const navigate = (destination: Panel | null) => {
    playCue()
    setPanel(destination)
    setMobileMenu(false)
  }

  return (
    <header className="site-header">
      <button className="brand-link" onClick={() => navigate(null)} aria-label="Cybercity 2077 home"><Brand /></button>
      <nav aria-label="Main navigation" className={`main-nav ${mobileMenu ? 'main-nav--open' : ''}`} id="main-navigation">
        {links.map(link => (
          <button key={link.label} className="nav-link" aria-current={panel === link.panel ? 'page' : undefined} onClick={() => navigate(link.panel)}>
            {link.label}
          </button>
        ))}
      </nav>
      <div className="header-system">
        <span className="network-status" title="Fictional city network status">
          <span className={`status-dot ${worldStatus === 'unavailable' ? 'status-dot--offline' : ''}`} />
          {worldStatus === 'unavailable' ? 'DIRECTORY MODE' : 'SYSTEM ONLINE'}
        </span>
        <div className="header-tools">
          <button type="button" className="icon-button" title={audio === 'on' ? 'Mute audio' : 'Enable audio'}
            aria-label={audio === 'on' ? 'Mute audio' : 'Enable audio'} aria-pressed={audio === 'on'} onClick={() => void toggleAudio()}>
            {audio === 'on' ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button type="button" className="icon-button" title="Settings" aria-label="Settings" onClick={() => navigate('settings')}><Settings2 size={17} /></button>
          <button type="button" className="icon-button mobile-menu-toggle" title="Toggle navigation" aria-label="Toggle navigation"
            aria-expanded={mobileMenu} aria-controls="main-navigation" onClick={() => setMobileMenu(open => !open)}>
            {mobileMenu ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}
