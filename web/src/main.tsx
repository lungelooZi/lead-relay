import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const stages = ['New enquiry', 'Contacted', 'Follow-up due', 'Booked', 'Closed'] as const
type Stage = typeof stages[number]
type Lead = {
  id: number
  name: string
  service: string
  suburb: string
  message: string
  stage: Stage
  created_at: string
  stage_changed_at: string | null
}

async function request<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const response = await fetch('/api/leads' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new Error('Could not save or load the enquiry. Check the details and try again.')
  return response.json()
}

function time(value: string) {
  const utcValue = /Z$|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z'
  return new Intl.DateTimeFormat('en-ZA', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg',
  }).format(new Date(utcValue))
}

function App() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [selected, setSelected] = useState<number>()
  const [view, setView] = useState('Leads')
  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const lead = leads.find(item => item.id === selected)

  useEffect(() => {
    request<Lead[]>('').then(items => {
      setLeads(items)
      setSelected(items[0]?.id)
    }).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false))
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const created = await request<Lead>('', 'POST', Object.fromEntries(new FormData(event.currentTarget)))
      setLeads(items => [created, ...items])
      setSelected(created.id)
      setView('Leads')
      setShowForm(false)
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function updateStage(id: number, stage: Stage) {
    setBusy(true)
    setError('')
    try {
      const updated = await request<Lead>('/' + id + '/stage', 'PATCH', { stage })
      setLeads(items => items.map(item => item.id === id ? updated : item))
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function openLead(id: number) {
    setSelected(id)
    setView('Leads')
  }

  return <>
    <header><div className="brand"><span className="mark">✧</span> Lead Follow-Up</div>
      <nav aria-label="Workspace">{['Today', 'Leads', 'Pipeline'].map(name =>
        <button key={name} aria-current={view === name ? 'page' : undefined} onClick={() => setView(name)}>{name}</button>
      )}</nav>
    </header>
    <main>
      <div className="page-title">
        <h1>{view === 'Leads' ? 'Lead workspace' : view}</h1>
        <button className="primary" onClick={() => setShowForm(true)}>+ New enquiry</button>
      </div>
      {error && !showForm && <p className="error" role="alert">{error}</p>}
      {loading ? <p role="status">Loading enquiries…</p> : view === 'Leads' ? <div className="workspace">
        <aside className="panel">
          <h2>Leads <span className="count">{leads.length}</span></h2>
          {leads.map(item => <button className="lead-row" key={item.id} aria-pressed={selected === item.id} onClick={() => openLead(item.id)}>
            <strong>{item.name}</strong><span>{item.service} · {item.suburb}</span>
          </button>)}
          {!leads.length && <p className="muted">Create an enquiry to get started.</p>}
        </aside>
        <section className="panel conversation">
          {lead ? <>
            <div className="lead-heading"><div><h2>{lead.name}</h2><p className="muted">{lead.service} · {lead.suburb}</p></div>
              <select aria-label="Lead stage" disabled={busy} value={lead.stage} onChange={event => void updateStage(lead.id, event.target.value as Stage)}>
                {stages.map(stage => <option key={stage}>{stage}</option>)}
              </select>
            </div>
            <div className="message">{lead.message}</div>
            <p className="muted timestamp">{time(lead.created_at)} SAST</p>
            <div className="activity"><h3>Activity</h3><ul>
              <li>Enquiry received <span>{time(lead.created_at)}</span></li>
              {lead.stage_changed_at && <li>Stage updated to {lead.stage} <span>{time(lead.stage_changed_at)}</span></li>}
            </ul></div>
          </> : <p className="muted">Select a lead to see its enquiry.</p>}
        </section>
        <aside className="panel">
          <h2>AI assistant</h2>
          <div className="agent-card"><span className="mark pale">✧</span>
            <h3>Agent starts on Day 2</h3>
            <p className="muted">Suggested next actions and customer drafts will appear here once the agent is connected.</p>
          </div>
        </aside>
      </div> : <div className="pipeline">
        {(view === 'Today' ? ['New enquiry', 'Follow-up due'] : stages).map(stage => {
          const items = leads.filter(item => item.stage === stage)
          return <section className="panel" key={stage}><h2>{stage} <span className="count">{items.length}</span></h2>
            {items.map(item => <button className="lead-row" key={item.id} onClick={() => openLead(item.id)}>
              <strong>{item.name}</strong><span>{item.service} · {item.suburb}</span>
            </button>)}
            {!items.length && <p className="muted">No leads in this stage.</p>}
          </section>
        })}
      </div>}
    </main>
    {showForm && <EnquiryDialog busy={busy} error={error} close={() => { setShowForm(false); setError('') }} save={save} />}
  </>
}

function EnquiryDialog({ busy, error, close, save }: {
  busy: boolean
  error: string
  close: () => void
  save: (event: FormEvent<HTMLFormElement>) => void
}) {
  return <dialog ref={dialog => { if (dialog && !dialog.open) dialog.showModal() }} aria-labelledby="enquiry-title"
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <form onSubmit={save}>
      <h2 id="enquiry-title">New enquiry</h2>
      <label>Customer name<input name="name" autoFocus required maxLength={100} /></label>
      <label>Service<select name="service"><option>Deep cleaning</option><option>Move-out clean</option><option>Regular cleaning</option></select></label>
      <label>Suburb<input name="suburb" required maxLength={100} /></label>
      <label>Customer message<textarea name="message" required maxLength={2000} rows={4} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save enquiry'}</button></div>
    </form>
  </dialog>
}

createRoot(document.getElementById('root')!).render(<App />)
