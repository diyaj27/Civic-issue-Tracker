import { useState, useEffect, useRef } from 'react'

const CATS = { POTHOLE: 'Pothole / Road damage', GARBAGE: 'Garbage / Waste', WATER_LEAK: 'Water leakage', STREETLIGHT: 'Street light', DRAINAGE: 'Drainage', OTHER: 'Other' }
const ST = {
  PENDING: ['Pending', '#d97706', 'bg-amber-100 text-amber-800'], ACCEPTED: ['Accepted', '#2563eb', 'bg-blue-100 text-blue-800'],
  IN_PROGRESS: ['In progress', '#7c3aed', 'bg-violet-100 text-violet-800'], COMPLETED: ['Completed', '#16a34a', 'bg-green-100 text-green-800'],
  REJECTED: ['Rejected', '#dc2626', 'bg-red-100 text-red-800']
}
const TC = { success: 'border-green-500', error: 'border-red-500', warning: 'border-amber-500', info: 'border-blue-500' }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const inp = 'w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400'
const btn = 'bg-indigo-600 text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50'

async function call(url, opts = {}, token) {
  const r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) } })
  if (r.ok) return r.json()
  let m = ''; try { m = (await r.json()).message } catch { /* no body */ }
  const e = new Error(m || 'Request failed (' + r.status + ')'); e.status = r.status; throw e
}
const Badge = ({ s }) => <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ST[s]?.[2] || ''}`}>{ST[s]?.[0] || s}</span>
const Box = ({ children, className = '' }) => <div className={`bg-white rounded-xl shadow-sm border border-slate-200 ${className}`}>{children}</div>
const Stat = ({ label, value, color = 'text-slate-900' }) => <Box className="p-4 text-center"><div className={`text-3xl font-bold ${color}`}>{value ?? '-'}</div><div className="text-xs text-slate-500 mt-1">{label}</div></Box>

function MapView({ items = [], onPick, picked, height = 360 }) {
  const el = useRef(), map = useRef(), layer = useRef(), pin = useRef(), pickRef = useRef(onPick)
  pickRef.current = onPick
  useEffect(() => {
    const m = L.map(el.current).setView([19.9975, 73.7898], 13)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    if (onPick) m.on('click', e => pickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
    map.current = m
    return () => m.remove()
  }, [])
  useEffect(() => {
    layer.current.clearLayers()
    items.forEach(c => L.circleMarker([c.latitude, c.longitude], { radius: 9, color: ST[c.status]?.[1], fillOpacity: 0.8 })
      .bindPopup(`<b>${esc(c.title)}</b><br>${esc(CATS[c.category])}<br>${esc(ST[c.status]?.[0])}`).addTo(layer.current))
  }, [items])
  useEffect(() => {
    if (!picked) return
    if (pin.current) pin.current.setLatLng(picked); else pin.current = L.marker(picked).addTo(map.current)
    if (picked.z) map.current.setView(picked, 16); else map.current.panTo(picked)
  }, [picked])
  return <div ref={el} style={{ height }} className="rounded-lg z-0"></div>
}

function Home({ stats, go }) {
  const feats = [['Report in minutes', 'Describe the problem, attach a photo and submit.'], ['Pin the exact spot', 'Mark the location on an interactive map.'],
    ['Track every step', 'Follow a complaint from Pending to Completed.'], ['Official responses', 'Read the feedback the administration sends you.'],
    ['Duplicate detection', 'Nearby reports of the same issue are merged automatically.'], ['Secure accounts', 'Hashed passwords and token-verified requests.']]
  return (<>
    <section className="bg-gradient-to-br from-indigo-700 to-indigo-500 text-white">
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <h1 className="text-4xl md:text-5xl font-bold">Report civic issues. Track them to resolution.</h1>
        <p className="mt-4 text-indigo-100 max-w-2xl mx-auto">Potholes, garbage, water leaks and broken street lights: raise a complaint, pin it on the map and hear back directly from the authorities.</p>
        <button className="mt-8 bg-white text-indigo-700 font-semibold rounded-lg px-6 py-3 hover:bg-indigo-50" onClick={go}>Get started</button>
      </div>
    </section>
    <div className="max-w-5xl mx-auto px-4 -mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
      <Stat label="Complaints raised" value={stats?.total} /><Stat label="Resolved" value={stats?.resolved} color="text-green-600" />
      <Stat label="In progress" value={stats?.active} color="text-violet-600" /><Stat label="Registered citizens" value={stats?.citizens} color="text-indigo-600" />
    </div>
    <section className="max-w-5xl mx-auto px-4 py-14">
      <h2 className="text-2xl font-bold text-center mb-8">Everything you need</h2>
      <div className="grid md:grid-cols-3 gap-4">{feats.map(([t, d]) => <Box key={t} className="p-5"><h3 className="font-semibold mb-1">{t}</h3><p className="text-sm text-slate-600">{d}</p></Box>)}</div>
    </section>
    <section className="bg-white border-y">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center mb-8">How it works</h2>
        <div className="grid md:grid-cols-3 gap-6 text-center">{['Create an account', 'Raise a complaint', 'Track it and read the response'].map((s, i) =>
          <div key={s}><div className="w-10 h-10 mx-auto rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">{i + 1}</div><p className="mt-3 font-medium">{s}</p></div>)}</div>
      </div>
    </section>
    <footer className="text-center text-xs text-slate-500 py-6">Civic Issue Tracker</footer>
  </>)
}

function Auth({ onLogin, notify }) {
  const [mode, setMode] = useState('login'), [busy, setBusy] = useState(false)
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' })
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const submit = async () => {
    const email = f.email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) return notify('warning', 'Enter a valid email address.')
    if (f.password.length < 6) return notify('warning', 'Password must be at least 6 characters.')
    if (mode === 'register') {
      if (f.name.trim().length < 2) return notify('warning', 'Enter your full name.')
      if (f.password !== f.confirm) return notify('warning', 'Passwords do not match.')
    }
    setBusy(true)
    try {
      const r = await call('/api/auth/' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), email, password: f.password }) })
      if (mode === 'register') { notify('success', 'Registration successful. Please log in with your credentials.'); setMode('login'); setF({ ...f, password: '', confirm: '' }) }
      else onLogin(r)
    } catch (e) { notify('error', e.message) }
    setBusy(false)
  }
  return (
    <div className="max-w-md mx-auto px-4 py-12"><Box className="p-6">
      <div className="flex mb-5 border-b">{['login', 'register'].map(m => <button key={m} onClick={() => setMode(m)} className={`flex-1 pb-2 text-sm font-medium ${mode === m ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500'}`}>{m === 'login' ? 'Login' : 'Register'}</button>)}</div>
      <div className="space-y-3" onKeyDown={e => e.key === 'Enter' && submit()}>
        {mode === 'register' && <input className={inp} placeholder="Full name" value={f.name} onChange={set('name')} />}
        <input className={inp} placeholder="Email" value={f.email} onChange={set('email')} />
        <input className={inp} type="password" placeholder="Password" value={f.password} onChange={set('password')} />
        {mode === 'register' && <input className={inp} type="password" placeholder="Confirm password" value={f.confirm} onChange={set('confirm')} />}
        <button className={btn + ' w-full'} disabled={busy} onClick={submit}>{busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}</button>
      </div>
    </Box></div>)
}

function Citizen({ token, notify, onErr }) {
  const [tab, setTab] = useState('new'), [list, setList] = useState([]), [filter, setFilter] = useState('ALL'), [busy, setBusy] = useState(false)
  const [f, setF] = useState({ title: '', description: '', category: 'POTHOLE', priority: 'MEDIUM', photo: null }), [pos, setPos] = useState(null), [fk, setFk] = useState(0)
  const load = () => call('/api/complaints/mine', {}, token).then(setList).catch(onErr)
  useEffect(() => { load() }, [])
  const locate = () => navigator.geolocation.getCurrentPosition(p => setPos({ lat: p.coords.latitude, lng: p.coords.longitude, z: 1 }), () => notify('warning', 'Could not read your location. Click on the map instead.'))
  const submit = async () => {
    if (f.title.trim().length < 5) return notify('warning', 'Title must be at least 5 characters.')
    if (f.description.trim().length < 10) return notify('warning', 'Please describe the issue in at least 10 characters.')
    if (!pos) return notify('warning', 'Pick the location by clicking on the map.')
    if (f.photo && f.photo.size > 10 * 1024 * 1024) return notify('warning', 'Photo must be under 10 MB.')
    const fd = new FormData()
    Object.entries({ title: f.title, description: f.description, category: f.category, priority: f.priority, lat: pos.lat, lng: pos.lng }).forEach(([k, v]) => fd.append(k, v))
    if (f.photo) fd.append('photo', f.photo)
    setBusy(true)
    try {
      const r = await call('/api/complaints', { method: 'POST', body: fd }, token)
      notify(r.duplicate ? 'warning' : 'success', r.message)
      setF({ title: '', description: '', category: 'POTHOLE', priority: 'MEDIUM', photo: null }); setPos(null); setFk(fk + 1); load()
      if (!r.duplicate) setTab('mine')
    } catch (e) { onErr(e) }
    setBusy(false)
  }
  const shown = list.filter(c => filter === 'ALL' || c.status === filter), cnt = s => list.filter(c => c.status === s).length
  return (<div className="max-w-5xl mx-auto px-4 py-6">
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5"><Stat label="My complaints" value={list.length} /><Stat label="Pending" value={cnt('PENDING')} color="text-amber-600" /><Stat label="In progress" value={cnt('ACCEPTED') + cnt('IN_PROGRESS')} color="text-violet-600" /><Stat label="Completed" value={cnt('COMPLETED')} color="text-green-600" /></div>
    <div className="flex gap-2 mb-4">{[['new', 'Raise a complaint'], ['mine', 'My complaints']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === k ? 'bg-indigo-600 text-white' : 'bg-white border'}`}>{l}</button>)}</div>
    {tab === 'new' ? <div className="grid md:grid-cols-2 gap-4">
      <Box className="p-5 space-y-3">
        <input className={inp} placeholder="Title (e.g. Deep pothole near bus stop)" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
        <textarea className={inp} rows={4} placeholder="Describe the problem" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <select className={inp} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className={inp} value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })}>{['LOW', 'MEDIUM', 'HIGH'].map(p => <option key={p}>{p}</option>)}</select>
        </div>
        <input key={fk} className={inp} type="file" accept="image/*" onChange={e => setF({ ...f, photo: e.target.files[0] })} />
        <p className="text-xs text-slate-500">Location: {pos ? `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}` : 'not selected'}</p>
        <button className={btn} disabled={busy} onClick={submit}>{busy ? 'Submitting...' : 'Submit complaint'}</button>
      </Box>
      <Box className="p-3"><div className="flex justify-between items-center mb-2 text-sm"><span className="font-medium">Click the map to mark the location</span><button className="border rounded-lg px-2 py-1 text-xs" onClick={locate}>Use my location</button></div><MapView onPick={setPos} picked={pos} height={400} /></Box>
    </div> : <>
      <select className={inp + ' !w-48 mb-3'} value={filter} onChange={e => setFilter(e.target.value)}><option value="ALL">All statuses</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
      {shown.length === 0 && <Box className="p-8 text-center text-slate-500 text-sm">No complaints to show.</Box>}
      <div className="space-y-3">{shown.map(c => <Box key={c.id} className="p-4 flex gap-4">
        {c.imagePath && <img src={c.imagePath} className="w-28 h-28 object-cover rounded-lg" />}
        <div className="flex-1 text-sm"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-base">{c.title}</span><Badge s={c.status} /></div>
          <div className="text-slate-500 text-xs mt-0.5">{CATS[c.category]} · {c.department} · Priority {c.priority} · {new Date(c.createdAt).toLocaleDateString()}</div>
          <p className="mt-2 text-slate-700">{c.description}</p>
          <div className={`mt-3 rounded-lg p-3 ${c.adminResponse ? 'bg-indigo-50 border border-indigo-200' : 'bg-slate-50 text-slate-500'}`}>
            {c.adminResponse ? <><div className="text-xs font-semibold text-indigo-700 mb-1">Response from administration · {new Date(c.respondedAt).toLocaleDateString()}</div>{c.adminResponse}</> : 'No response yet. Your complaint is awaiting review.'}</div>
        </div></Box>)}</div></>}
  </div>)
}

function AdminCard({ c, token, notify, onErr, reload }) {
  const [status, setStatus] = useState(c.status), [resp, setResp] = useState(c.adminResponse || ''), [busy, setBusy] = useState(false)
  const save = async () => {
    if (['COMPLETED', 'REJECTED'].includes(status) && !resp.trim()) return notify('warning', 'Add a response before marking a complaint as completed or rejected.')
    setBusy(true)
    try { await call('/api/admin/complaints/' + c.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, response: resp }) }, token); notify('success', `Complaint #${c.id} updated. ${c.userName} can now see the response.`); reload() }
    catch (e) { onErr(e) }
    setBusy(false)
  }
  return (<Box className="p-4 flex flex-col md:flex-row gap-4">
    {c.imagePath && <img src={c.imagePath} className="w-full md:w-32 h-32 object-cover rounded-lg" />}
    <div className="flex-1 text-sm">
      <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-base">#{c.id} {c.title}</span><Badge s={c.status} />{c.upvotes > 0 && <span className="text-xs bg-slate-100 rounded-full px-2 py-0.5">+{c.upvotes} duplicate reports</span>}</div>
      <div className="text-xs text-slate-500 mt-0.5">{CATS[c.category]} · {c.department} · Priority {c.priority} · {new Date(c.createdAt).toLocaleString()}</div>
      <div className="text-xs text-slate-500">By {c.userName} ({c.userEmail}) · {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}</div>
      <p className="mt-2 text-slate-700">{c.description}</p>
    </div>
    <div className="md:w-72 space-y-2">
      <select className={inp} value={status} onChange={e => setStatus(e.target.value)}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
      <textarea className={inp} rows={3} placeholder="Response to the citizen" value={resp} onChange={e => setResp(e.target.value)} />
      <button className={btn + ' w-full'} disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save update'}</button>
    </div></Box>)
}

function Admin({ token, notify, onErr }) {
  const [list, setList] = useState([]), [filter, setFilter] = useState('ALL'), [q, setQ] = useState('')
  const load = () => call('/api/admin/complaints', {}, token).then(setList).catch(onErr)
  useEffect(() => { load() }, [])
  const shown = list.filter(c => (filter === 'ALL' || c.status === filter) && (c.title + c.userName + c.userEmail + c.category).toLowerCase().includes(q.toLowerCase()))
  const cnt = s => list.filter(c => c.status === s).length
  return (<div className="max-w-6xl mx-auto px-4 py-6">
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-5"><Stat label="Total" value={list.length} />{Object.entries(ST).map(([k, v]) => <Stat key={k} label={v[0]} value={cnt(k)} />)}</div>
    <Box className="p-3 mb-5"><MapView items={shown} height={300} /></Box>
    <div className="flex flex-wrap gap-2 mb-4">
      <input className={inp + ' !w-64'} placeholder="Search title, citizen, category" value={q} onChange={e => setQ(e.target.value)} />
      <select className={inp + ' !w-48'} value={filter} onChange={e => setFilter(e.target.value)}><option value="ALL">All statuses</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
    </div>
    {shown.length === 0 && <Box className="p-8 text-center text-slate-500 text-sm">No complaints match.</Box>}
    <div className="space-y-3">{shown.map(c => <AdminCard key={c.id + (c.respondedAt || '')} c={c} token={token} notify={notify} onErr={onErr} reload={load} />)}</div>
  </div>)
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'))
  const [view, setView] = useState('home'), [toasts, setToasts] = useState([]), [stats, setStats] = useState(null)
  const notify = (type, text) => { const id = Math.random(); setToasts(t => [...t, { id, type, text }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500) }
  const clear = () => { localStorage.removeItem('user'); setUser(null); setView('home') }
  const logout = () => { clear(); notify('info', 'You have been logged out.') }
  const onErr = e => { if ((e.status === 401 || e.status === 403) && user) { clear(); notify('warning', 'Your session expired. Please log in again.') } else notify('error', e.message) }
  const onLogin = r => { localStorage.setItem('user', JSON.stringify(r)); setUser(r); notify('success', 'Welcome, ' + r.name + '!') }
  useEffect(() => { if (!user) call('/api/stats').then(setStats).catch(() => {}) }, [user, view])
  return (<div className="min-h-screen bg-slate-50 text-slate-800">
    <nav className="bg-white border-b sticky top-0 z-[1500]"><div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
      <button className="font-bold text-indigo-700 text-lg" onClick={() => setView('home')}>Civic Issue Tracker</button>
      {user ? <div className="flex items-center gap-3 text-sm"><span>{user.name} <span className="text-xs text-slate-500">({user.role === 'ADMIN' ? 'Admin' : 'Citizen'})</span></span><button className="border rounded-lg px-3 py-1.5 hover:bg-slate-50" onClick={logout}>Logout</button></div>
        : <div className="flex gap-2 text-sm"><button className="px-3 py-1.5" onClick={() => setView('home')}>Home</button><button className={btn + ' !py-1.5'} onClick={() => setView('auth')}>Login / Register</button></div>}
    </div></nav>
    {user ? (user.role === 'ADMIN' ? <Admin token={user.token} notify={notify} onErr={onErr} /> : <Citizen token={user.token} notify={notify} onErr={onErr} />)
      : view === 'auth' ? <Auth onLogin={onLogin} notify={notify} /> : <Home stats={stats} go={() => setView('auth')} />}
    <div className="fixed top-16 right-4 z-[3000] space-y-2 w-80 max-w-[90vw]">{toasts.map(t => <div key={t.id} className={`bg-white rounded-lg shadow-lg border-l-4 p-3 text-sm ${TC[t.type]}`}>{t.text}</div>)}</div>
  </div>)
}
