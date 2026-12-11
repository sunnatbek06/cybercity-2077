import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react'
import { asset, districtById, districts } from '../data/districts'
import type { District, DistrictId } from '../data/districts'
import { useCity } from '../lib/store'
import { DistrictIcon, districtTint } from './identity'

export function Article({ district, onRelated }: { district: District; onRelated: (id: DistrictId) => void }) {
  return (
    <div className="article-copy">
      <section><h3>Overview</h3><p>{district.overview}</p></section>
      <section><h3>Key innovations</h3><ul>{district.innovations.map(item => <li key={item}>{item}</li>)}</ul></section>
      <section><h3>Real-world applications</h3><p>{district.applications}</p></section>
      <section><h3>Benefits</h3><p>{district.benefits}</p></section>
      <section><h3>Challenges</h3><p>{district.challenges}</p></section>
      <section><h3>Historical development</h3><p>{district.history}</p></section>
      <section className="future-note"><h3>Future possibilities <span>2077 scenario</span></h3><p>{district.future}</p></section>
      <section>
        <h3>Related technologies</h3>
        <div className="related-links">
          {district.related.map(id => <button className="text-button" key={id} onClick={() => onRelated(id)}>
            <DistrictIcon id={id} size={14} />{districtById[id].category}
          </button>)}
        </div>
      </section>
      <section>
        <h3>Sources</h3>
        <ul className="source-list">{district.sources.map(source => (
          <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title} <ArrowUpRight size={13} aria-hidden="true" /><span className="visually-hidden"> (opens in a new tab)</span></a></li>
        ))}</ul>
      </section>
    </div>
  )
}

type Filter = '' | DistrictId

export function KnowledgeBase() {
  const [query, setQuery] = useState('')
  const [districtFilter, setDistrictFilter] = useState<Filter>('')
  const [category, setCategory] = useState('')
  const [selection, setSelection] = useState<DistrictId | null>(null)
  const openDistrict = useCity(state => state.openDistrict)
  const normalized = query.trim().toLowerCase()
  const results = districts.filter(district => {
    const searchable = [
      district.name, district.category, district.summary, district.overview, district.applications,
      district.history, district.future, district.lab, ...district.innovations,
    ].join(' ').toLowerCase()
    return (!districtFilter || district.id === districtFilter) && (!category || category === district.category)
      && normalized.split(/\s+/).every(segment => searchable.includes(segment))
  })

  if (selection) {
    const district = districtById[selection]
    return (
      <div className="knowledge-article" style={districtTint(district)}>
        <button className="text-button" onClick={() => setSelection(null)}><ArrowLeft size={15} /> Database index</button>
        <div className="knowledge-article-heading">
          <DistrictIcon id={selection} size={25} />
          <div><p>SECTOR {district.number} / {district.name}</p><h3>{district.category}</h3></div>
        </div>
        <Article district={district} onRelated={setSelection} />
        <button className="primary-button" onClick={() => openDistrict(selection, false)}>Open district and lab <ArrowUpRight size={16} /></button>
      </div>
    )
  }

  return (
    <>
      <p className="panel-lede">Browse the science behind the city. Every entry includes applications, a fictional 2077 scenario and references.</p>
      <div className="database-filters">
        <label className="field-label database-search">Search technologies
          <div className="input-icon"><Search size={17} /><input type="search" value={query} placeholder="Try gravity, sensors or storage" onChange={event => setQuery(event.target.value)} /></div>
        </label>
        <label className="field-label">District
          <select value={districtFilter} onChange={event => setDistrictFilter(event.target.value as Filter)}>
            <option value="">All districts</option>
            {districts.map(district => <option value={district.id} key={district.id}>{district.name}</option>)}
          </select>
        </label>
        <label className="field-label">Category
          <select value={category} onChange={event => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {districts.map(district => <option key={district.id}>{district.category}</option>)}
          </select>
        </label>
      </div>
      <p className="result-count" aria-live="polite">{results.length} {results.length === 1 ? 'entry' : 'entries'}</p>
      {results.length === 0 && <p className="panel-lede">No entries match these filters.</p>}
      <div className="knowledge-grid">
        {results.map(district => (
          <button className="knowledge-card" key={district.id} style={districtTint(district)} onClick={() => setSelection(district.id)}>
            <img src={asset(`${district.id}.webp`)} alt="" decoding="async" loading="lazy" />
            <span><small>{district.name}</small><strong>{district.category}</strong><small>{district.summary}</small></span>
            <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
    </>
  )
}
