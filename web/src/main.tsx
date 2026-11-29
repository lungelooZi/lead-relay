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
  const [form, setForm] = useState<'new' | Lead>()
  const [query, setQuery] = useState('')
  const [stageFilter, setStageFilter] = useState<Stage | ''>('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const term = query.trim().toLowerCase()
  const visibleLeads = leads.filter(item =>
    (!stageFilter || item.stage === stageFilter) &&
    [item.name, item.service, item.suburb].some(value => value.toLowerCase().includes(term))
  )
  const lead = visibleLeads.find(item => item.id === selected) ?? visibleLeads[0]

  useEffect(() => {
    request<Lead[]>('').then(items => {
      setLeads(items)
      setSelected(items[0]?.id)
    }).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false))
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    setBusy(true)
    setError('')
    try {
      const editing = form !== 'new'
      const details = Object.fromEntries(new FormData(event.currentTarget))
      const saved = await request<Lead>(editing ? '/' + form.id : '', editing ? 'PUT' : 'POST', details)
      setLeads(items => editing ? items.map(item => item.id === saved.id ? saved : item) : [saved, ...items])
      openLead(saved.id)
      setNotice(editing ? 'Enquiry updated.' : 'Enquiry saved.')
      setForm(undefined)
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
    setQuery('')
    setStageFilter('')
    setSelected(id)
    setView('Leads')
  }

  return <>
    <header><div className="brand"><span className="mark">✧</span> Lead Relay</div>
      <nav aria-label="Workspace">{['Today', 'Leads', 'Pipeline'].map(name =>
        <button key={name} aria-current={view === name ? 'page' : undefined} onClick={() => setView(name)}>{name}</button>
      )}</nav>
    </header>
    <main>
      <div className="page-title">
        <h1>{view === 'Leads' ? 'Lead workspace' : view}</h1>
        <button className="primary" disabled={busy || loading} onClick={() => { setError(''); setNotice(''); setForm('new') }}>+ New enquiry</button>
      </div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && !form && <p className="error" role="alert">{error}</p>}
      {loading ? <p role="status">Loading enquiries…</p> : view === 'Leads' ? <div className="workspace">
        <aside className="panel">
          <h2>Leads <span className="count">{leads.length}</span></h2>
          <div className="lead-filters">
            <input type="search" aria-label="Search leads by name, service or suburb" placeholder="Search leads" value={query} onChange={event => setQuery(event.target.value)} />
            <select aria-label="Filter by stage" value={stageFilter} onChange={event => setStageFilter(event.target.value as Stage | '')}>
              <option value="">All stages</option>
              {stages.map(stage => <option key={stage}>{stage}</option>)}
            </select>
          </div>
          {visibleLeads.map(item => <button className="lead-row" key={item.id} aria-pressed={lead?.id === item.id} onClick={() => setSelected(item.id)}>
            <strong>{item.name}</strong><span>{item.service} · {item.suburb}</span>
          </button>)}
          {leads.length > 0 && !visibleLeads.length && <p className="muted">No leads match your search and filters.</p>}
          {!leads.length && <p className="muted">Create an enquiry to get started.</p>}
        </aside>
        <section className="panel conversation">
          {lead ? <>
            <div className="lead-heading"><div><h2>{lead.name}</h2><p className="muted">{lead.service} · {lead.suburb}</p></div>
              <select aria-label="Lead stage" disabled={busy} value={lead.stage} onChange={event => void updateStage(lead.id, event.target.value as Stage)}>
                {stages.map(stage => <option key={stage}>{stage}</option>)}
              </select>
            </div>
            <button className="edit-enquiry" disabled={busy} onClick={() => { setError(''); setNotice(''); setForm(lead) }}>Edit enquiry</button>
            <div className="message">{lead.message}</div>
            <p className="muted timestamp">{time(lead.created_at)} SAST</p>
            <div className="activity"><h3>Activity</h3><ul>
              <li>Enquiry received <span>{time(lead.created_at)}</span></li>
              {lead.stage_changed_at && <li>Stage updated to {lead.stage} <span>{time(lead.stage_changed_at)}</span></li>}
            </ul></div>
          </> : <p className="muted">Select a lead to see its enquiry.</p>}
        </section>
        <aside className="panel">
          <h2>Follow-up assistant</h2>
          {lead ? <FollowUpAssistant key={JSON.stringify([lead.id, lead.service, lead.message, lead.stage])} leadId={lead.id} disabled={busy} />
            : <p className="muted">Select an enquiry to get a suggestion.</p>}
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
    {form && <EnquiryDialog lead={form === 'new' ? undefined : form} busy={busy} error={error} close={() => { setForm(undefined); setError('') }} save={save} />}
  </>
}

const actionLabels = {
  ask_bedrooms: 'Ask for the bedroom count',
  propose_callback: 'Review callback request',
  review_quote: 'Review quote request',
  handoff: 'Review with a teammate',
  no_action: 'No follow-up needed',
}

type Suggestion = {
  action: keyof typeof actionLabels
  reason: string
  draft: string | null
}

function FollowUpAssistant({ leadId, disabled }: { leadId: number; disabled: boolean }) {
  const [suggestion, setSuggestion] = useState<Suggestion>()
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  async function suggest() {
    setLoading(true)
    setFailed(false)
    try {
      setSuggestion(await request<Suggestion>('/' + leadId + '/suggestion'))
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return <div className="agent-card">
    <button type="button" className="primary" onClick={suggest} disabled={disabled || loading || !!suggestion}>
      {loading ? 'Checking enquiry…' : 'Suggest next action'}
    </button>
    {failed && <p className="error" role="alert">Could not get a suggestion. Try again.</p>}
    {suggestion && <div role="status">
      <h3>{actionLabels[suggestion.action]}</h3>
      <p className="muted">{suggestion.reason}</p>
      {suggestion.draft && <><h4>Customer draft</h4><div className="message">{suggestion.draft}</div></>}
    </div>}
  </div>
}

function EnquiryDialog({ lead, busy, error, close, save }: {
  lead?: Lead
  busy: boolean
  error: string
  close: () => void
  save: (event: FormEvent<HTMLFormElement>) => void
}) {
  return <dialog ref={dialog => { if (dialog && !dialog.open) dialog.showModal() }} aria-labelledby="enquiry-title"
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <form onSubmit={save}>
      <h2 id="enquiry-title">{lead ? 'Edit enquiry' : 'New enquiry'}</h2>
      <label>Customer name<input name="name" defaultValue={lead?.name} autoFocus required maxLength={100} /></label>
      <label>Service<select name="service" defaultValue={lead?.service}>
        {lead && !['Deep cleaning', 'Move-out clean', 'Regular cleaning'].includes(lead.service) && <option>{lead.service}</option>}<option>Deep cleaning</option><option>Move-out clean</option><option>Regular cleaning</option></select></label>
      <label>Suburb<input name="suburb" defaultValue={lead?.suburb} required maxLength={100} /></label>
      <label>Customer message<textarea name="message" defaultValue={lead?.message} required maxLength={2000} rows={4} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save enquiry'}</button></div>
    </form>
  </dialog>
}

createRoot(document.getElementById('root')!).render(<App />)
