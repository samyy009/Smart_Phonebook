import { useEffect, useMemo, useRef, useState } from 'react'
import {
  IoEye, IoEyeOff, IoStar, IoStarOutline, IoSunnyOutline, IoMoonOutline,
  IoTrashOutline, IoPencilOutline, IoCloseOutline, IoCallOutline, IoMailOutline,
  IoBusinessOutline, IoLocationOutline, IoCalendarOutline, IoCloudDownloadOutline,
  IoCloudUploadOutline, IoDocumentTextOutline, IoSearchOutline, IoLogOutOutline,
  IoPersonOutline, IoAddOutline, IoRefreshOutline, IoFunnelOutline,
  IoTrendingUpOutline, IoCardOutline, IoLogoWhatsapp, IoQrCodeOutline,
} from 'react-icons/io5'
import loginHero from './assets/login_hero.png'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'https://smart-phonebook.onrender.com/api'
const emptyForm = { name: '', phone: '', email: '', company: '', address: '', tags: '', favorite: false, birthday: '' }

const inputClass = 'w-full rounded-lg border border-stone-200 bg-white/70 px-3.5 py-2.5 text-base text-stone-900 placeholder-stone-400 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/10 dark:border-stone-700 dark:bg-[#1a2725] dark:text-stone-50 dark:placeholder-stone-500 dark:focus:border-emerald-400 dark:focus:bg-[#1e2f2c]'
const buttonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4.5 py-2.5 text-sm font-black text-white shadow-md shadow-emerald-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-emerald-600/30 dark:from-emerald-500 dark:to-teal-500'
const ghostClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-bold text-stone-700 transition-all hover:border-emerald-500 hover:text-emerald-700 dark:border-stone-700 dark:bg-[#1a2725] dark:text-stone-200 dark:hover:border-emerald-400 dark:hover:text-emerald-400'
const activeTabClass = 'flex-1 text-center py-2.5 text-sm font-black rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow dark:from-emerald-500 dark:to-teal-500 transition-all'
const inactiveTabClass = 'flex-1 text-center py-2.5 text-sm font-bold rounded-md text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white transition-all'
const panelClass = 'rounded-xl border border-white/60 bg-white/80 shadow-lg shadow-stone-200/30 backdrop-blur-xl dark:border-stone-700/40 dark:bg-[#182220]/90 dark:shadow-black/30 flex flex-col'
const labelClass = 'grid gap-1.5 text-[13px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300'

function getAvatarGradient(name) {
  const gradients = [
    'from-indigo-500 to-purple-600','from-blue-500 to-teal-600','from-emerald-500 to-teal-600',
    'from-orange-500 to-amber-600','from-pink-500 to-rose-600','from-fuchsia-500 to-pink-600',
    'from-violet-500 to-indigo-600','from-cyan-500 to-blue-600',
  ]
  let hash = 0
  const n = name || 'Anonymous'
  for (let i = 0; i < n.length; i++) hash = n.charCodeAt(i) + ((hash << 5) - hash)
  return gradients[Math.abs(hash) % gradients.length]
}

function normalizeForm(c) {
  return {
    name: c.name || '',
    phone: c.phone || '',
    email: c.email || '',
    company: c.company || '',
    address: c.address || '',
    tags: Array.isArray(c.tags) ? c.tags.join(', ') : c.tags || '',
    favorite: Boolean(c.favorite),
    birthday: c.birthday ? new Date(c.birthday).toISOString().split('T')[0] : '',
  }
}

function getZodiac(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  
  const signs = [
    { name: 'Capricorn', emoji: '♑', start: [12, 22], end: [12, 31] },
    { name: 'Capricorn', emoji: '♑', start: [1, 1], end: [1, 19] },
    { name: 'Aquarius', emoji: '♒', start: [1, 20], end: [2, 18] },
    { name: 'Pisces', emoji: '♓', start: [2, 19], end: [3, 20] },
    { name: 'Aries', emoji: '♈', start: [3, 21], end: [4, 19] },
    { name: 'Taurus', emoji: '♉', start: [4, 20], end: [5, 20] },
    { name: 'Gemini', emoji: '♊', start: [5, 21], end: [6, 20] },
    { name: 'Cancer', emoji: '♋', start: [6, 21], end: [7, 22] },
    { name: 'Leo', emoji: '♌', start: [7, 23], end: [8, 22] },
    { name: 'Virgo', emoji: '♍', start: [8, 23], end: [9, 22] },
    { name: 'Libra', emoji: '♎', start: [9, 23], end: [10, 22] },
    { name: 'Scorpio', emoji: '♏', start: [10, 23], end: [11, 21] },
    { name: 'Sagittarius', emoji: '♐', start: [11, 22], end: [12, 21] }
  ];
  
  const match = signs.find(s => {
    const [sm, sd] = s.start;
    const [em, ed] = s.end;
    if (month === sm && day >= sd) return true;
    if (month === em && day <= ed) return true;
    return false;
  });
  
  return match ? `${match.emoji} ${match.name}` : '';
}

function getUpcomingBirthdays(contactsList) {
  const today = new Date();
  const next7Days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    next7Days.push({ month: d.getMonth() + 1, day: d.getDate() });
  }

  return contactsList.filter(c => {
    if (!c.birthday) return false;
    const bdate = new Date(c.birthday);
    if (isNaN(bdate.getTime())) return false;
    const bm = bdate.getMonth() + 1;
    const bd = bdate.getDate();
    return next7Days.some(d => d.month === bm && d.day === bd);
  }).map(c => {
    const bdate = new Date(c.birthday);
    const age = today.getFullYear() - bdate.getFullYear();
    return {
      ...c,
      daysRemaining: (() => {
        const bm = bdate.getMonth() + 1;
        const bd = bdate.getDate();
        for (let i = 0; i < 7; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() + i);
          if (d.getMonth() + 1 === bm && d.getDate() === bd) {
            return i;
          }
        }
        return 7;
      })(),
      age,
    };
  }).sort((a, b) => a.daysRemaining - b.daysRemaining);
}


function useDebouncedValue(value, delay = 250) {
  const [d, setD] = useState(value)
  useEffect(() => { const t = setTimeout(() => setD(value), delay); return () => clearTimeout(t) }, [value, delay])
  return d
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('phonebook_token') || '')
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('phonebook_user') || 'null'))
  const [authMode, setAuthMode] = useState('login')
  const [login, setLogin] = useState({ name:'', email:'demo@smartphonebook.local', password:'demo123' })
  const [showPassword, setShowPassword] = useState(false)
  const [contacts, setContacts] = useState([])
  const [tags, setTags] = useState([])
  const [total, setTotal] = useState(0)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favorite, setFavorite] = useState('all')
  const [sort, setSort] = useState('name')
  const [direction, setDirection] = useState('asc')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [selected, setSelected] = useState(null)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('phonebook_theme') === 'dark')
  const [suggestions, setSuggestions] = useState([])
  const [mobileTab, setMobileTab] = useState('list')
  const fileInputRef = useRef(null)
  const dq = useDebouncedValue(query)
  const [route, setRoute] = useState(() => window.location.hash || '#/')
  const [newNote, setNewNote] = useState('')
  const [qrContact, setQrContact] = useState(null)

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(window.location.hash || '#/')
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    if (!token) {
      if (route === '#/register') {
        setAuthMode('register')
      } else {
        setAuthMode('login')
        if (window.location.hash !== '#/login' && window.location.hash !== '#/register') {
          window.location.hash = '#/login'
        }
      }
    } else {
      if (window.location.hash !== '#/dashboard') {
        window.location.hash = '#/dashboard'
      }
    }
  }, [token, route])

  const authHeaders = useMemo(() => ({ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }), [token])

  async function request(path, opts = {}) {
    const r = await fetch(`${API_URL}${path}`, { ...opts, headers: { ...authHeaders, ...(opts.headers||{}) } })
    if (r.status === 401) { logout(); throw new Error('Please sign in again.') }
    if (r.status === 204) return null
    const data = await r.json()
    if (!r.ok) { const e = new Error(data.message||'Request failed'); e.errors = data.errors; throw e }
    return data
  }

  async function handleAuth(e) {
    e.preventDefault(); setNotice('')
    try {
      const r = await fetch(`${API_URL}/auth/${authMode==='login'?'login':'register'}`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(login) })
      const data = await r.json()
      if (!r.ok) throw new Error((data.errors?Object.values(data.errors)[0]:null)||data.message||'Auth failed.')
      localStorage.setItem('phonebook_token', data.token)
      localStorage.setItem('phonebook_user', JSON.stringify(data.user))
      setToken(data.token); setUser(data.user); setNotice('Your contact desk is ready.')
    } catch(err) { setNotice(err.message) }
  }

  function logout() { localStorage.removeItem('phonebook_token'); localStorage.removeItem('phonebook_user'); setToken(''); setUser(null) }

  async function loadContacts() {
    setLoading(true); setNotice('')
    try {
      const data = await request(`/contacts?${new URLSearchParams({q:dq,tag,favorite,sort,direction})}`)
      setContacts(data.contacts||[]); setTags(data.tags||[]); setTotal(data.total||0)
      setSelected(cur => cur ? (data.contacts?.find(c=>c.id===cur.id)||data.contacts?.[0]||null) : data.contacts?.[0]||null)
    } catch(err) { setNotice(err.message) } finally { setLoading(false) }
  }

  async function saveContact(e) {
    e.preventDefault(); setErrors({}); setNotice('')
    const payload = { ...form, tags: form.tags.split(',').map(t=>t.trim()).filter(Boolean) }
    try {
      if (editingId) { await request(`/contacts/${editingId}`,{method:'PUT',body:JSON.stringify(payload)}); setNotice('Contact updated.') }
      else { await request('/contacts',{method:'POST',body:JSON.stringify(payload)}); setNotice('Contact added.') }
      setForm(emptyForm); setEditingId(null); setMobileTab('list'); await loadContacts()
    } catch(err) { setErrors(err.errors||{}); setNotice(err.message) }
  }

  async function deleteContact(id) {
    if (!window.confirm(`Delete ${contacts.find(c=>c.id===id)?.name||'contact'}?`)) return
    await request(`/contacts/${id}`,{method:'DELETE'}); setNotice('Deleted.'); await loadContacts()
  }

  async function toggleFavorite(id) { await request(`/contacts/${id}/favorite`,{method:'PATCH'}); await loadContacts() }
  async function markRecent(c) { setSelected(c); setMobileTab('detail'); await request(`/contacts/${c.id}/recent`,{method:'PATCH'}) }
  function editContact(c) { setEditingId(c.id); setForm(normalizeForm(c)); setErrors({}); setMobileTab('form'); window.scrollTo({top:0,behavior:'smooth'}) }

  async function handleAddNote(e) {
    e.preventDefault()
    if (!newNote.trim() || !selected) return
    try {
      const updatedContact = await request(`/contacts/${selected.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ text: newNote }),
      })
      setNewNote('')
      setContacts((prev) => prev.map((c) => (c.id === updatedContact.id ? updatedContact : c)))
      setSelected(updatedContact)
      setNotice('Note added to timeline.')
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function handleDeleteNote(noteId) {
    if (!window.confirm('Delete this note?') || !selected) return
    try {
      const updatedContact = await request(`/contacts/${selected.id}/notes/${noteId}`, {
        method: 'DELETE',
      })
      setContacts((prev) => prev.map((c) => (c.id === updatedContact.id ? updatedContact : c)))
      setSelected(updatedContact)
      setNotice('Note deleted.')
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function exportContacts() {
    const r = await fetch(`${API_URL}/contacts/export`,{headers:authHeaders}); const blob = await r.blob()
    const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='phonebook.json'; a.click(); URL.revokeObjectURL(url)
  }
  async function exportContactsPdf() {
    const r = await fetch(`${API_URL}/contacts/export/pdf`,{headers:authHeaders})
    if(!r.ok){setNotice('PDF export failed.');return}
    const blob=await r.blob(); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='phonebook.pdf'; a.click(); URL.revokeObjectURL(url); setNotice('PDF saved.')
  }
  async function importContacts(e) {
    const file=e.target.files?.[0]; if(!file) return
    try { const data=JSON.parse(await file.text()); const r=await request('/contacts/import',{method:'POST',body:JSON.stringify(data)}); setNotice(`Imported ${r.imported}.`); await loadContacts() }
    catch { setNotice('Import failed.') } finally { e.target.value='' }
  }

  useEffect(() => { document.documentElement.classList.toggle('dark',darkMode); localStorage.setItem('phonebook_theme',darkMode?'dark':'light') }, [darkMode])
  useEffect(() => { if(!token) return; const t=setTimeout(()=>loadContacts(),0); return ()=>clearTimeout(t) }, [token,dq,tag,favorite,sort,direction]) // eslint-disable-line
  useEffect(() => {
    if(!token||!query.trim()) return
    fetch(`${API_URL}/contacts/suggestions?q=${query}`,{headers:authHeaders}).then(r=>r.ok?r.json():{suggestions:[]}).then(d=>setSuggestions(d.suggestions||[])).catch(()=>setSuggestions([]))
  }, [query,token,authHeaders])

  const stats = useMemo(() => ({ favorites:contacts.filter(c=>c.favorite).length, companies:new Set(contacts.map(c=>c.company)).size, recent:contacts.filter(c=>c.recentAt).length }), [contacts])
  const recentContacts = useMemo(() => [...contacts].filter(c=>c.recentAt).sort((a,b)=>new Date(b.recentAt)-new Date(a.recentAt)).slice(0,3), [contacts])
  const upcomingBirthdays = useMemo(() => getUpcomingBirthdays(contacts), [contacts])

  /* ── LOGIN PAGE ── */
  if (!token) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
        <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-emerald-500/10 blur-[120px]" style={{animation:'glowPulse 4s ease-in-out infinite'}}/>
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-teal-500/10 blur-[120px]" style={{animation:'glowPulse 4s ease-in-out infinite 2s'}}/>
        <button type="button" onClick={()=>setDarkMode(!darkMode)} className="absolute right-4 top-4 z-20 rounded-lg border border-stone-200 bg-white/80 p-2 text-stone-600 shadow backdrop-blur transition hover:border-emerald-400 hover:text-emerald-600 dark:border-stone-700 dark:bg-stone-900/80 dark:text-stone-300">
          {darkMode?<IoSunnyOutline size={18}/>:<IoMoonOutline size={18}/>}
        </button>

        <section className="relative z-10 grid w-full max-w-md md:max-w-5xl overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-2xl backdrop-blur-2xl dark:border-stone-700/40 dark:bg-[#182220]/90 md:grid-cols-[1fr_380px]"
          style={{animation:'scaleIn 0.5s cubic-bezier(0.16,1,0.3,1)'}}>
          {/* Hero image */}
          <div className="relative min-h-[220px] md:min-h-[480px] overflow-hidden block">
            <img src={loginHero} alt="Smart Phonebook" className="absolute inset-0 h-full w-full object-cover"/>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1412]/90 via-[#0d1412]/30 to-transparent"/>
            <div className="absolute bottom-0 left-0 right-0 p-5 md:p-7" style={{animation:'slideUp 0.6s 0.2s cubic-bezier(0.16,1,0.3,1) both'}}>
              <div className="mb-1.5 md:mb-2 inline-flex items-center gap-1.5 md:gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 md:px-3 py-0.5 md:py-1 text-[9px] md:text-[10px] font-black uppercase tracking-widest text-emerald-300">
                <span className="h-1 w-1 md:h-1.5 md:w-1.5 rounded-full bg-emerald-400 animate-pulse"/>Smart Phonebook
              </div>
              <h1 className="text-2xl md:text-3xl font-black leading-tight text-white">Private contact desk</h1>
              <p className="mt-1 text-xs md:text-sm text-stone-300 leading-relaxed max-w-xs">Organize, search & manage professional connections with instant fuzzy filtering.</p>
              <div className="hidden md:flex mt-4 gap-2">
                {[['🔒','Secure'],['⚡','Instant'],['☁️','Cloud']].map(([icon,label])=>(
                  <div key={label} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 backdrop-blur-sm">
                    <span className="block text-base">{icon}</span>
                    <span className="text-[10px] font-bold text-stone-300">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Auth form */}
          <div className="flex flex-col justify-center gap-4 p-7" style={{animation:'slideInRight 0.5s 0.1s cubic-bezier(0.16,1,0.3,1) both'}}>
            <div>
              <h2 className="flex items-center gap-2 text-xl font-black text-stone-900 dark:text-stone-50">
                {authMode==='login'?'Welcome back 👋':'Create your desk'}
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">v1.0</span>
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">{authMode==='login'?'Sign in to access your contacts.':'Get started in seconds.'}</p>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100/80 p-1 dark:bg-stone-900/60">
              <button type="button" className={authMode==='login'?activeTabClass:inactiveTabClass} onClick={()=>{window.location.hash = '#/login'; setAuthMode('login')}}>Sign In</button>
              <button type="button" className={authMode==='register'?activeTabClass:inactiveTabClass} onClick={()=>{window.location.hash = '#/register'; setAuthMode('register')}}>Create Desk</button>
            </div>
            <form className="grid gap-3" onSubmit={handleAuth}>
              {authMode==='register'&&(<label className={labelClass}><span>Your Name</span><input required placeholder="e.g. Samuel Bennett" className={inputClass} value={login.name} onChange={e=>setLogin({...login,name:e.target.value})}/></label>)}
              <label className={labelClass}><span>Email Address</span><input required type="email" placeholder="demo@smartphonebook.local" className={inputClass} value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label>
              <label className={labelClass}>
                <span>Password</span>
                <span className="relative block">
                  <input required className={`${inputClass} pr-10`} type={showPassword?'text':'password'} placeholder="••••••••" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/>
                  <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-emerald-600 dark:hover:text-emerald-400" onClick={()=>setShowPassword(!showPassword)}>
                    {showPassword?<IoEyeOff size={16}/>:<IoEye size={16}/>}
                  </button>
                </span>
              </label>
              <button type="submit" className={`${buttonClass} w-full py-2.5 text-[14px]`}>{authMode==='login'?'Sign in to desk':'Create new desk'}</button>
            </form>
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-center text-xs">
              <span className="font-bold text-emerald-700 dark:text-emerald-400">Demo: </span>
              <span className="text-stone-600 dark:text-stone-400">demo@smartphonebook.local / demo123</span>
            </div>
            {notice&&<p className="rounded-lg border border-stone-200 bg-white p-2.5 text-center text-xs font-bold text-stone-800 dark:border-stone-700 dark:bg-stone-900/60 dark:text-stone-200">{notice}</p>}
          </div>
        </section>
      </main>
    )
  }

  /* ── DASHBOARD ── */
  return (
    <div className="flex h-screen flex-col overflow-hidden text-stone-900 dark:text-stone-50">
      {/* Fixed background blobs */}
      <div className="pointer-events-none fixed right-0 top-0 -z-10 h-80 w-80 rounded-full bg-emerald-500/5 blur-[100px]"/>
      <div className="pointer-events-none fixed left-0 bottom-0 -z-10 h-80 w-80 rounded-full bg-teal-500/5 blur-[100px]"/>

      {/* ── TOP HEADER (fixed height) ── */}
      <header className="shrink-0 flex items-center justify-between gap-3 border-b border-stone-200/60 bg-white/80 px-5 py-3 backdrop-blur-xl dark:border-stone-700/50 dark:bg-[#0d1412]/80"
        style={{animation:'slideUp 0.4s cubic-bezier(0.16,1,0.3,1)'}}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"/>
            <span className="text-xs font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Smart Phonebook</span>
          </div>
          <h1 className="hidden text-lg font-black tracking-tight text-stone-900 dark:text-stone-50 md:block">Contact Command Center</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-stone-200/60 bg-white/80 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-900/60">
            <div className="h-2 w-2 rounded-full bg-emerald-500"/>
            <span className="text-xs font-bold text-stone-700 dark:text-stone-200">{user?.name}</span>
            <span className="ml-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">Owner</span>
          </div>
          <button type="button" title="Toggle theme" onClick={()=>setDarkMode(!darkMode)} className="rounded-lg border border-stone-200 bg-white/80 p-2 text-stone-500 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-stone-700 dark:bg-stone-900/60 dark:text-stone-400 dark:hover:text-emerald-400">
            {darkMode?<IoSunnyOutline size={17}/>:<IoMoonOutline size={17}/>}
          </button>
          <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-500 hover:text-white dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500 dark:hover:text-white">
            <IoLogOutOutline size={15}/> Logout
          </button>
        </div>
      </header>

      {/* ── STATS ROW (fixed height) ── */}
      <div className="shrink-0 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 border-b border-stone-200/60 bg-white/60 px-3 md:px-5 py-2.5 md:py-3 backdrop-blur dark:border-stone-700/50 dark:bg-[#0d1412]/60">
        {[
          [total,'Saved Contacts',<IoPersonOutline className="text-emerald-500"/>],
          [stats.favorites,'Favorites',<IoStar className="text-amber-500"/>],
          [stats.companies,'Companies',<IoBusinessOutline className="text-blue-500"/>],
          [stats.recent,'Recent',<IoTrendingUpOutline className="text-purple-500"/>],
        ].map(([val,label,icon],i)=>(
          <div key={i} className="flex items-center gap-2.5 md:gap-3 rounded-xl border border-stone-200/60 bg-white/70 px-3 md:px-4 py-2 md:py-2.5 shadow-sm backdrop-blur dark:border-stone-700/50 dark:bg-[#182220]/70"
            style={{animation:`cardEnter 0.4s ${i*60}ms cubic-bezier(0.16,1,0.3,1) both`}}>
            <div className="rounded-lg bg-stone-100 p-1.5 md:p-2 dark:bg-[#131b1a]">{icon}</div>
            <div>
              <div className="text-xl md:text-2xl font-black leading-none text-stone-900 dark:text-stone-50">{val}</div>
              <div className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── MOBILE VIEW NAV TABS (visible only on mobile/tablet) ── */}
      <div className="shrink-0 flex lg:hidden gap-1 border-b border-stone-200/60 bg-white/40 p-2 backdrop-blur dark:border-stone-700/50 dark:bg-[#0d1412]/40">
        <button
          type="button"
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${mobileTab === 'list' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm dark:from-emerald-500 dark:to-teal-500' : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'}`}
          onClick={() => setMobileTab('list')}
        >
          <IoPersonOutline size={14}/>
          <span>Contacts ({total})</span>
        </button>
        <button
          type="button"
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${mobileTab === 'form' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm dark:from-emerald-500 dark:to-teal-500' : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'}`}
          onClick={() => setMobileTab('form')}
        >
          <IoAddOutline size={14}/>
          <span>{editingId ? 'Edit' : 'Add'}</span>
        </button>
        <button
          type="button"
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${mobileTab === 'detail' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm dark:from-emerald-500 dark:to-teal-500' : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'}`}
          onClick={() => setMobileTab('detail')}
        >
          <IoCardOutline size={14}/>
          <span>Details</span>
        </button>
      </div>

      {/* ── MAIN 3-COLUMN LAYOUT (fills remaining height) ── */}
      <div className="flex min-h-0 flex-1 gap-4 p-4">

        {/* LEFT: Create / Edit Form */}
        <aside className={`${panelClass} w-full lg:w-72 shrink-0 overflow-y-auto ${mobileTab === 'form' ? 'flex' : 'hidden lg:flex'}`} style={{animation:'slideInLeft 0.4s 0.1s cubic-bezier(0.16,1,0.3,1) both'}}>
          <div className="flex items-center justify-between border-b border-stone-200/60 px-4 py-3 dark:border-stone-700/50">
            <h2 className="flex items-center gap-1.5 text-sm font-black text-stone-900 dark:text-stone-50">
              <IoAddOutline className="text-emerald-500" size={18}/>{editingId?'Edit Contact':'Create Contact'}
            </h2>
            {editingId ? (
              <button type="button" className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200" onClick={()=>{setEditingId(null);setForm(emptyForm);setErrors({});setMobileTab('list')}}>
                <IoCloseOutline size={17}/>
              </button>
            ) : (
              <button
                type="button"
                className="lg:hidden text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                onClick={() => setMobileTab('list')}
              >
                Back to List
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <form className="grid gap-3" onSubmit={saveContact}>
              {['name','phone','email','company'].map(field=>(
                <label key={field} className={labelClass}>
                  <span>{field==='phone'?'Phone Number':field.charAt(0).toUpperCase()+field.slice(1)}</span>
                  <input required={field==='name'||field==='phone'} className={`${inputClass}${errors[field]?' border-red-500':''}`} value={form[field]} placeholder={`Contact's ${field}`} onChange={e=>setForm({...form,[field]:e.target.value})}/>
                  {errors[field]&&<span className="text-[10px] font-bold text-red-500">{errors[field]}</span>}
                </label>
              ))}
              <label className={labelClass}>
                <span>Address</span>
                <textarea className={`${inputClass} min-h-16 resize-none`} value={form.address} placeholder="City, Country" onChange={e=>setForm({...form,address:e.target.value})}/>
              </label>
              <label className={labelClass}>
                <span>Tags</span>
                <input className={inputClass} value={form.tags} placeholder="Client, Vendor..." onChange={e=>setForm({...form,tags:e.target.value})}/>
              </label>
              <label className={labelClass}>
                <span>Birthday</span>
                <input type="date" className={`${inputClass}${errors.birthday?' border-red-500':''}`} value={form.birthday} onChange={e=>setForm({...form,birthday:e.target.value})}/>
                {errors.birthday&&<span className="text-[10px] font-bold text-red-500">{errors.birthday}</span>}
              </label>
              <label className="flex cursor-pointer items-center gap-2 py-1">
                <input type="checkbox" className="h-4 w-4 accent-emerald-600 rounded" checked={form.favorite} onChange={e=>setForm({...form,favorite:e.target.checked})}/>
                <span className="text-[13px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300">Mark as Favorite</span>
              </label>
              {errors.duplicate&&<p className="rounded-lg bg-red-50 p-2 text-[10px] font-bold text-red-700 dark:bg-red-950/20 dark:text-red-400">{errors.duplicate}</p>}
              <button type="submit" className={`${buttonClass} w-full py-2.5`}>{editingId?'Save Changes':'Add Contact'}</button>
            </form>

            <div className="mt-6 border-t border-stone-200/60 pt-4 dark:border-stone-700/50">
              <h3 className="mb-2.5 text-xs font-black uppercase tracking-wider text-stone-400 dark:text-stone-500 flex items-center gap-1">
                💡 Data Backup Desk Guide
              </h3>
              <div className="grid gap-2 text-[11px] text-stone-600 dark:text-stone-400">
                <div className="rounded-lg bg-stone-50 p-2.5 border border-stone-200/60 dark:bg-stone-900/40 dark:border-stone-800">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">📤 Export JSON (Full Backup)</span>
                  <span>Downloads your complete phonebook database in JSON format. Use this to create backups, move data, or restore all your contacts later.</span>
                </div>
                <div className="rounded-lg bg-stone-50 p-2.5 border border-stone-200/60 dark:bg-stone-900/40 dark:border-stone-800">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">📤 Export PDF (Print Directory)</span>
                  <span>Downloads a clean, printable catalog of your entire directory for offline viewing.</span>
                </div>
                <div className="rounded-lg bg-stone-50 p-2.5 border border-stone-200/60 dark:bg-stone-900/40 dark:border-stone-800">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">📥 Import JSON (Restore Backup)</span>
                  <span>Upload a previously saved phonebook JSON file to instantly restore or merge contacts into your dashboard.</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER: Contacts List */}
        <section className={`${panelClass} w-full lg:w-auto lg:min-w-0 lg:flex-1 ${mobileTab === 'list' ? 'flex' : 'hidden lg:flex'}`} style={{animation:'slideUp 0.4s 0.15s cubic-bezier(0.16,1,0.3,1) both'}}>
          {/* Toolbar */}
          <div className="shrink-0 border-b border-stone-200/60 px-4 py-3 dark:border-stone-700/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className={favorite==='true'?buttonClass:ghostClass} onClick={()=>setFavorite(favorite==='true'?'all':'true')}><IoStar size={13}/><span>Favorites</span></button>
                <button type="button" className={sort==='recentAt'?buttonClass:ghostClass} onClick={()=>{setSort('recentAt');setDirection('desc')}}><IoRefreshOutline size={13}/><span>Recent</span></button>
                <button type="button" className={`${buttonClass} lg:hidden`} onClick={() => { setEditingId(null); setForm(emptyForm); setMobileTab('form'); }}><IoAddOutline size={13}/><span>Add New</span></button>
                <button type="button" className={ghostClass} onClick={()=>{setQuery('');setTag('all');setFavorite('all');setSort('name');setDirection('asc');setSuggestions([])}}><span>Reset</span></button>
              </div>
              <div className="flex gap-1.5">
                <button type="button" className={ghostClass} title="Export JSON (Full Backup: download all contact data for importing later)" onClick={exportContacts}><IoCloudDownloadOutline size={15}/></button>
                <button type="button" className={ghostClass} title="Export PDF (Printable directory: download formatted contacts for viewing/printing)" onClick={exportContactsPdf}><IoDocumentTextOutline size={15}/></button>
                <button type="button" className={ghostClass} title="Import (Restore Backup: upload a previously exported phonebook JSON file)" onClick={()=>fileInputRef.current?.click()}><IoCloudUploadOutline size={15}/></button>
                <input ref={fileInputRef} type="file" accept="application/json" hidden onChange={importContacts}/>
              </div>
            </div>

            {/* Search */}
            <div className="relative mt-2">
              <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-stone-400"><IoSearchOutline size={15}/></div>
              <input className={`${inputClass} pl-9 py-2`} value={query} placeholder="Search name, phone, email, tags..." onChange={e=>{setQuery(e.target.value);if(!e.target.value.trim())setSuggestions([])}}/>
              {suggestions.length>0&&(
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-white/95 p-2.5 shadow-xl backdrop-blur-md dark:border-stone-700 dark:bg-stone-900/95"
                  style={{animation:'fadeIn 0.2s ease-out'}}>
                  <span className="w-full text-[9px] font-black uppercase tracking-wider text-stone-400">Suggestions:</span>
                  {suggestions.map(item=>(
                    <button key={item} type="button" className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[10px] font-bold text-stone-700 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:text-emerald-400" onClick={()=>setQuery(item)}>{item}</button>
                  ))}
                </div>
              )}
            </div>

            {/* Filters row */}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-stone-500 dark:text-stone-400"><IoFunnelOutline size={12}/><span>Filter:</span></div>
              <select className={`${inputClass} w-auto min-w-24 py-1 text-[11px]`} value={tag} onChange={e=>setTag(e.target.value)}>
                <option value="all">All tags</option>{tags.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
              <select className={`${inputClass} w-auto min-w-24 py-1 text-[11px]`} value={sort} onChange={e=>setSort(e.target.value)}>
                <option value="name">Name</option><option value="company">Company</option><option value="email">Email</option><option value="recentAt">Recent</option>
              </select>
              <button type="button" className={`${ghostClass} py-1 text-[10px]`} onClick={()=>setDirection(direction==='asc'?'desc':'asc')}>{direction==='asc'?'↑ Asc':'↓ Desc'}</button>
            </div>
          </div>

          {upcomingBirthdays.length > 0 && (
            <div className="shrink-0 mx-4 mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-950/10">
              <div className="flex items-center gap-1.5 font-black text-amber-800 dark:text-amber-400 mb-1 animate-pulse">
                <span className="text-sm">🎂</span>
                <span>Upcoming Birthdays (Next 7 Days)</span>
              </div>
              <div className="grid gap-1">
                {upcomingBirthdays.map((c) => (
                  <div key={c.id} className="flex justify-between items-center text-stone-700 dark:text-stone-300">
                    <span className="font-bold">{c.name}</span>
                    <span>
                      {c.daysRemaining === 0 ? 'Today! 🎉' : c.daysRemaining === 1 ? 'Tomorrow' : `in ${c.daysRemaining} days`}
                      {c.age > 0 && ` (${c.age} years)`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {notice&&<div className="shrink-0 mx-4 mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-400">{notice}</div>}

          {/* Scrollable contact list */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid gap-2" aria-busy={loading}>
              {contacts.map((contact,idx)=>(
                <article key={contact.id} onClick={()=>markRecent(contact)}
                  className={`group flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all duration-200 hover:-translate-y-0.5 ${selected?.id===contact.id?'border-emerald-500 bg-emerald-500/5 shadow-sm shadow-emerald-600/10 dark:border-emerald-400 dark:bg-emerald-500/5':'border-stone-200 bg-white hover:border-emerald-400/60 hover:shadow-md dark:border-stone-700/60 dark:bg-[#182220]/60 dark:hover:border-emerald-400/50'}`}
                  style={{animation:`cardEnter 0.35s ${idx*30}ms cubic-bezier(0.16,1,0.3,1) both`}}>
                  <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${getAvatarGradient(contact.name)} text-xs font-black text-white shadow`}>
                    {contact.name.slice(0,2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="truncate text-base font-black text-stone-900 transition-colors group-hover:text-emerald-700 dark:text-stone-50 dark:group-hover:text-emerald-400">{contact.name}</h3>
                      {contact.favorite && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                          ★ Fav
                        </span>
                      )}
                      <button type="button" className="ml-auto shrink-0 text-amber-500 transition hover:scale-125" onClick={e=>{e.stopPropagation();toggleFavorite(contact.id)}}>
                        {contact.favorite?<IoStar size={15}/>:<IoStarOutline size={15} className="opacity-40 hover:opacity-100"/>}
                      </button>
                    </div>
                    <p className="truncate text-sm font-semibold text-stone-500 dark:text-stone-400">{contact.company}</p>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-stone-400 dark:text-stone-500">
                      <span className="flex items-center gap-1"><IoCallOutline size={11}/>{contact.phone}</span>
                      <span className="flex items-center gap-1 truncate"><IoMailOutline size={11}/>{contact.email}</span>
                    </div>
                    {contact.tags?.length>0&&(
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {contact.tags.map(t=>(
                          <span key={t} className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/10 bg-emerald-500/5 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <button type="button" className="rounded-lg p-1.5 text-stone-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-400" onClick={e=>{e.stopPropagation();editContact(contact)}} title="Edit"><IoPencilOutline size={14}/></button>
                    <button type="button" className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400" onClick={e=>{e.stopPropagation();deleteContact(contact.id)}} title="Delete"><IoTrashOutline size={14}/></button>
                  </div>
                </article>
              ))}
              {!contacts.length&&(
                <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-8 text-center dark:border-stone-700 dark:bg-stone-900/30" style={{animation:'fadeIn 0.3s ease-out'}}>
                  <IoSearchOutline className="mx-auto mb-2 text-3xl text-stone-300 dark:text-stone-700"/>
                  <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">No contacts found.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT: Contact Card */}
        <aside className={`${panelClass} w-full lg:w-64 shrink-0 ${mobileTab === 'detail' ? 'flex' : 'hidden lg:flex'}`} style={{animation:'slideInRight 0.4s 0.2s cubic-bezier(0.16,1,0.3,1) both'}}>
          <div className="shrink-0 flex items-center justify-between border-b border-stone-200/60 px-4 py-3 dark:border-stone-700/50">
            <h2 className="flex items-center gap-1.5 text-sm font-black text-stone-900 dark:text-stone-50">
              <IoCardOutline className="text-emerald-500" size={17}/>Contact Card
            </h2>
            <button
              type="button"
              className="lg:hidden text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              onClick={() => setMobileTab('list')}
            >
              Back to List
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {selected ? (
              <div className="space-y-4" style={{animation:'scaleIn 0.3s cubic-bezier(0.16,1,0.3,1)'}}>
                <div className="rounded-xl border border-stone-200/60 bg-gradient-to-br from-stone-100 to-stone-50 p-4 text-center dark:border-stone-700/50 dark:from-[#15201e] dark:to-[#111817]">
                  <div className={`mx-auto mb-2 grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br ${getAvatarGradient(selected.name)} text-lg font-black text-white shadow-md`}>{selected.name.slice(0,2).toUpperCase()}</div>
                  <h3 className="text-base font-black text-stone-900 dark:text-stone-50">{selected.name}</h3>
                  <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">{selected.company}</p>
                  
                  {/* Share actions */}
                  <div className="mt-3 flex justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const text = `Contact Details:\nName: ${selected.name}\nPhone: ${selected.phone}\nEmail: ${selected.email}\nCompany: ${selected.company}`;
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1 text-[10px] font-bold text-stone-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-emerald-400"
                      title="Share via WhatsApp"
                    >
                      <IoLogoWhatsapp className="text-emerald-500" size={12}/>
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrContact(selected)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1 text-[10px] font-bold text-stone-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-emerald-400"
                      title="Show QR Code"
                    >
                      <IoQrCodeOutline className="text-teal-500" size={12}/>
                      <span>QR Code</span>
                    </button>
                  </div>
                </div>
                
                <dl className="space-y-3">
                  {[
                    ['Phone',selected.phone,<IoCallOutline size={11}/>],
                    ['Email',selected.email,<IoMailOutline size={11}/>],
                    ['Address',selected.address,<IoLocationOutline size={11}/>],
                    ['Birthday',selected.birthday ? `${new Date(selected.birthday).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})} ${getZodiac(selected.birthday)}` : null, <IoCalendarOutline size={11}/>],
                    ['Updated',new Date(selected.updatedAt).toLocaleDateString(),<IoCalendarOutline size={11}/>],
                  ].map(([key,val,icon])=>val?(
                    <div key={key} className="border-b border-stone-100 pb-2.5 dark:border-stone-800/60">
                       <dt className="mb-0.5 flex items-center gap-1 text-[13px] font-black uppercase tracking-wider text-stone-400 dark:text-stone-500">{icon}<span>{key}</span></dt>
                       <dd className="break-words text-base font-semibold text-stone-800 dark:text-stone-200">{val}</dd>
                    </div>
                  ):null)}
                </dl>

                {/* Notes Timeline */}
                <div className="border-t border-stone-200/60 pt-4 dark:border-stone-700/50">
                  <h4 className="mb-2 text-xs font-black uppercase tracking-wider text-stone-400 dark:text-stone-500 flex items-center gap-1">
                    <IoDocumentTextOutline size={12} className="text-emerald-500"/>
                    <span>Timeline Notes</span>
                  </h4>
                  
                  {/* Notes List */}
                  <div className="max-h-48 overflow-y-auto space-y-2 mb-3 pr-1">
                    {selected.notes && selected.notes.length > 0 ? (
                      [...selected.notes].reverse().map(note => (
                        <div key={note.id} className="relative group/note rounded-lg bg-stone-50/80 p-2 border border-stone-200/60 text-[11px] dark:bg-stone-900/40 dark:border-stone-850">
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            className="absolute right-1.5 top-1.5 text-stone-400 hover:text-red-500 opacity-0 group-hover/note:opacity-100 transition-opacity"
                            title="Delete note"
                          >
                            <IoTrashOutline size={11}/>
                          </button>
                          <p className="text-stone-700 dark:text-stone-350 pr-4 break-words leading-relaxed">{note.text}</p>
                          <span className="block mt-1 text-[9px] text-stone-400 dark:text-stone-500 font-medium">
                            {new Date(note.createdAt).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-center py-2 text-[11px] font-semibold text-stone-400 dark:text-stone-500">No interaction notes recorded.</p>
                    )}
                  </div>

                  {/* Add Note Form */}
                  <form onSubmit={handleAddNote} className="flex gap-1.5">
                    <input
                      className={`${inputClass} py-1.5 px-2.5 text-xs flex-1`}
                      placeholder="Add note..."
                      value={newNote}
                      onChange={e => setNewNote(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-700 dark:bg-emerald-50 dark:hover:bg-emerald-600"
                    >
                      Add
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center">
                <IoPersonOutline className="mx-auto mb-2 text-4xl text-stone-300 dark:text-stone-700"/>
                <p className="text-sm font-semibold text-stone-400 dark:text-stone-500">Select a contact to view details.</p>
              </div>
            )}

            {recentContacts.length>0&&(
              <div className="mt-5 border-t border-stone-200/60 pt-4 dark:border-stone-700/50">
                <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-stone-400 dark:text-stone-500">Recent Hits</h3>
                <div className="grid gap-1.5">
                  {recentContacts.map(c=>(
                    <button key={c.id} type="button" className="group rounded-lg border border-stone-200 bg-white p-2.5 text-left transition hover:border-emerald-400 dark:border-stone-700 dark:bg-stone-900/50 dark:hover:border-emerald-400" onClick={()=>markRecent(c)}>
                      <span className="block text-sm font-bold text-stone-800 group-hover:text-emerald-700 dark:text-stone-200 dark:group-hover:text-emerald-400">{c.name}</span>
                      <span className="block truncate text-xs text-stone-400 dark:text-stone-500">{c.company}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* QR Code Sharing Modal */}
      {qrContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setQrContact(null)}>
          <div className="relative w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-700/60 dark:bg-[#182220] text-center" style={{animation: 'scaleIn 0.3s cubic-bezier(0.16,1,0.3,1)'}} onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setQrContact(null)}
              className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <IoCloseOutline size={20}/>
            </button>
            <h3 className="text-lg font-black text-stone-900 dark:text-stone-50 mb-1">Share QR Code</h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">Scan this code with a phone to add <strong className="font-extrabold text-emerald-600 dark:text-emerald-450">{qrContact.name}</strong> to contacts</p>
            <div className="mx-auto my-4 w-52 h-52 bg-white rounded-xl p-2.5 border border-stone-200 flex items-center justify-center shadow-sm">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                  `BEGIN:VCARD\nVERSION:3.0\nFN:${qrContact.name}\nTEL:${qrContact.phone}\nEMAIL:${qrContact.email}\nORG:${qrContact.company}\nADR:${qrContact.address}\nEND:VCARD`
                )}`}
                alt="vCard QR Code"
                className="w-full h-full animate-fade-in"
              />
            </div>
            <button
              type="button"
              onClick={() => setQrContact(null)}
              className="mt-2 w-full rounded-lg bg-stone-100 py-2.5 text-xs font-black text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-705"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
