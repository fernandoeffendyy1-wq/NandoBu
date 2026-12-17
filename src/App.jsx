import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, ArrowLeftRight, CalendarDays, KanbanSquare, ListTodo,
  ChartNoAxesCombined, Wallet, Settings, Search, Bell, Plus, ArrowUpRight,
  ArrowDownRight, MoreHorizontal, ChevronDown, Target, Sparkles, Menu, X,
  Check, Clock3, PiggyBank, LogOut, LoaderCircle
} from "lucide-react";
import { supabase } from "./lib/supabase";
import Investment from "./Investment.jsx";

const nav = [
  { label: "Ringkasan", icon: LayoutDashboard },
  { label: "Transaksi", icon: ArrowLeftRight },
  { label: "Kalender", icon: CalendarDays },
  { label: "Kanban", icon: KanbanSquare },
  { label: "To-do list", icon: ListTodo },
  { label: "Analisis", icon: ChartNoAxesCombined },
  { label: "Investasi", icon: ChartNoAxesCombined },
];
const money = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n || 0));
const dateLabel = (value) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
const mapTransaction = (row) => ({ id: row.id, title: row.title, category: row.category, date: dateLabel(row.occurred_at), dateISO: row.occurred_at, amount: Number(row.amount), type: row.kind, icon: row.kind === "income" ? "↗" : "•" });
const mapTask = (row) => { const status = row.status === "done" ? "complete" : (["backlog","in_progress","validate","complete"].includes(row.status) ? row.status : "backlog"); return { id: row.id, title: row.title, done: status === "complete", status, due: row.due_at ? dateLabel(row.due_at) : "Tanpa tenggat" }; };

function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [active, setActive] = useState("Ringkasan");
  const [transactions, setTransactions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [newTask, setNewTask] = useState("");
  const [form, setForm] = useState({ title: "", amount: "", type: "expense", category: "Kebutuhan" });

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setDataError(error.message);
      setSession(data?.session ?? null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setDataError("");
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      if (!session?.user?.id) { setTransactions([]); setTasks([]); return; }
      setDataLoading(true);
      setDataError("");
      const [tx, taskRows] = await Promise.all([
        supabase.from("transactions").select("*").order("occurred_at", { ascending: false }),
        supabase.from("financial_tasks").select("*").order("created_at", { ascending: false }),
      ]);
      if (cancelled) return;
      if (tx.error || taskRows.error) setDataError(tx.error?.message || taskRows.error?.message || "Gagal memuat data.");
      else {
        setTransactions((tx.data || []).map(mapTransaction));
        setTasks((taskRows.data || []).map(mapTask));
      }
      setDataLoading(false);
    }
    loadData();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id) return;
    const channel = supabase.channel("nando-transactions-" + session.user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: "user_id=eq." + session.user.id }, async () => {
        const { data, error } = await supabase.from("transactions").select("*").order("occurred_at", { ascending: false });
        if (!error) setTransactions((data || []).map(mapTransaction));
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session?.user?.id]);

  const totals = useMemo(() => transactions.reduce((a, t) => {
    if (t.type === "income") a.income += t.amount;
    if (t.type === "expense") a.expense += t.amount;
    return a;
  }, { income: 0, expense: 0 }), [transactions]);
  const balance = totals.income - totals.expense;

  async function addTransaction(e) {
    e.preventDefault();
    if (!form.title.trim() || Number(form.amount) <= 0 || !session?.user?.id) return;
    const { data, error } = await supabase.from("transactions").insert({
      user_id: session.user.id,
      title: form.title.trim(),
      category: form.category,
      kind: form.type,
      amount: Number(form.amount),
      occurred_at: new Date().toISOString(),
    }).select("*").single();
    if (error) { setDataError(error.message); return; }
    setTransactions((current) => [mapTransaction(data), ...current]);
    setForm({ title: "", amount: "", type: "expense", category: "Kebutuhan" });
    setShowForm(false);
    setDataError("");
  }

  async function addTask(e) {
    e.preventDefault();
    if (!newTask.trim() || !session?.user?.id) return;
    const { data, error } = await supabase.from("financial_tasks").insert({
      user_id: session.user.id, title: newTask.trim(), status: "backlog",
    }).select("*").single();
    if (error) { setDataError(error.message); return; }
    setTasks((current) => [mapTask(data), ...current]);
    setNewTask("");
    setDataError("");
  }

  async function toggleTask(task) {
    const status = task.done ? "backlog" : "complete";
    const { data, error } = await supabase.from("financial_tasks").update({ status }).eq("id", task.id).select("*").single();
    if (error) { setDataError(error.message); return; }
    setTasks((current) => current.map((item) => item.id === task.id ? mapTask(data) : item));
  }

  async function moveTask(task, status) {\n    const { data, error } = await supabase.from("financial_tasks").update({ status }).eq("id", task.id).select("*").single();\n    if (error) { setDataError(error.message); return; }\n    setTasks(current => current.map(item => item.id === task.id ? mapTask(data) : item));\n  }\n\n  const normalizedSearch = searchTerm.trim().toLocaleLowerCase("id-ID");\n  const searchTransactions = normalizedSearch ? transactions.filter(t => [t.title,t.category,t.date].join(" ").toLocaleLowerCase("id-ID").includes(normalizedSearch)).slice(0,6) : [];\n  const searchTasks = normalizedSearch ? tasks.filter(t => [t.title,t.status,t.due].join(" ").toLocaleLowerCase("id-ID").includes(normalizedSearch)).slice(0,6) : [];\n\n  if (!authReady) return <div className="auth-loading"><LoaderCircle className="spin" size={25}/> Memeriksa sesi NandoGet...</div>;
  if (!session) return <AuthScreen />;

  const pageTitle = active === "Ringkasan" ? "Ringkasan keuangan" : active;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark">N</div><span>Nando<span className="brand-light">Get</span></span><button className="mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace"><div className="workspace-avatar">N</div><span><b>Personal space</b><small>Keuangan pribadi</small></span><ChevronDown size={15}/></div>
        <div className="nav-label">MENU UTAMA</div>
        <nav>{nav.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActive(label); setShowForm(false); setMobileNav(false); }} className={active === label ? "nav-item active" : "nav-item"}><Icon size={18}/><span>{label}</span>{label === "To-do list" && <i className="nav-count">{tasks.filter(t => !t.done).length}</i>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={17}/></div><b>Keuangan lebih terarah</b><p>Bangun kebiasaan finansial yang lebih sehat, satu langkah setiap hari.</p><button onClick={() => setActive("Analisis")}>Lihat insight <ArrowUpRight size={14}/></button></div><button className={active === "Pengaturan" ? "nav-item active" : "nav-item"} onClick={() => { setActive("Pengaturan"); setShowForm(false); setMobileNav(false); }}><Settings size={18}/>Pengaturan</button><button className="profile profile-trigger" onClick={() => setShowProfile(true)}><div className="profile-avatar">{(session.user.user_metadata?.full_name || session.user.email || "N").slice(0,1).toUpperCase()}</div><span><b>{session.user.user_metadata?.full_name || session.user.email}</b><small>Profil akun · buka</small></span></button></div>
      </aside>
      {mobileNav && <button className="scrim" aria-label="Tutup menu" onClick={() => setMobileNav(false)}/>}
      <main className="main-area">
        <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="search-box" onClick={() => { setShowSearch(v => !v); setSearchTerm(""); }} aria-label="Buka pencarian"><Search size={16}/><span>Cari apa saja...</span><kbd>⌘ K</kbd></button><button className="icon-btn notification" aria-label="Notifikasi" onClick={() => setShowNotifications(v => !v)}><Bell size={18}/><i/></button><button className="top-avatar avatar-button" aria-label="Profil" onClick={() => setShowProfile(true)}>{(session.user.user_metadata?.full_name || session.user.email || "N").slice(0,1).toUpperCase()}</button></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow">{new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date()).toUpperCase()}</div><h1>{pageTitle}</h1><p>Kelola uang dengan lebih sadar. Sedikit demi sedikit, jadi lebih baik.</p></div>{active === "Transaksi" && <button className="primary-btn" onClick={() => setShowForm(true)}><Plus size={17}/> Tambah transaksi</button>}</div>
          {dataError && <div className="data-alert" role="alert">{dataError}</div>}
          {dataLoading ? <div className="loading-inline"><LoaderCircle className="spin" size={20}/> Memuat data keuangan...</div> :
            active === "Ringkasan" ? <Dashboard totals={totals} balance={balance} transactions={transactions} tasks={tasks} onToggleTask={toggleTask} /> :
            active === "Transaksi" ? <Transactions transactions={transactions} onAdd={() => setShowForm(true)} /> :
            active === "To-do list" ? <Todo tasks={tasks} onToggle={toggleTask} newTask={newTask} setNewTask={setNewTask} onAdd={addTask} /> :
            active === "Kanban" ? <Kanban tasks={tasks} onMove={moveTask} /> :
            active === "Kalender" ? <Calendar transactions={transactions} tasks={tasks} /> : active === "Investasi" ? <Investment userId={session.user.id} /> : active === "Pengaturan" ? <AccountSettings session={session} /> : <Analytics transactions={transactions} totals={totals} balance={balance} />}
        </div>
      </main>
      {showSearch && <div className="global-search-backdrop" onClick={() => setShowSearch(false)}><section className="global-search-panel" onClick={e => e.stopPropagation()}><div className="global-search-input"><Search size={18}/><input autoFocus placeholder="Cari tugas, transaksi, atau kategori..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}/><button onClick={()=>setShowSearch(false)} aria-label="Tutup pencarian"><X size={17}/></button></div>{!normalizedSearch ? <p className="search-hint">Ketik kata kunci untuk mencari data di NandoGet.</p> : <><div className="search-results-label">TUGAS ({searchTasks.length})</div>{searchTasks.map(t=><button className="search-result" key={"task-"+t.id} onClick={()=>{setActive("Kanban");setShowSearch(false);}}><span className="search-result-icon"><ListTodo size={16}/></span><span><b>{t.title}</b><small>Kanban · {t.status.replace("_"," ")}</small></span><ArrowUpRight size={15}/></button>)}<div className="search-results-label">TRANSAKSI ({searchTransactions.length})</div>{searchTransactions.map(t=><button className="search-result" key={"tx-"+t.id} onClick={()=>{setActive("Transaksi");setShowSearch(false);}}><span className="search-result-icon"><ArrowLeftRight size={16}/></span><span><b>{t.title}</b><small>{t.category} · {t.date}</small></span><ArrowUpRight size={15}/></button>)}{!searchTasks.length&&!searchTransactions.length&&<p className="search-hint">Tidak ada hasil untuk “{searchTerm}”.</p>}</>}</section></div>}{showNotifications && <NotificationsPanel onClose={() => setShowNotifications(false)} tasks={tasks} transactions={transactions} />}{showProfile && <ProfileModal session={session} onClose={() => setShowProfile(false)} onSaved={() => setShowProfile(false)} />}{showForm && active === "Transaksi" && <div className="modal-backdrop" onClick={() => setShowForm(false)}><form className="modal" onSubmit={addTransaction} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">CATAT KEUANGAN</span><h2>Transaksi baru</h2></div><button type="button" className="icon-btn" onClick={() => setShowForm(false)}><X size={19}/></button></div><div className="type-switch"><button type="button" className={form.type === "expense" ? "selected expense" : ""} onClick={() => setForm({...form,type:"expense"})}>Pengeluaran</button><button type="button" className={form.type === "income" ? "selected income" : ""} onClick={() => setForm({...form,type:"income"})}>Pemasukan</button></div><label>Nama transaksi<input autoFocus required placeholder="Contoh: Makan siang" value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></label><label>Nominal (Rp)<input type="number" min="1" required placeholder="0" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})}/></label><label>Kategori<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}><option>Kebutuhan</option><option>Tagihan</option><option>Transportasi</option><option>Hiburan</option><option>Kesehatan</option><option>Pendidikan</option><option>Investasi</option><option>Pemasukan</option></select></label><button className="primary-btn full-btn" type="submit"><Plus size={17}/> Simpan transaksi</button></form></div>}
    </div>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}` } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setError(result.error.message);
    else if (mode === "signup" && !result.data.session) setMessage("Akun berhasil dibuat. Periksa email untuk konfirmasi, lalu masuk ke NandoGet.");
    else setMessage(mode === "signup" ? "Akun berhasil dibuat." : "Berhasil masuk.");
  }
  return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><div className="brand-mark">N</div><span>Nando<span className="brand-light">Get</span></span></div><div className="eyebrow">PERSONAL FINANCE WORKSPACE</div><h1>{mode === "login" ? "Selamat datang kembali" : "Buat akun NandoGet"}</h1><p className="auth-subtitle">Catat, rencanakan, dan pahami keuanganmu dalam satu tempat.</p><div className="auth-tabs"><button className={mode === "login" ? "chosen" : ""} onClick={() => {setMode("login");setMessage("");setError("");}}>Masuk</button><button className={mode === "signup" ? "chosen" : ""} onClick={() => {setMode("signup");setMessage("");setError("");}}>Daftar</button></div><form onSubmit={submit}><label>Email<input type="email" required autoComplete="email" placeholder="nama@email.com" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required minLength="6" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Minimal 6 karakter" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary-btn full-btn" disabled={busy} type="submit">{busy ? <LoaderCircle className="spin" size={16}/> : null}{mode === "login" ? "Masuk ke NandoGet" : "Buat akun gratis"}</button></form>{error && <div className="auth-error">{error}</div>}{message && <div className="auth-message">{message}</div>}<small className="auth-footnote">Data keuangan disimpan di akunmu dan dilindungi kebijakan akses per pengguna.</small></div></div>;
}

function Dashboard({ totals, balance, transactions, tasks, onToggleTask }) {
  return <><section className="stats-grid"><Stat title="Total saldo" value={money(balance)} note="Saldo bersih tercatat" icon={Wallet} tone="dark" trend="Saat ini"/><Stat title="Total pemasukan" value={money(totals.income)} note="Dari semua sumber" icon={ArrowDownRight} tone="green" trend="Masuk"/><Stat title="Total pengeluaran" value={money(totals.expense)} note="Pengeluaran tercatat" icon={ArrowUpRight} tone="orange" trend="Keluar"/><Stat title="Transaksi tercatat" value={String(transactions.length)} note="Semua catatan akun" icon={Target} tone="purple" trend="Tersimpan"/></section>
  <section className="dashboard-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Arus kas</h3><p>Ringkasan transaksi yang tersimpan</p></div><span className="select-pill">Semua data</span></div><div className="cash-summary"><div><i className="dot income-dot"/> Pemasukan <b>{money(totals.income)}</b></div><div><i className="dot expense-dot"/> Pengeluaran <b>{money(totals.expense)}</b></div></div><div className="cash-bar"><i style={{width:totals.income+totals.expense ? (totals.income/(totals.income+totals.expense)*100)+"%" : "0%"}}/></div><p className="chart-caption">Perbandingan total pemasukan dan pengeluaran dari catatan akun.</p></div>
  <div className="panel goal-panel"><div className="panel-heading"><div><h3>Ringkasan saldo</h3><p>Posisi keuangan tercatat</p></div><Wallet size={18}/></div><div className="balance-highlight">{money(balance)}</div><p className="chart-caption">Saldo dihitung dari pemasukan dikurangi pengeluaran. Transfer belum masuk perhitungan.</p></div></section>
  <section className="bottom-grid"><div className="panel transactions-panel"><div className="panel-heading"><div><h3>Transaksi terbaru</h3><p>Aktivitas keuangan terakhirmu</p></div></div><div className="transaction-list">{transactions.slice(0,6).map(t=><div className="transaction-row" key={t.id}><div className={t.type==="income"?"transaction-icon inc":"transaction-icon exp"}>{t.icon}</div><div className="transaction-info"><b>{t.title}</b><small>{t.category} · {t.date}</small></div><strong className={t.type==="income"?"positive":""}>{t.type==="income"?"+":"−"}{money(t.amount)}</strong></div>)}{!transactions.length && <p className="empty-state">Belum ada transaksi. Tambahkan catatan pertamamu.</p>}</div></div>
  <div className="panel todo-panel"><div className="panel-heading"><div><h3>Daftar tugas</h3><p>Jaga progres hari ini</p></div><span className="task-badge">{tasks.filter(t=>t.done).length}/{tasks.length}</span></div><div className="task-list">{tasks.slice(0,5).map(t=><button className="task-row" key={t.id} onClick={()=>onToggleTask(t)}><span className={t.done?"task-check checked":"task-check"}>{t.done&&<Check size={12}/>}</span><span className={t.done?"task-title completed":"task-title"}>{t.title}<small><Clock3 size={12}/>{t.due}</small></span></button>)}{!tasks.length && <p className="empty-state">Belum ada tugas.</p>}</div></div></section></>;
}
function Stat({title,value,note,icon:Icon,tone,trend}) { return <div className="stat-card"><div className="stat-top"><span>{title}</span><i className={`stat-icon ${tone}`}><Icon size={17}/></i></div><strong>{value}</strong><div className="stat-bottom"><small>{note}</small><em>{trend}</em></div></div>; }
function Transactions({transactions,onAdd}) { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Semua transaksi</h3><p>Catatan pemasukan dan pengeluaran tersimpan</p></div><button className="primary-btn" onClick={onAdd}><Plus size={16}/> Transaksi baru</button></div><div className="table-wrap"><table><thead><tr><th>TRANSAKSI</th><th>KATEGORI</th><th>TANGGAL</th><th>NOMINAL</th></tr></thead><tbody>{transactions.map(t=><tr key={t.id}><td><b>{t.title}</b></td><td>{t.category}</td><td>{t.date}</td><td className={t.type==="income"?"positive":"amount"}>{t.type==="income"?"+":"−"}{money(t.amount)}</td></tr>)}</tbody></table>{!transactions.length&&<p className="empty-state">Belum ada transaksi.</p>}</div></div>; }
function Todo({tasks,onToggle,newTask,setNewTask,onAdd}) { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Fokus hari ini</h3><p>Tugas disimpan di database akunmu.</p></div><span className="task-badge">{tasks.filter(t=>t.done).length} dari {tasks.length} selesai</span></div><form className="task-create" onSubmit={onAdd}><input aria-label="Tugas baru" placeholder="Tulis tugas keuangan baru..." value={newTask} onChange={e=>setNewTask(e.target.value)}/><button className="primary-btn" type="submit"><Plus size={15}/> Tambah tugas</button></form><div className="task-list large">{tasks.map(t=><button className="task-row" key={t.id} onClick={()=>onToggle(t)}><span className={t.done?"task-check checked":"task-check"}>{t.done&&<Check size={12}/>}</span><span className={t.done?"task-title completed":"task-title"}>{t.title}<small><Clock3 size={12}/>{t.due}</small></span></button>)}</div>{!tasks.length&&<p className="empty-state">Belum ada tugas. Tambahkan tugas pertamamu.</p>}</div>; }
function Kanban({tasks,onMove}) {\n const columns=[{id:"backlog",title:"Prioritized backlog",subtitle:"To-do list",dot:""},{id:"in_progress",title:"Work in progress",subtitle:"Sedang dikerjakan",dot:"dot-1"},{id:"validate",title:"Validate",subtitle:"Perlu diperiksa",dot:"dot-2"},{id:"complete",title:"Complete",subtitle:"Selesai",dot:"dot-3"}];\n const [dragged,setDragged]=useState(null);\n return <div className="kanban-board-wrap"><div className="kanban-board-heading"><div><span className="eyebrow">WORKFLOW BOARD</span><h2>Kelola progres tugas</h2><p>Geser kartu antar-kolom atau ubah status melalui pilihan pada kartu.</p></div><span className="task-badge">{tasks.length} kartu</span></div><div className="kanban-grid kanban-four">{columns.map(col=>{const cards=tasks.filter(t=>t.status===col.id);return <section className={"kanban-column kanban-stage-"+col.id} key={col.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(dragged)onMove(dragged,col.id);setDragged(null);}}><div className="kanban-title"><span><i className={"kanban-dot "+col.dot}/><span>{col.title}<small>{col.subtitle}</small></span></span><b>{cards.length}</b></div><div className="kanban-cards">{cards.map(c=><article className="kanban-card" key={c.id} draggable onDragStart={()=>setDragged(c)} onDragEnd={()=>setDragged(null)}><div className="kanban-card-top"><span className="eyebrow">TUGAS</span><span className="kanban-grip" title="Seret kartu">⠿</span></div><b>{c.title}</b><small><CalendarDays size={13}/> {c.due}</small><label className="kanban-move-label">Pindahkan ke<select aria-label={"Pindahkan "+c.title} value={c.status} onChange={e=>onMove(c,e.target.value)}>{columns.map(x=><option value={x.id} key={x.id}>{x.title}</option>)}</select></label></article>)}{!cards.length&&<p className="kanban-empty">Lepaskan kartu di sini</p>}</div></section>})}</div></div>;\n}
function monthKey(date) { const d = new Date(date); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"); }
function Calendar({transactions,tasks}) {
 const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
 const year=month.getFullYear(),m=month.getMonth(),days=new Date(year,m+1,0).getDate(),offset=(new Date(year,m,1).getDay()+6)%7;
 const key=year+"-"+String(m+1).padStart(2,"0");
 const tx=transactions.filter(t=>t.dateISO&&monthKey(t.dateISO)===key);
 const income=tx.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0);
 const expense=tx.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
 const byDay=tx.reduce((a,t)=>{const d=new Date(t.dateISO).getDate();(a[d] ||= {income:0,expense:0,items:[]});a[d][t.type]+=t.amount;a[d].items.push(t);return a;},{});
 const monthTasks=tasks.filter(t=>t.due!=="Tanpa tenggat");
 const label=new Intl.DateTimeFormat("id-ID",{month:"long",year:"numeric"}).format(month);
 return <div className="month-page">
  <section className="month-summary">
   <div className="month-summary-head"><div><span className="eyebrow">RINGKASAN BULANAN</span><h2>{label}</h2></div><div className="month-nav"><button onClick={()=>setMonth(new Date(year,m-1,1))} aria-label="Bulan sebelumnya">‹</button><button onClick={()=>setMonth(new Date())}>Hari ini</button><button onClick={()=>setMonth(new Date(year,m+1,1))} aria-label="Bulan berikutnya">›</button></div></div>
   <div className="month-kpis"><div><small>Total pendapatan</small><b className="positive">{money(income)}</b></div><div><small>Total pengeluaran</small><b className="negative">{money(expense)}</b></div><div><small>Margin bersih</small><b className={income-expense>=0?"positive":"negative"}>{money(income-expense)}</b></div></div>
   <p className="chart-caption">Margin bersih = pendapatan dikurangi pengeluaran. Hanya transaksi yang tercatat pada bulan ini yang dihitung.</p>
  </section>
  <section className="panel page-panel"><div className="panel-heading"><div><h3>Kalender arus kas</h3><p>Pilih tanggal untuk melihat pemasukan dan pengeluaran hari tersebut.</p></div></div>
   <div className="finance-calendar"><div className="finance-weekdays">{["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(x=><b key={x}>{x}</b>)}</div><div className="finance-days">{Array.from({length:offset},(_,i)=><div className="finance-day blank" key={"b"+i}/>)}{Array.from({length:days},(_,i)=>{const d=i+1,v=byDay[d];return <div className={"finance-day"+(d===new Date().getDate()&&m===new Date().getMonth()&&year===new Date().getFullYear()?" today":"")} key={d}><b>{d}</b>{v&&<><small className="day-income">+{money(v.income)}</small><small className="day-expense">−{money(v.expense)}</small><small className={v.income-v.expense>=0?"day-margin positive":"day-margin negative"}>Net {money(v.income-v.expense)}</small></>}</div>})}</div></div>
   <div className="calendar-legend"><span className="day-income">● Pemasukan</span><span className="day-expense">● Pengeluaran</span><span>Margin bersih per hari</span></div>
  </section>
  <section className="panel page-panel"><div className="panel-heading"><div><h3>Transaksi bulan ini</h3><p>{tx.length} transaksi tercatat · {monthTasks.length} tugas bertenggat</p></div></div><div className="table-wrap"><table><thead><tr><th>TANGGAL</th><th>TRANSAKSI</th><th>KATEGORI</th><th>NOMINAL</th></tr></thead><tbody>{[...tx].sort((a,b)=>new Date(b.dateISO)-new Date(a.dateISO)).map(t=><tr key={t.id}><td>{t.date}</td><td><b>{t.title}</b></td><td>{t.category}</td><td className={t.type==="income"?"positive":"negative"}>{t.type==="income"?"+":"−"}{money(t.amount)}</td></tr>)}</tbody></table>{!tx.length&&<p className="empty-state">Belum ada transaksi pada bulan ini.</p>}</div></section>
 </div>;
}
function Analytics({transactions,totals,balance}) {
 const [month,setMonth]=useState(()=>monthKey(new Date()));
 const tx=transactions.filter(t=>t.dateISO&&monthKey(t.dateISO)===month);
 const income=tx.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0),expense=tx.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0),net=income-expense;
 const previous=new Date(month+"-01T00:00:00");previous.setMonth(previous.getMonth()-1);const prevKey=monthKey(previous);
 const prev=transactions.filter(t=>t.dateISO&&monthKey(t.dateISO)===prevKey);
 const prevIncome=prev.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0),prevExpense=prev.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
 const categories=Object.entries(tx.filter(t=>t.type==="expense").reduce((a,t)=>{a[t.category]=(a[t.category]||0)+t.amount;return a;},{})).sort((a,b)=>b[1]-a[1]);
 const savingsRate=income?net/income*100:0;
 const insights=[];
 if(!tx.length) insights.push("Belum ada transaksi pada bulan yang dipilih. Catat pemasukan dan pengeluaran agar analisis lebih akurat.");
 else {
  if(net<0) insights.push("Pengeluaran bulan ini lebih besar daripada pemasukan. Tinjau kategori pengeluaran terbesar dan tunda belanja non-esensial.");
  else if(savingsRate>=20) insights.push("Margin positif dan rasio sisa uang mencapai "+Math.round(savingsRate)+"%. Pertahankan kebiasaan menyisihkan dana sebelum belanja.");
  else insights.push("Margin masih positif, tetapi rasio sisa uang "+Math.round(savingsRate)+"%. Coba tetapkan target tabungan dan batas pengeluaran mingguan.");
  if(categories[0]) insights.push("Kategori pengeluaran terbesar adalah "+categories[0][0]+" sebesar "+money(categories[0][1])+". Periksa transaksi di kategori ini untuk peluang penghematan.");
  if(prev.length) insights.push("Dibanding bulan sebelumnya, pemasukan "+(income>=prevIncome?"naik":"turun")+" dan pengeluaran "+(expense>=prevExpense?"naik":"turun")+".");
 }
 return <><div className="analytics-toolbar"><div><span className="eyebrow">NANDOGET FINANCIAL COACH</span><h2>Analisis keuangan</h2><p>Insight otomatis berdasarkan transaksi akunmu, diperbarui saat data berubah.</p></div><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></div>
 <div className="stats-grid"><Stat title="Pendapatan bulan ini" value={money(income)} note="Bulan terpilih" icon={ArrowDownRight} tone="green" trend="Masuk"/><Stat title="Pengeluaran bulan ini" value={money(expense)} note="Bulan terpilih" icon={ArrowUpRight} tone="orange" trend="Keluar"/><Stat title="Margin bersih" value={money(net)} note="Pendapatan − pengeluaran" icon={Wallet} tone="dark" trend={net>=0?"Positif":"Defisit"}/><Stat title="Rasio sisa uang" value={Math.round(savingsRate)+"%"} note="Margin / pendapatan" icon={PiggyBank} tone="purple" trend="Bulan ini"/></div>
 <div className="analytics-grid"><section className="panel page-panel"><h3>AI Financial Coach · Insight otomatis</h3><p className="chart-caption">Coach saat ini memakai aturan analisis lokal dari data pribadimu; belum memakai model AI eksternal atau mengirim data ke layanan lain.</p><div className="coach-insights">{insights.map((x,i)=><div className="coach-insight" key={i}><span>{i+1}</span><p>{x}</p></div>)}</div></section>
 <section className="panel page-panel"><h3>Pengeluaran per kategori</h3>{categories.map(([name,value])=><div className="category-row" key={name}><div><b>{name}</b><strong>{money(value)}</strong></div><div className="category-track"><i style={{width:(expense?value/expense*100:0)+"%"}}/></div></div>)}{!categories.length&&<p className="empty-state">Belum ada pengeluaran bulan ini.</p>}</section></div>
 <section className="panel page-panel"><div className="panel-heading"><div><h3>Ringkasan sepanjang waktu</h3><p>Seluruh transaksi akun, bukan hanya bulan terpilih.</p></div></div><div className="month-kpis"><div><small>Total pemasukan</small><b className="positive">{money(totals.income)}</b></div><div><small>Total pengeluaran</small><b className="negative">{money(totals.expense)}</b></div><div><small>Saldo bersih tercatat</small><b>{money(balance)}</b></div></div></section></>;
}


function AccountSettings({session}) {
  const [prefs,setPrefs] = useState({transaction:true,task:true,weekly:false,...(session.user.user_metadata?.notification_preferences || {})});
  const [busy,setBusy] = useState(false), [message,setMessage] = useState(""), [error,setError] = useState("");
  async function save(){setBusy(true);setMessage("");setError("");const {error}=await supabase.auth.updateUser({data:{notification_preferences:prefs}});setBusy(false);if(error)setError(error.message);else setMessage("Preferensi berhasil disimpan pada akunmu.");}
  return <div className="settings-layout"><section className="panel page-panel"><div className="panel-heading"><div><h3>Preferensi notifikasi</h3><p>Atur pemberitahuan yang ingin ditampilkan NandoGet.</p></div><Bell size={19}/></div><div className="setting-row"><span><b>Aktivitas transaksi</b><small>Pemberitahuan saat catatan transaksi berhasil disimpan.</small></span><input type="checkbox" checked={!!prefs.transaction} onChange={e=>setPrefs({...prefs,transaction:e.target.checked})}/></div><div className="setting-row"><span><b>Pengingat tugas</b><small>Pengingat terkait daftar tugas dan progres.</small></span><input type="checkbox" checked={!!prefs.task} onChange={e=>setPrefs({...prefs,task:e.target.checked})}/></div><div className="setting-row"><span><b>Ringkasan mingguan</b><small>Preferensi untuk ringkasan aktivitas mingguan.</small></span><input type="checkbox" checked={!!prefs.weekly} onChange={e=>setPrefs({...prefs,weekly:e.target.checked})}/></div><button className="primary-btn settings-save" onClick={save} disabled={busy}>{busy?"Menyimpan...":"Simpan pengaturan"}</button>{message&&<div className="auth-message">{message}</div>}{error&&<div className="auth-error">{error}</div>}<p className="chart-caption">Pengaturan ini menyimpan preferensi akun. Notifikasi push/email otomatis belum diaktifkan.</p></section><section className="panel page-panel"><h3>Keamanan akun</h3><p className="chart-caption">Akun masuk menggunakan email yang terdaftar di Supabase.</p><div className="setting-row"><span><b>Email akun</b><small>{session.user.email}</small></span><span className="task-badge">Terverifikasi akun</span></div></section></div>;
}
function NotificationsPanel({onClose,tasks,transactions}) {
  return <div className="notification-popover"><div className="panel-heading"><div><h3>Notifikasi</h3><p>Ringkasan aktivitas akun</p></div><button className="icon-btn" onClick={onClose}><X size={17}/></button></div><div className="notification-item"><span className="notification-symbol"><ArrowLeftRight size={15}/></span><span><b>{transactions.length} transaksi tersimpan</b><small>Jumlah catatan keuangan di akunmu.</small></span></div><div className="notification-item"><span className="notification-symbol"><ListTodo size={15}/></span><span><b>{tasks.filter(t=>!t.done).length} tugas belum selesai</b><small>Periksa daftar tugas agar tidak terlewat.</small></span></div><p className="chart-caption">Ini adalah ringkasan aktivitas dalam aplikasi, bukan pemberitahuan push secara langsung.</p></div>;
}
function ProfileModal({session,onClose,onSaved}) {
  const [name,setName]=useState(session.user.user_metadata?.full_name || "");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
  async function save(e){e.preventDefault();setBusy(true);setError("");setMessage("");const {error}=await supabase.auth.updateUser({data:{full_name:name.trim()}});setBusy(false);if(error)setError(error.message);else{setMessage("Profil berhasil diperbarui.");onSaved();}}
  return <div className="modal-backdrop" onClick={onClose}><form className="modal" onSubmit={save} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">AKUN NANDOGET</span><h2>Profil saya</h2></div><button type="button" className="icon-btn" onClick={onClose}><X size={19}/></button></div><label>Nama tampilan<input value={name} onChange={e=>setName(e.target.value)} placeholder="Nama kamu"/></label><label>Email akun<input value={session.user.email || ""} disabled readOnly/></label><button className="primary-btn full-btn" type="submit" disabled={busy}>{busy?"Menyimpan...":"Simpan profil"}</button>{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}</form></div>;
}

export default App;
