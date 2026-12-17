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
const mapTransaction = (row) => ({ id: row.id, title: row.title, category: row.category, date: dateLabel(row.occurred_at), amount: Number(row.amount), type: row.kind, icon: row.kind === "income" ? "↗" : "•" });
const mapTask = (row) => ({ id: row.id, title: row.title, done: row.status === "done", status: row.status, due: row.due_at ? dateLabel(row.due_at) : "Tanpa tenggat" });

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
      user_id: session.user.id, title: newTask.trim(), status: "todo",
    }).select("*").single();
    if (error) { setDataError(error.message); return; }
    setTasks((current) => [mapTask(data), ...current]);
    setNewTask("");
    setDataError("");
  }

  async function toggleTask(task) {
    const status = task.done ? "todo" : "done";
    const { data, error } = await supabase.from("financial_tasks").update({ status }).eq("id", task.id).select("*").single();
    if (error) { setDataError(error.message); return; }
    setTasks((current) => current.map((item) => item.id === task.id ? mapTask(data) : item));
  }

  if (!authReady) return <div className="auth-loading"><LoaderCircle className="spin" size={25}/> Memeriksa sesi NandoGet...</div>;
  if (!session) return <AuthScreen />;

  const pageTitle = active === "Ringkasan" ? "Ringkasan keuangan" : active;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark">N</div><span>Nando<span className="brand-light">Get</span></span><button className="mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace"><div className="workspace-avatar">N</div><span><b>Personal space</b><small>Keuangan pribadi</small></span><ChevronDown size={15}/></div>
        <div className="nav-label">MENU UTAMA</div>
        <nav>{nav.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActive(label); setMobileNav(false); }} className={active === label ? "nav-item active" : "nav-item"}><Icon size={18}/><span>{label}</span>{label === "To-do list" && <i className="nav-count">{tasks.filter(t => !t.done).length}</i>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={17}/></div><b>Keuangan lebih terarah</b><p>Bangun kebiasaan finansial yang lebih sehat, satu langkah setiap hari.</p><button onClick={() => setActive("Analisis")}>Lihat insight <ArrowUpRight size={14}/></button></div><button className="nav-item"><Settings size={18}/>Pengaturan</button><div className="profile"><div className="profile-avatar">{(session.user.email || "N").slice(0,1).toUpperCase()}</div><span><b>{session.user.email}</b><small>Personal account</small></span><button className="logout-btn" title="Keluar" onClick={() => supabase.auth.signOut()}><LogOut size={16}/></button></div></div>
      </aside>
      {mobileNav && <button className="scrim" aria-label="Tutup menu" onClick={() => setMobileNav(false)}/>}
      <main className="main-area">
        <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="search-box"><Search size={16}/><span>Cari apa saja...</span><kbd>⌘ K</kbd></button><button className="icon-btn notification"><Bell size={18}/><i/></button><div className="top-avatar">{(session.user.email || "N").slice(0,1).toUpperCase()}</div></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow">{new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date()).toUpperCase()}</div><h1>{pageTitle}</h1><p>Kelola uang dengan lebih sadar. Sedikit demi sedikit, jadi lebih baik.</p></div><button className="primary-btn" onClick={() => setShowForm(true)}><Plus size={17}/> Tambah transaksi</button></div>
          {dataError && <div className="data-alert" role="alert">{dataError}</div>}
          {dataLoading ? <div className="loading-inline"><LoaderCircle className="spin" size={20}/> Memuat data keuangan...</div> :
            active === "Ringkasan" ? <Dashboard totals={totals} balance={balance} transactions={transactions} tasks={tasks} onToggleTask={toggleTask} onAdd={() => setShowForm(true)} /> :
            active === "Transaksi" ? <Transactions transactions={transactions} onAdd={() => setShowForm(true)} /> :
            active === "To-do list" ? <Todo tasks={tasks} onToggle={toggleTask} newTask={newTask} setNewTask={setNewTask} onAdd={addTask} /> :
            active === "Kanban" ? <Kanban tasks={tasks} /> :
            active === "Kalender" ? <Calendar transactions={transactions} tasks={tasks} /> : active === "Investasi" ? <Investment userId={session.user.id} /> : <Analytics totals={totals} balance={balance} />}
        </div>
      </main>
      {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><form className="modal" onSubmit={addTransaction} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">CATAT KEUANGAN</span><h2>Transaksi baru</h2></div><button type="button" className="icon-btn" onClick={() => setShowForm(false)}><X size={19}/></button></div><div className="type-switch"><button type="button" className={form.type === "expense" ? "selected expense" : ""} onClick={() => setForm({...form,type:"expense"})}>Pengeluaran</button><button type="button" className={form.type === "income" ? "selected income" : ""} onClick={() => setForm({...form,type:"income"})}>Pemasukan</button></div><label>Nama transaksi<input autoFocus required placeholder="Contoh: Makan siang" value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></label><label>Nominal (Rp)<input type="number" min="1" required placeholder="0" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})}/></label><label>Kategori<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}><option>Kebutuhan</option><option>Tagihan</option><option>Transportasi</option><option>Hiburan</option><option>Kesehatan</option><option>Pendidikan</option><option>Investasi</option><option>Pemasukan</option></select></label><button className="primary-btn full-btn" type="submit"><Plus size={17}/> Simpan transaksi</button></form></div>}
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

function Dashboard({ totals, balance, transactions, tasks, onToggleTask, onAdd }) {
  return <><section className="stats-grid"><Stat title="Total saldo" value={money(balance)} note="Saldo bersih tercatat" icon={Wallet} tone="dark" trend="Saat ini"/><Stat title="Total pemasukan" value={money(totals.income)} note="Dari semua sumber" icon={ArrowDownRight} tone="green" trend="Masuk"/><Stat title="Total pengeluaran" value={money(totals.expense)} note="Pengeluaran tercatat" icon={ArrowUpRight} tone="orange" trend="Keluar"/><Stat title="Transaksi tercatat" value={String(transactions.length)} note="Semua catatan akun" icon={Target} tone="purple" trend="Tersimpan"/></section>
  <section className="dashboard-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Arus kas</h3><p>Ringkasan transaksi yang tersimpan</p></div><span className="select-pill">Semua data</span></div><div className="cash-summary"><div><i className="dot income-dot"/> Pemasukan <b>{money(totals.income)}</b></div><div><i className="dot expense-dot"/> Pengeluaran <b>{money(totals.expense)}</b></div></div><div className="cash-bar"><i style={{width:totals.income+totals.expense ? (totals.income/(totals.income+totals.expense)*100)+"%" : "0%"}}/></div><p className="chart-caption">Perbandingan total pemasukan dan pengeluaran dari catatan akun.</p></div>
  <div className="panel goal-panel"><div className="panel-heading"><div><h3>Ringkasan saldo</h3><p>Posisi keuangan tercatat</p></div><Wallet size={18}/></div><div className="balance-highlight">{money(balance)}</div><p className="chart-caption">Saldo dihitung dari pemasukan dikurangi pengeluaran. Transfer belum masuk perhitungan.</p></div></section>
  <section className="bottom-grid"><div className="panel transactions-panel"><div className="panel-heading"><div><h3>Transaksi terbaru</h3><p>Aktivitas keuangan terakhirmu</p></div><button className="text-btn" onClick={onAdd}>+ Tambah</button></div><div className="transaction-list">{transactions.slice(0,6).map(t=><div className="transaction-row" key={t.id}><div className={t.type==="income"?"transaction-icon inc":"transaction-icon exp"}>{t.icon}</div><div className="transaction-info"><b>{t.title}</b><small>{t.category} · {t.date}</small></div><strong className={t.type==="income"?"positive":""}>{t.type==="income"?"+":"−"}{money(t.amount)}</strong></div>)}{!transactions.length && <p className="empty-state">Belum ada transaksi. Tambahkan catatan pertamamu.</p>}</div></div>
  <div className="panel todo-panel"><div className="panel-heading"><div><h3>Daftar tugas</h3><p>Jaga progres hari ini</p></div><span className="task-badge">{tasks.filter(t=>t.done).length}/{tasks.length}</span></div><div className="task-list">{tasks.slice(0,5).map(t=><button className="task-row" key={t.id} onClick={()=>onToggleTask(t)}><span className={t.done?"task-check checked":"task-check"}>{t.done&&<Check size={12}/>}</span><span className={t.done?"task-title completed":"task-title"}>{t.title}<small><Clock3 size={12}/>{t.due}</small></span></button>)}{!tasks.length && <p className="empty-state">Belum ada tugas.</p>}</div></div></section></>;
}
function Stat({title,value,note,icon:Icon,tone,trend}) { return <div className="stat-card"><div className="stat-top"><span>{title}</span><i className={`stat-icon ${tone}`}><Icon size={17}/></i></div><strong>{value}</strong><div className="stat-bottom"><small>{note}</small><em>{trend}</em></div></div>; }
function Transactions({transactions,onAdd}) { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Semua transaksi</h3><p>Catatan pemasukan dan pengeluaran tersimpan</p></div><button className="primary-btn" onClick={onAdd}><Plus size={16}/> Transaksi baru</button></div><div className="table-wrap"><table><thead><tr><th>TRANSAKSI</th><th>KATEGORI</th><th>TANGGAL</th><th>NOMINAL</th></tr></thead><tbody>{transactions.map(t=><tr key={t.id}><td><b>{t.title}</b></td><td>{t.category}</td><td>{t.date}</td><td className={t.type==="income"?"positive":"amount"}>{t.type==="income"?"+":"−"}{money(t.amount)}</td></tr>)}</tbody></table>{!transactions.length&&<p className="empty-state">Belum ada transaksi.</p>}</div></div>; }
function Todo({tasks,onToggle,newTask,setNewTask,onAdd}) { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Fokus hari ini</h3><p>Tugas disimpan di database akunmu.</p></div><span className="task-badge">{tasks.filter(t=>t.done).length} dari {tasks.length} selesai</span></div><form className="task-create" onSubmit={onAdd}><input aria-label="Tugas baru" placeholder="Tulis tugas keuangan baru..." value={newTask} onChange={e=>setNewTask(e.target.value)}/><button className="primary-btn" type="submit"><Plus size={15}/> Tambah tugas</button></form><div className="task-list large">{tasks.map(t=><button className="task-row" key={t.id} onClick={()=>onToggle(t)}><span className={t.done?"task-check checked":"task-check"}>{t.done&&<Check size={12}/>}</span><span className={t.done?"task-title completed":"task-title"}>{t.title}<small><Clock3 size={12}/>{t.due}</small></span></button>)}</div>{!tasks.length&&<p className="empty-state">Belum ada tugas. Tambahkan tugas pertamamu.</p>}</div>; }
function Kanban({tasks}) { const cols=[["Perlu dilakukan",tasks.filter(t=>!t.done)],["Selesai",tasks.filter(t=>t.done)]]; return <div className="kanban-grid">{cols.map(([name,cards],i)=><div className="kanban-column" key={name}><div className="kanban-title"><span><i className={`kanban-dot dot-${i}`}/>{name}</span><b>{cards.length}</b></div>{cards.map(c=><div className="kanban-card" key={c.id}><span className="eyebrow">KEUANGAN PRIBADI</span><b>{c.title}</b><small><CalendarDays size={13}/> {c.due}</small></div>)}{!cards.length&&<p className="empty-state">Belum ada kartu.</p>}</div>)}</div>; }
function Calendar({transactions,tasks}) { const entries=[...transactions.map(t=>({id:"t"+t.id,title:t.title,date:t.date})),...tasks.map(t=>({id:"k"+t.id,title:t.title,date:t.due}))]; return <div className="panel page-panel"><div className="panel-heading"><div><h3>Aktivitas keuangan</h3><p>Catatan dan tugas dari database akunmu</p></div></div><div className="calendar-events">{entries.map(e=><div className="calendar-event" key={e.id}><CalendarDays size={16}/><span><b>{e.title}</b><small>{e.date}</small></span></div>)}{!entries.length&&<p className="empty-state">Belum ada aktivitas.</p>}</div></div>; }
function Analytics({totals,balance}) { return <><div className="stats-grid"><Stat title="Saldo bersih" value={money(balance)} note="Pemasukan dikurangi pengeluaran" icon={Wallet} tone="dark" trend="Saat ini"/><Stat title="Pemasukan" value={money(totals.income)} note="Total tercatat" icon={ArrowDownRight} tone="green" trend="Masuk"/><Stat title="Pengeluaran" value={money(totals.expense)} note="Total tercatat" icon={ArrowUpRight} tone="orange" trend="Keluar"/><Stat title="Rasio tabungan" value={totals.income?Math.round(balance/totals.income*100)+"%":"0%"} note="Dari total pemasukan" icon={PiggyBank} tone="purple" trend="Analisis"/></div><div className="panel page-panel"><h3>Insight dasar</h3><p className="chart-caption">Rasio tabungan adalah saldo bersih dibagi total pemasukan. Gunakan sebagai indikator sederhana, bukan rekomendasi investasi.</p></div></>; }
export default App;
