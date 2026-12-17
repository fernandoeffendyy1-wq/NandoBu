import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, ArrowLeftRight, CalendarDays, KanbanSquare, ListTodo,
  ChartNoAxesCombined, Wallet, Settings, Search, Bell, Plus, ArrowUpRight,
  ArrowDownRight, MoreHorizontal, ChevronDown, TrendingUp, Target, Sparkles,
  CircleHelp, Menu, X, Check, Clock3, Circle, CalendarCheck, PiggyBank
} from "lucide-react";

const initialTransactions = [
  { id: 1, title: "Gaji bulanan", category: "Pemasukan", date: "17 Des 2026", amount: 8500000, type: "income", icon: "↗" },
  { id: 2, title: "Belanja kebutuhan", category: "Kebutuhan", date: "16 Des 2026", amount: 650000, type: "expense", icon: "🛒" },
  { id: 3, title: "Langganan internet", category: "Tagihan", date: "15 Des 2026", amount: 350000, type: "expense", icon: "⌁" },
  { id: 4, title: "Freelance design", category: "Pemasukan", date: "14 Des 2026", amount: 1250000, type: "income", icon: "✳" },
];

const nav = [
  { label: "Ringkasan", icon: LayoutDashboard },
  { label: "Transaksi", icon: ArrowLeftRight },
  { label: "Kalender", icon: CalendarDays },
  { label: "Kanban", icon: KanbanSquare },
  { label: "To-do list", icon: ListTodo },
  { label: "Analisis", icon: ChartNoAxesCombined },
];

const money = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => {
    try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : fallback; }
    catch { return fallback; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (error) { console.warn("NandoGet: data could not be saved in this browser.", error); }
  }, [key, value]);
  return [value, setValue];
}

function App() {
  const [active, setActive] = useState("Ringkasan");
  const [transactions, setTransactions] = useStoredState("nandoget:transactions:v1", initialTransactions);
  const [showForm, setShowForm] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [form, setForm] = useState({ title: "", amount: "", type: "expense", category: "Kebutuhan" });
  const [tasks, setTasks] = useStoredState("nandoget:tasks:v1", [
    { id: 1, title: "Catat pengeluaran hari ini", done: true, due: "Hari ini" },
    { id: 2, title: "Evaluasi anggaran mingguan", done: false, due: "Besok" },
    { id: 3, title: "Sisihkan dana tabungan", done: false, due: "20 Des" },
  ]);

  const totals = useMemo(() => transactions.reduce((a, t) => {
    a[t.type] += t.amount;
    return a;
  }, { income: 0, expense: 0 }), [transactions]);
  const balance = totals.income - totals.expense;

  function addTransaction(e) {
    e.preventDefault();
    if (!form.title.trim() || Number(form.amount) <= 0) return;
    setTransactions([{ id: Date.now(), title: form.title, category: form.category, date: "Hari ini", amount: Number(form.amount), type: form.type, icon: form.type === "income" ? "↗" : "•" }, ...transactions]);
    setForm({ title: "", amount: "", type: "expense", category: "Kebutuhan" });
    setShowForm(false);
  }

  function toggleTask(id) {
    setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }

  function addTask(e) {
    e.preventDefault();
    if (!newTask.trim()) return;
    setTasks([{ id: Date.now(), title: newTask.trim(), done: false, due: "Hari ini" }, ...tasks]);
    setNewTask("");
  }

  const pageTitle = active === "Ringkasan" ? "Ringkasan keuangan" : active;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark">N</div><span>Nando<span className="brand-light">Get</span></span><button className="mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace"><div className="workspace-avatar">N</div><span><b>Personal space</b><small>Keuangan pribadi</small></span><ChevronDown size={15}/></button>
        <div className="nav-label">MENU UTAMA</div>
        <nav>{nav.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActive(label); setMobileNav(false); }} className={active === label ? "nav-item active" : "nav-item"}><Icon size={18}/><span>{label}</span>{label === "To-do list" && <i className="nav-count">{tasks.filter(t => !t.done).length}</i>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={17}/></div><b>Keuangan lebih terarah</b><p>Bangun kebiasaan finansial yang lebih sehat, satu langkah setiap hari.</p><button onClick={() => setActive("Analisis")}>Lihat insight <ArrowUpRight size={14}/></button></div><button className="nav-item"><Settings size={18}/>Pengaturan</button><div className="profile"><div className="profile-avatar">N</div><span><b>Nando</b><small>Personal account</small></span><MoreHorizontal size={18}/></div></div>
      </aside>
      {mobileNav && <button className="scrim" aria-label="Tutup menu" onClick={() => setMobileNav(false)}/>}
      <main className="main-area">
        <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="search-box"><Search size={16}/><span>Cari apa saja...</span><kbd>⌘ K</kbd></button><button className="icon-btn notification"><Bell size={18}/><i/></button><div className="top-avatar">N</div></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow">KAMIS, 17 DESEMBER 2026</div><h1>{pageTitle}</h1><p>Kelola uang dengan lebih sadar. Sedikit demi sedikit, jadi lebih baik.</p></div><button className="primary-btn" onClick={() => setShowForm(true)}><Plus size={17}/> Tambah transaksi</button></div>
          {active === "Ringkasan" ? <Dashboard totals={totals} balance={balance} transactions={transactions} tasks={tasks} onToggleTask={toggleTask} onAdd={() => setShowForm(true)} /> :
            active === "Transaksi" ? <Transactions transactions={transactions} onAdd={() => setShowForm(true)} /> :
            active === "To-do list" ? <Todo tasks={tasks} onToggle={toggleTask} newTask={newTask} setNewTask={setNewTask} onAdd={addTask} /> :
            active === "Kanban" ? <Kanban /> :
            active === "Kalender" ? <Calendar /> : <Analytics totals={totals} balance={balance} />}
        </div>
      </main>
      {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><form className="modal" onSubmit={addTransaction} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">CATAT KEUANGAN</span><h2>Transaksi baru</h2></div><button type="button" className="icon-btn" onClick={() => setShowForm(false)}><X size={19}/></button></div><div className="type-switch"><button type="button" className={form.type === "expense" ? "selected expense" : ""} onClick={() => setForm({...form,type:"expense"})}>Pengeluaran</button><button type="button" className={form.type === "income" ? "selected income" : ""} onClick={() => setForm({...form,type:"income"})}>Pemasukan</button></div><label>Nama transaksi<input autoFocus placeholder="Contoh: Makan siang" value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></label><label>Nominal (Rp)<input type="number" min="1" placeholder="0" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})}/></label><label>Kategori<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}><option>Kebutuhan</option><option>Tagihan</option><option>Transportasi</option><option>Hiburan</option><option>Kesehatan</option><option>Pendidikan</option><option>Investasi</option><option>Pemasukan</option></select></label><button className="primary-btn full-btn" type="submit"><Plus size={17}/> Simpan transaksi</button></form></div>}
    </div>
  );
}

function Dashboard({ totals, balance, transactions, tasks, onToggleTask, onAdd }) {
  return <><section className="stats-grid">
    <Stat title="Total saldo" value={money(balance)} note="Saldo bersih tercatat" icon={Wallet} tone="dark" trend="+12,8%" />
    <Stat title="Total pemasukan" value={money(totals.income)} note="Dari semua sumber" icon={ArrowDownRight} tone="green" trend="Bulan ini" />
    <Stat title="Total pengeluaran" value={money(totals.expense)} note="Pengeluaran tercatat" icon={ArrowUpRight} tone="orange" trend="Bulan ini" />
    <Stat title="Target tabungan" value="68%" note="Dari target Rp 5 juta" icon={Target} tone="purple" trend="On track" />
  </section>
  <section className="dashboard-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Arus kas</h3><p>Ringkasan pemasukan dan pengeluaran</p></div><button className="select-pill">7 hari terakhir <ChevronDown size={14}/></button></div><div className="chart-legend"><span><i className="dot income-dot"/> Pemasukan</span><span><i className="dot expense-dot"/> Pengeluaran</span></div><div className="chart"><div className="y-labels"><span>10 jt</span><span>7,5 jt</span><span>5 jt</span><span>2,5 jt</span><span>0</span></div><div className="chart-area"><div className="grid-lines"><i/><i/><i/><i/><i/></div><div className="bars">{[["Sen",58,30],["Sel",72,38],["Rab",48,25],["Kam",86,42],["Jum",64,34],["Sab",78,28],["Min",92,46]].map(([d,a,b])=><div className="bar-group" key={d}><div className="bar-pair"><i style={{height:a+"%"}}/><i style={{height:b+"%"}}/></div><small>{d}</small></div>)}</div></div></div></div>
    <div className="panel goal-panel"><div className="panel-heading"><div><h3>Target keuangan</h3><p>Progress tujuanmu</p></div><button className="more-btn"><MoreHorizontal size={19}/></button></div><div className="goal-ring"><div><b>68%</b><small>tercapai</small></div></div><div className="goal-meta"><span>Tabungan liburan</span><b>Rp 3,4 jt <small>/ Rp 5 jt</small></b></div><div className="progress"><i style={{width:"68%"}}/></div><p className="goal-foot"><Sparkles size={14}/> Tinggal Rp 1,6 juta lagi untuk mencapai target.</p></div>
  </section>
  <section className="bottom-grid"><div className="panel transactions-panel"><div className="panel-heading"><div><h3>Transaksi terbaru</h3><p>Aktivitas keuangan terakhirmu</p></div><button className="text-btn" onClick={onAdd}>+ Tambah</button></div><div className="transaction-list">{transactions.slice(0,5).map(t=><div className="transaction-row" key={t.id}><div className={t.type === "income" ? "transaction-icon inc" : "transaction-icon exp"}>{t.icon}</div><div className="transaction-info"><b>{t.title}</b><small>{t.category} · {t.date}</small></div><strong className={t.type === "income" ? "positive" : ""}>{t.type === "income" ? "+" : "−"}{money(t.amount)}</strong></div>)}</div></div>
    <div className="panel todo-panel"><div className="panel-heading"><div><h3>Daftar tugas</h3><p>Jaga progres hari ini</p></div><span className="task-badge">{tasks.filter(t=>t.done).length}/{tasks.length}</span></div><div className="task-list">{tasks.map(t=><button className="task-row" key={t.id} onClick={()=>onToggleTask(t.id)}><span className={t.done ? "task-check checked" : "task-check"}>{t.done && <Check size={12}/>}</span><span className={t.done ? "task-title completed" : "task-title"}>{t.title}<small><Clock3 size={12}/>{t.due}</small></span></button>)}</div><button className="add-task" onClick={()=>onToggleTask(tasks.find(t=>!t.done)?.id || tasks[0].id)}><Check size={14}/> Tandai tugas berikutnya</button></div>
  </section></>;
}

function Stat({title,value,note,icon:Icon,tone,trend}) { return <div className="stat-card"><div className="stat-top"><span>{title}</span><i className={`stat-icon ${tone}`}><Icon size={17}/></i></div><strong>{value}</strong><div className="stat-bottom"><small>{note}</small><em>{trend}</em></div></div>; }

function Transactions({ transactions, onAdd }) { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Semua transaksi</h3><p>Catatan pemasukan dan pengeluaran</p></div><button className="primary-btn" onClick={onAdd}><Plus size={16}/> Transaksi baru</button></div><div className="table-wrap"><table><thead><tr><th>TRANSAKSI</th><th>KATEGORI</th><th>TANGGAL</th><th>NOMINAL</th></tr></thead><tbody>{transactions.map(t=><tr key={t.id}><td><b>{t.title}</b></td><td>{t.category}</td><td>{t.date}</td><td className={t.type==="income"?"positive":"amount"}>{t.type==="income"?"+":"−"}{money(t.amount)}</td></tr>)}</tbody></table></div></div>; }

function Todo({tasks,onToggle,newTask,setNewTask,onAdd}) { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Fokus hari ini</h3><p>Selesaikan satu per satu, tidak perlu terburu-buru.</p></div><span className="task-badge">{tasks.filter(t=>t.done).length} dari {tasks.length} selesai</span></div><form className="task-create" onSubmit={onAdd}><input aria-label="Tugas baru" placeholder="Tulis tugas keuangan baru..." value={newTask} onChange={e=>setNewTask(e.target.value)}/><button className="primary-btn" type="submit"><Plus size={15}/> Tambah tugas</button></form><div className="task-list large">{tasks.map(t=><button className="task-row" key={t.id} onClick={()=>onToggle(t.id)}><span className={t.done?"task-check checked":"task-check"}>{t.done&&<Check size={12}/>}</span><span className={t.done?"task-title completed":"task-title"}>{t.title}<small><Clock3 size={12}/>{t.due}</small></span></button>)}</div></div>; }

function Kanban() { const cols=[["Perlu dilakukan",["Review pengeluaran minggu ini","Buat anggaran Januari"]],["Sedang berjalan",["Kumpulkan dana darurat"]],["Selesai",["Catat transaksi kemarin"]]]; return <div className="kanban-grid">{cols.map(([name,cards],i)=><div className="kanban-column" key={name}><div className="kanban-title"><span><i className={`kanban-dot dot-${i}`}/>{name}</span><b>{cards.length}</b></div>{cards.map(c=><div className="kanban-card" key={c}><span className="eyebrow">KEUANGAN PRIBADI</span><b>{c}</b><small><CalendarDays size={13}/> Desember 2026</small></div>)}<button className="add-task"><Plus size={14}/> Tambah kartu</button></div>)}</div>; }

function Calendar() { return <div className="panel page-panel"><div className="panel-heading"><div><h3>Desember 2026</h3><p>Jadwal dan pengingat keuanganmu</p></div><button className="select-pill">Bulan ini <ChevronDown size={14}/></button></div><div className="calendar-grid">{["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map(d=><b key={d}>{d}</b>)}{Array.from({length:35},(_,i)=>{const day=i-1;return <div key={i} className={day===16?"calendar-day today": "calendar-day"}>{day>0&&day<=31?<><span>{day}</span>{[5,12,17,25].includes(day)&&<i/>}</>:null}</div>})}</div><p className="calendar-note"><i/> Titik menandakan tanggal dengan pengingat atau aktivitas.</p></div>; }

function Analytics({totals,balance}) { return <div className="stats-grid"><Stat title="Saldo bersih" value={money(balance)} note="Pemasukan dikurangi pengeluaran" icon={Wallet} tone="dark" trend="Saat ini"/><Stat title="Pemasukan" value={money(totals.income)} note="Total tercatat" icon={ArrowDownRight} tone="green" trend="Masuk"/><Stat title="Pengeluaran" value={money(totals.expense)} note="Total tercatat" icon={ArrowUpRight} tone="orange" trend="Keluar"/><Stat title="Rasio tabungan" value={totals.income ? Math.round(balance/totals.income*100)+"%" : "0%"} note="Dari total pemasukan" icon={PiggyBank} tone="purple" trend="Analisis"/></div>; }

export default App;
