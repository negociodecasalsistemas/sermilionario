import { useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  Activity, ArrowUpRight, BookOpen, Brain, CalendarDays, Check, ChevronDown,
  CircleDollarSign, Clock3, FileText, Flag, Home as HomeIcon, Landmark,
  LayoutDashboard, Menu, MoreHorizontal, Pencil, Plus, Search, Settings2,
  Sparkles, Target, TrendingUp, Users, WalletCards, X, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  createTask,
  createModuleRecord,
  loginWithEmail,
  loginWithGoogle,
  logoutFirebase,
  observeAuth,
  observeModuleRecords,
  observeTasks,
  registerWithEmail,
  updateTask,
  type FirebaseModuleRecord,
} from "@/lib/firebase";

type Priority = "Importante" | "Circunstancial" | "Urgente";
type Module = "Hoje" | "Agenda" | "Finanças" | "Estudos" | "Leitura" | "Caderno" | "Desempenho";

type Task = { id: string; title: string; area: string; time: string; priority: Priority; done: boolean; date: string };

const initialTasks: Task[] = [];

const nav: { label: Module; icon: any }[] = [
  { label: "Hoje", icon: LayoutDashboard },
  { label: "Agenda", icon: CalendarDays },
  { label: "Finanças", icon: CircleDollarSign },
  { label: "Estudos", icon: Brain },
  { label: "Leitura", icon: BookOpen },
  { label: "Caderno", icon: FileText },
  { label: "Desempenho", icon: Activity },
];

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={cn("priority-badge", priority === "Importante" && "priority-important", priority === "Urgente" && "priority-urgent")}>{priority}</span>;
}

function Stat({ label, value, note, positive = false, icon: Icon }: { label: string; value: string; note: string; positive?: boolean; icon: any }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={17} /></div><strong>{value}</strong><small className={positive ? "positive" : ""}>{note}</small></div>;
}

export default function Home() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [active, setActive] = useState<Module>("Hoje");
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [records, setRecords] = useState<FirebaseModuleRecord[]>([]);
  const [firebaseError, setFirebaseError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [addContext, setAddContext] = useState<Module>("Hoje");
  const [newTask, setNewTask] = useState("");
  const [recordDescription, setRecordDescription] = useState("");
  const [recordAmount, setRecordAmount] = useState("");
  const [recordDate, setRecordDate] = useState("");
  const [search, setSearch] = useState("");
  const today = new Date();
  const dateLabel = today.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
  const doneCount = tasks.filter(t => t.done).length;
  const execution = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const focusTask = tasks.find(task => task.priority === "Importante" && !task.done);
  const filtered = tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  const grouped = useMemo(() => ({
    important: filtered.filter(t => t.priority === "Importante"),
    circumstantial: filtered.filter(t => t.priority === "Circunstancial"),
    urgent: filtered.filter(t => t.priority === "Urgente"),
  }), [filtered]);

  useEffect(() => observeAuth(setUser), []);

  useEffect(() => {
    if (!user) {
      setTasks([]);
      setRecords([]);
      return;
    }
    return observeTasks(user.uid, setTasks, () => setFirebaseError("Não foi possível carregar suas tarefas. Verifique as regras do Firestore."));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    return observeModuleRecords(user.uid, setRecords, () => setFirebaseError("Não foi possível carregar seus registros dos módulos."));
  }, [user]);

  const toggleTask = async (id: string) => {
    if (!user) return;
    const task = tasks.find(item => item.id === id);
    if (task) await updateTask(user.uid, id, { done: !task.done });
  };
  const addTask = async () => {
    if (!user || !newTask.trim()) return;
    await createTask(user.uid, { title: newTask.trim(), area: addContext, time: "A definir", priority: "Importante", done: false, date: "Hoje" });
    closeRecordModal();
  };
  const addModuleRecord = async () => {
    if (!user || !newTask.trim() || addContext === "Hoje" || addContext === "Desempenho") return;
    await createModuleRecord(user.uid, {
      module: addContext,
      title: newTask.trim(),
      description: recordDescription.trim() || undefined,
      amount: recordAmount ? Number(recordAmount.replace(",", ".")) : undefined,
      date: recordDate || undefined,
      status: "aberto",
    });
    closeRecordModal();
  };
  const closeRecordModal = () => {
    setNewTask("");
    setRecordDescription("");
    setRecordAmount("");
    setRecordDate("");
    setShowAdd(false);
  };

  if (user === undefined) return <div className="auth-loading">Carregando seu sistema…</div>;
  if (!user) return <LoginScreen error={firebaseError} onError={setFirebaseError} />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">m<span>·</span></div><div><div className="brand-name">milionários</div><div className="brand-sub">sistema de execução</div></div></div>
      <button className="profile-mini" onClick={() => logoutFirebase()}><div className="avatar">{user.email?.slice(0, 2).toUpperCase() ?? "EU"}</div><div><strong>{user.email}</strong><small>Sair da conta</small></div><ChevronDown size={15} /></button>
      <div className="nav-label">NAVEGAÇÃO</div>
      <nav>{nav.map(({ label, icon: Icon }) => <button key={label} className={cn("nav-item", active === label && "active")} onClick={() => setActive(label)}><Icon size={18} /><span>{label}</span>{label === "Hoje" && <span className="today-dot" />}</button>)}</nav>
      <div className="sidebar-bottom"><div className="quote"><Sparkles size={15} /><span>Consistência vence intensidade.</span></div><button className="nav-item"><Settings2 size={18} /><span>Configurações</span></button></div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div className="breadcrumb"><span>milionários</span><span>/</span><strong>{active.toLowerCase()}</strong></div><div className="top-actions"><div className="search-box"><Search size={16} /><input placeholder="Buscar no sistema" value={search} onChange={e => setSearch(e.target.value)} /></div><button className="icon-button"><BellIcon /></button><div className="top-avatar">NC</div></div></header>
      {active === "Hoje" ? <>
        <section className="hero"><div><div className="eyebrow"><span className="live-dot" /> {dateLabel}</div><h1>Derrube a primeira peça.</h1><p>Uma ação importante feita hoje move a vida inteira para frente.</p></div><div className="hero-actions"><Button variant="outline" className="date-button"><CalendarDays size={16} /> Hoje <ChevronDown size={14} /></Button><Button onClick={() => { setAddContext("Hoje"); setShowAdd(true); }} className="lime-button"><Plus size={17} /> Nova tarefa</Button></div></section>
        <section className="stats-grid"><Stat label="Execução hoje" value={`${execution}%`} note={`${doneCount} de ${tasks.length} tarefas concluídas`} positive={tasks.length > 0} icon={Target} /><Stat label="Sequência" value="—" note="comece sua sequência hoje" icon={Zap} /><Stat label="Patrimônio" value="—" note="adicione seus dados em Finanças" icon={TrendingUp} /><Stat label="Foco acumulado" value="—" note="registre seu primeiro bloco" icon={Clock3} /></section>
        <section className="content-grid"><div className="primary-column"><div className="section-heading"><div><span className="section-kicker">A PRIMEIRA PEÇA</span><h2>O que realmente faz hoje valer a pena?</h2></div><button className="more"><MoreHorizontal size={20} /></button></div>{focusTask ? <div className="focus-card"><div className="focus-line" /><div className="focus-content"><div className="focus-meta"><PriorityBadge priority="Importante" /><span>{focusTask.area} · {focusTask.time}</span></div><h3>{focusTask.title}</h3><p>Esta é a primeira ação importante do seu dia. Ao concluí-la, você avança de verdade.</p><div className="focus-footer"><button className="check-button" onClick={() => toggleTask(focusTask.id)} /> <span>Marcar como concluído</span><button className="focus-edit"><Pencil size={15} /> Editar</button></div></div></div> : <div className="focus-card empty-focus"><div className="focus-line" /><div className="focus-content"><div className="focus-meta"><PriorityBadge priority="Importante" /><span>nenhuma ação definida</span></div><h3>Defina a primeira peça do seu dia.</h3><p>Crie uma tarefa importante para indicar qual ação vai mover sua vida para frente hoje.</p><div className="focus-footer"><Button className="lime-button" onClick={() => setShowAdd(true)}><Plus size={15} /> Criar primeira ação</Button></div></div></div>}
        <div className="section-heading task-heading"><div><span className="section-kicker">LISTA DO DIA</span><h2>Todo o resto</h2></div><span className="task-count">{doneCount}/{tasks.length} concluídas</span></div><div className="task-list">{grouped.important.map(t => <TaskRow key={t.id} task={t} onToggle={toggleTask} />)}{grouped.urgent.map(t => <TaskRow key={t.id} task={t} onToggle={toggleTask} />)}{grouped.circumstantial.map(t => <TaskRow key={t.id} task={t} onToggle={toggleTask} />)}</div></div>
        <aside className="right-column"><div className="panel progress-panel"><div className="panel-heading"><div><span className="section-kicker">RITMO DA SEMANA</span><h3>Seu histórico começa aqui</h3></div><ArrowUpRight size={17} /></div><div className="big-progress"><strong>{execution}<span>%</span></strong><small>{tasks.length ? "execução registrada hoje" : "sem dados registrados"}</small></div><div className="week-bars">{[0, 0, 0, 0, execution, 0, 0].map((h, i) => <div className="day-bar" key={i}><div className={cn("bar-track", i === 4 && "today-bar")}><div style={{ height: `${Math.max(h, 4)}%` }} /></div><small>{["S", "T", "Q", "Q", "S", "S", "D"][i]}</small></div>)}</div></div><div className="panel next-panel"><div className="panel-heading"><div><span className="section-kicker">PRÓXIMOS MARCOS</span><h3>Seus compromissos aparecerão aqui</h3></div><Flag size={17} /></div><div className="empty-panel"><CalendarDays size={19} /><p>Adicione tarefas com prazo ou registros financeiros para acompanhar seus próximos marcos.</p><Button variant="outline" size="sm" onClick={() => setActive("Agenda")}>Abrir agenda</Button></div></div><div className="insight-card"><div className="insight-icon"><Sparkles size={17} /></div><div><strong>Seu sistema está limpo</strong><p>Agora adicione apenas informações reais da sua vida e dos seus objetivos.</p></div></div></aside></section>
      </> : <ModuleView active={active} records={records} onBack={() => setActive("Hoje")} onAdd={() => { setAddContext(active); setShowAdd(true); }} />}
    </main>
    {showAdd && <div className="modal-backdrop" onClick={closeRecordModal}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-title"><div><span className="section-kicker">{addContext === "Hoje" ? "NOVA TAREFA" : `NOVO REGISTRO · ${addContext.toUpperCase()}`}</span><h2>{addContext === "Hoje" ? "Qual é a próxima peça?" : `O que você quer registrar em ${addContext.toLowerCase()}?`}</h2></div><button onClick={closeRecordModal}><X size={19} /></button></div><p className="modal-context">{addContext === "Hoje" ? "Tarefas diárias ficam na sua lista de execução." : "Este registro será salvo separado das suas tarefas diárias."}</p><input autoFocus value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === "Enter" && (addContext === "Hoje" ? addTask() : addModuleRecord())} placeholder={addContext === "Hoje" ? "Ex.: entregar projeto do cliente" : addContext === "Finanças" ? "Ex.: conta de água" : addContext === "Leitura" ? "Ex.: livro que comecei" : addContext === "Caderno" ? "Ex.: aprendizado de hoje" : `Ex.: registro de ${addContext.toLowerCase()}`} />{addContext !== "Hoje" && <textarea className="record-textarea" value={recordDescription} onChange={e => setRecordDescription(e.target.value)} placeholder={addContext === "Caderno" ? "Escreva sua anotação..." : "Descrição ou observação (opcional)"} />}{addContext === "Finanças" && <div className="record-row"><input type="number" min="0" step="0.01" value={recordAmount} onChange={e => setRecordAmount(e.target.value)} placeholder="Valor (opcional)" /><input type="date" value={recordDate} onChange={e => setRecordDate(e.target.value)} /></div>}{addContext !== "Hoje" && addContext !== "Caderno" && addContext !== "Finanças" && <input type="date" value={recordDate} onChange={e => setRecordDate(e.target.value)} />}{<div className="modal-actions"><Button variant="outline" onClick={closeRecordModal}>Cancelar</Button><Button className="lime-button" onClick={addContext === "Hoje" ? addTask : addModuleRecord}>{addContext === "Hoje" ? "Salvar tarefa" : `Salvar em ${addContext}`}</Button></div>}</div></div>}
  </div>;
}

function LoginScreen({ error, onError }: { error: string; onError: (message: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email || !password) return onError("Informe seu e-mail e sua senha.");
    setBusy(true);
    onError("");
    try {
      if (register) await registerWithEmail(email, password);
      else await loginWithEmail(email, password);
    } catch (firebaseError: any) {
      const messages: Record<string, string> = {
        "auth/invalid-credential": "E-mail ou senha incorretos.",
        "auth/email-already-in-use": "Este e-mail já está cadastrado.",
        "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
        "auth/invalid-email": "Informe um e-mail válido.",
      };
      onError(messages[firebaseError?.code] ?? "Não foi possível entrar. Tente novamente.");
    } finally { setBusy(false); }
  };

  return <div className="auth-shell"><div className="auth-card"><div className="brand auth-brand"><div className="brand-mark">m<span>·</span></div><div><div className="brand-name">milionários</div><div className="brand-sub">sistema de execução</div></div></div><span className="section-kicker">SEU ESPAÇO PESSOAL</span><h1>{register ? "Crie seu plano." : "Volte para o seu plano."}</h1><p>Seus objetivos, tarefas e finanças ficam separados e protegidos na sua própria conta.</p><div className="auth-fields"><input type="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} /><input type="password" placeholder="senha" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} /></div>{error && <div className="auth-error">{error}</div>}<Button className="lime-button auth-submit" disabled={busy} onClick={submit}>{busy ? "Aguarde…" : register ? "Criar minha conta" : "Entrar"}</Button><div className="auth-divider"><span>ou</span></div><Button variant="outline" className="google-button" onClick={() => loginWithGoogle().catch(() => onError("Não foi possível entrar com Google."))}>Continuar com Google</Button><button className="auth-switch" onClick={() => { setRegister(!register); onError(""); }}>{register ? "Já tenho uma conta" : "Ainda não tenho uma conta"}</button></div><div className="auth-note"><LockIcon /> Seus dados pertencem somente a você.</div></div>;
}

function LockIcon() { return <span className="lock-icon">●</span>; }

function TaskRow({ task, onToggle }: { task: Task; onToggle: (id: string) => void }) { return <div className={cn("task-row", task.done && "done")}><button className="task-check" onClick={() => onToggle(task.id)}>{task.done && <Check size={14} />}</button><div className="task-main"><strong>{task.title}</strong><div><span>{task.area}</span><span>·</span><span>{task.time}</span></div></div><PriorityBadge priority={task.priority} /><button className="row-more"><MoreHorizontal size={17} /></button></div>; }
function Milestone({ title, meta, amount, icon: Icon }: { title: string; meta: string; amount?: string; icon: any }) { return <div className="milestone"><div className="milestone-icon"><Icon size={16} /></div><div className="milestone-copy"><strong>{title}</strong><small>{meta}</small></div>{amount && <b>{amount}</b>}</div>; }
function BellIcon() { return <span className="bell-icon"><Activity size={17} /></span>; }

function ModuleView({ active, records, onBack, onAdd }: { active: Module; records: FirebaseModuleRecord[]; onBack: () => void; onAdd: () => void }) { const content: Record<string, { kicker: string; title: string; body: string; icon: any; stats: [string, string][] }> = { Agenda: { kicker: "VISÃO DE TEMPO", title: "Sua semana, sem surpresas.", body: "Organize compromissos e blocos de foco por contexto. O importante vem primeiro.", icon: CalendarDays, stats: [["Hoje", "0 ações"], ["Amanhã", "0 ações"], ["Esta semana", "0 ações"]] }, Finanças: { kicker: "CENTRO FINANCEIRO", title: "Dinheiro precisa de direção.", body: "Acompanhe entradas, saídas, dívidas e o patrimônio que está sendo construído.", icon: WalletCards, stats: [["Saldo do mês", "Não informado"], ["Dívidas abertas", "Não informado"], ["Patrimônio", "Não informado"]] }, Estudos: { kicker: "CAPITAL DE HABILIDADES", title: "Aprender para multiplicar.", body: "Trilhas curtas para marketing, comunicação, liderança e posicionamento.", icon: Brain, stats: [["Horas no mês", "0h"], ["Trilhas ativas", "0"], ["Consistência", "—"]] }, Leitura: { kicker: "BIBLIOTECA", title: "Conhecimento que vira ação.", body: "Seus livros, páginas salvas e aprendizados em um único lugar.", icon: BookOpen, stats: [["Em andamento", "0 livros"], ["Páginas lidas", "0"], ["Notas salvas", "0"]] }, Caderno: { kicker: "ESPAÇO DE PENSAMENTO", title: "Escreva para enxergar.", body: "Um caderno digital para registrar aprendizados, decisões e ideias importantes.", icon: FileText, stats: [["Páginas", "0"], ["Notas este mês", "0"], ["Última escrita", "—"]] }, Desempenho: { kicker: "PAINEL DE EVOLUÇÃO", title: "O que é medido, melhora.", body: "Veja a trajetória completa: execução, foco, dinheiro e construção de habilidades.", icon: Activity, stats: [["Score geral", "—"], ["Dias consistentes", "0"], ["Evolução mensal", "—"]] } }; const item = content[active]; const Icon = item.icon; const moduleRecords = records.filter(record => record.module === active); const visibleStats = item.stats.map(([label, value], index) => index === 0 ? [label, String(moduleRecords.length)] as [string, string] : [label, value] as [string, string]); return <div className="module-view"><button className="back-link" onClick={onBack}>← voltar para hoje</button><div className="module-hero"><div className="module-icon"><Icon size={28} /></div><span className="section-kicker">{item.kicker}</span><h1>{item.title}</h1><p>{item.body}</p></div><div className="module-stats">{visibleStats.map(([label, value]) => <div className="module-stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="coming-panel"><div><span className="section-kicker">{active === "Desempenho" ? "PAINEL AUTOMÁTICO" : "REGISTRO REAL"}</span><h2>{active === "Desempenho" ? "Este painel será calculado por seus registros." : "Adicione seu primeiro registro."}</h2><p>{active === "Desempenho" ? "O desempenho não deve receber números inventados: ele será formado pela execução das suas tarefas e pelos dados dos outros módulos." : "Este registro será salvo na coleção própria do módulo, separado das suas tarefas diárias."}</p></div>{active !== "Desempenho" && <Button className="lime-button" onClick={onAdd}><Plus size={16} /> Adicionar registro de {active}</Button>}</div></div>; }
