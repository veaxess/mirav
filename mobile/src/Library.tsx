/// <reference types="vite/client" />
import { useEffect, useRef, useState } from 'react'
import { families, render } from '../../src/renderer/renderer.ts'
import { searchDictionary } from '../../src/language/vocabulary.ts'
import grammar from '../../language/grammar.md?raw'
import writing from '../../language/writing.md?raw'
import './Library.css'

// Desktop controls and keyboard optimization are not part of the phone writing guide.
const scriptGuide = writing.split('## Writer')[0]
const images = import.meta.glob<string>('../../reference/{alphabet,grammar,reading}/*.png', {
  eager: true, query: '?url', import: 'default',
})
const plates = Object.entries(images).map(([path, url]) => {
  const [, group, file] = path.match(/reference\/(\w+)\/(.+)\.png$/)!
  const name = file.replace(/-/g, ' ').replace(/^level I/, 'Level I')
  return { url, group, name: name[0].toUpperCase() + name.slice(1) }
})
type Plate = typeof plates[number]
type OpenPlate = (plate: Plate) => void

function cells(row: string) {
  return row.slice(1, -1).split('|').map(cell => cell.trim())
}

const passages = grammar.split(/^#{2,3} /m).flatMap(section => {
  const file = section.match(/\(\.\.\/reference\/reading\/([^)]+)\)/)?.[1]
  if (!file) return []
  const title = section.split('\n')[0].split(': ').at(-1)
  const rows = section.split('\n').filter(line => line.startsWith('|')).map(cells)
  const script = rows[0].indexOf('Level I')
  const lines = rows.slice(2).map(row => ({
    speaker: script ? row[0] : '', text: row[script].replace(/`/g, ''), english: row[script + 1],
  }))
  return [{ title, lines, plate: plates.find(p => p.url === images[`../../reference/reading/${file}`]) }]
})

const vowels = families[0].pairs.flat()
const entryCount = searchDictionary('').reduce((sum, group) => sum + group.entries.length, 0)
const sections = {
  Alphabet: '28 letters · 14 pairs', Dictionary: `${entryCount} entries`,
  Grammar: 'Word forms, sentences and questions', Writing: 'Strokes, joins and vowel marks',
  Passages: `${passages.length} illustrated readings`, Illustrations: `${plates.length} reference sheets`,
}
type Section = keyof typeof sections

function Script({ text, size = 18 }: { text: string; size?: number }) {
  const { svg, width } = render(text)
  return <span className="lib-script" role="img" aria-label={text} style={{ width: width * size / 72 }}
    dangerouslySetInnerHTML={{ __html: svg }} />
}

function Alphabet() {
  const [sound, select] = useState('m')
  const vowel = vowels.includes(sound)
  const forms = vowel ? [sound, 'm' + sound, 'p' + sound, 't' + sound] : vowels.map(v => sound + v)
  return <>
    <p>Tap a letter to see its vowel forms. Each dot changes the sound.</p>
    <div className="lib-forms" aria-live="polite">
      <small>{vowel ? `/${sound}/ · Alone and attached` : `/${sound}/ · With each vowel`}</small>
      <div>{forms.map(form => <span key={form}><Script text={form} size={25} />{form}</span>)}</div>
    </div>
    {families.map(({ name, pairs }) => <section key={name}>
      <h3>{name} <small>{pairs.length * 2}</small></h3>
      <div className="lib-pairs">{pairs.map(pair => <div key={pair[0]}>{pair.map(letter =>
        <button key={letter} aria-pressed={sound === letter} onClick={() => select(letter)}>
          <Script text={letter} size={24} />{letter}
        </button>)}</div>)}</div>
    </section>)}
    <p>Full vowels start a word or follow another vowel. After a consonant, the plain vowel goes above and its dotted partner goes below.</p>
  </>
}

function Dictionary() {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(40)
  const groups = searchDictionary(query)
  const count = groups.reduce((total, group) => total + group.entries.length, 0)
  let remaining = limit
  return <>
    <div className="lib-search">
      <input type="search" aria-label="Search dictionary" placeholder="Search Level I or English" value={query}
        autoCapitalize="none" spellCheck={false} onChange={event => { setQuery(event.target.value); setLimit(40) }} />
      <small aria-live="polite">{count} {count === 1 ? 'match' : 'matches'}</small>
    </div>
    {!count && <p>No matches. Try an English word or a shorter spelling.</p>}
    {groups.map(({ label, entries }) => {
      if (remaining <= 0) return null
      const visible = entries.slice(0, remaining)
      remaining -= visible.length
      return <section key={label}><h3>{label}</h3>
        {visible.map(({ form, meaning }) => <div className="lib-entry" key={form}>
          <div><Script text={form} /></div><div><strong>{form}</strong><br />{meaning}</div>
        </div>)}
      </section>
    })}
    {count > limit && <button className="lib-action" onClick={() => setLimit(limit + 40)}>Show more · {count - limit} left</button>}
  </>
}

// Only the inline formatting and block types used by the two local handbooks.
function inline(text: string, open: OpenPlate) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (i % 2 === 0) return part
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
    const [label, path] = part.slice(1, -1).split('](')
    const plate = plates.find(p => p.url === images['../' + path])
    return plate ? <button key={i} className="lib-link" onClick={() => open(plate)}>{label}</button> : label
  })
}

function Handbook({ source, open }: { source: string; open: OpenPlate }) {
  function blocks(body: string) {
    const chunks = body.match(/```[\s\S]*?```|[^\n]+(?:\n[^\n]+)*/g) ?? []
    return chunks.map((block, i) => {
      const lines = block.split('\n')
      if (block.startsWith('```')) return <pre key={i}>{lines.slice(1, -1).join('\n')}</pre>
      if (block.startsWith('### ')) return <h3 key={i}>{block.slice(4)}</h3>
      if (block.startsWith('- ')) return <ul key={i}>{lines.map((line, j) => <li key={j}>{inline(line.slice(2), open)}</li>)}</ul>
      if (block.startsWith('|')) return <div key={i} className="lib-table"><table>
        <thead><tr>{cells(lines[0]).map((cell, j) => <th key={j}>{inline(cell, open)}</th>)}</tr></thead>
        <tbody>{lines.slice(2).map((line, j) => <tr key={j}>{cells(line).map((cell, k) =>
          <td key={k}>{inline(cell, open)}</td>)}</tr>)}</tbody>
      </table></div>
      return <p key={i}>{inline(block, open)}</p>
    })
  }
  const [intro, ...chapters] = source.replace(/\r/g, '').split(/^## /m)
  return <article>{blocks(intro.slice(intro.indexOf('\n')))}
    {chapters.map(chapter => {
      const [title, ...body] = chapter.split('\n')
      return <details key={title}><summary>{title}</summary>{blocks(body.join('\n'))}</details>
    })}
  </article>
}

function Passages({ open }: { open: OpenPlate }) {
  const [translate, setTranslate] = useState(true)
  return <>
    <label className="lib-toggle"><input type="checkbox" checked={translate} onChange={e => setTranslate(e.target.checked)} /> English translations</label>
    {passages.map(({ title, lines, plate }, i) => <details key={title} open={i === 0}>
      <summary>{title}</summary>
      {plate && <button className="lib-link" onClick={() => open(plate)}>View original sheet</button>}
      {lines.map(({ speaker, text, english }, j) => <div className="lib-line" key={j}>
        <div className="lib-scroll"><Script text={text} size={20} /></div>
        <strong>{speaker && `${speaker} · `}{text}</strong>
        {translate && <div>{english}</div>}
      </div>)}
    </details>)}
  </>
}

function Gallery({ open }: { open: OpenPlate }) {
  return <>{['alphabet', 'grammar', 'reading'].map(group => <section key={group}>
    <h3>{group}</h3><div className="lib-gallery">
      {plates.filter(p => p.group === group).map(p => <button key={p.url} onClick={() => open(p)}>
        <img src={p.url} alt="" loading="lazy" />{p.name}
      </button>)}
    </div>
  </section>)}</>
}

function Viewer({ plate, close }: { plate: Plate; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} className="lib-viewer" aria-label={plate.name} onCancel={close}>
    <header><strong>{plate.name}</strong><button onClick={close}>Close</button></header>
    <div className="lib-canvas"><img src={plate.url} alt={plate.name} style={{ width: `${zoom * 100}%` }} /></div>
    <footer>
      <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom - 0.5)}>−</button>
      <button aria-label="Reset zoom" onClick={() => setZoom(1)}>{zoom * 100}%</button>
      <button aria-label="Zoom in" disabled={zoom === 6} onClick={() => setZoom(zoom + 0.5)}>+</button>
    </footer>
  </dialog>
}

export function Library({exit}:{exit:()=>void}) {
  const [page, setPage] = useState<Section | null>(null)
  const [plate, setPlate] = useState<Plate | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    function back(event: Event) {
      event.preventDefault()
      if (plate) setPlate(null)
      else if (page) navigate(null)
      else exit()
    }
    window.addEventListener('mirav-back', back)
    return () => window.removeEventListener('mirav-back', back)
  }, [page, plate, exit])

  function navigate(next: Section | null) {
    setPage(next)
    title.current?.scrollIntoView({ block: 'nearest' })
  }

  return <div className="mirav-lib">
    <div className="lib-title"><h1 ref={title}>Library</h1><small>Level I</small></div>
    {!page ? <div className="lib-index">
      {(Object.keys(sections) as Section[]).map((name, i) => <button key={name} onClick={() => navigate(name)}>
        <small>0{i + 1}</small><span><strong>{name}</strong><span>{sections[name]}</span></span>
        <span aria-hidden="true">›</span>
        {name === 'Alphabet' && <Script text="a o p b t d m w l r" size={17} />}
      </button>)}
    </div> : <>
      <div className="lib-bar"><button onClick={() => navigate(null)}>‹ Back</button><h2>{page}</h2></div>
      {page === 'Alphabet' && <Alphabet />}
      {page === 'Dictionary' && <Dictionary />}
      {page === 'Grammar' && <Handbook source={grammar} open={setPlate} />}
      {page === 'Writing' && <Handbook source={scriptGuide} open={setPlate} />}
      {page === 'Passages' && <Passages open={setPlate} />}
      {page === 'Illustrations' && <Gallery open={setPlate} />}
    </>}
    {plate && <Viewer plate={plate} close={() => setPlate(null)} />}
  </div>
}
