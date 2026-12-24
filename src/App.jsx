import React, { createContext, useContext, useState, useEffect, useLayoutEffect, useRef } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import {
  LayoutDashboard, Users, FolderKanban, ListChecks, TrendingUp,
  Wallet, MessageSquare, Settings, LogOut, Search, Plus,
  ArrowUpRight, MoreHorizontal, Bell, CheckCircle2, Target, Clock,
  Star, TrendingDown, Send, Mail, Phone, Building2, Lock, Calendar,
  Loader2, AlertCircle, UserPlus, X, Pencil, Camera, Eye, EyeOff,
  FolderPlus, Github, Inbox
} from "lucide-react";
import logo from "./assets/logo.png";
import { onAuthChange, signIn, signOut, updatePassword } from "./lib/auth";
import { getCurrentProfile } from "./lib/auth";
import { listEmployees, listDepartments, inviteEmployee, suspendEmployee, updateOwnProfile, uploadAvatar } from "./lib/employees";
import { listProjects, saveProject, deleteProject, loadGithubInfo, parseRepo } from "./lib/projects";
import { THREAD_PAGE, listConversations, loadThread, sendMessage, markMessagesRead } from "./lib/messages";
import { ORDERS_LIMIT, listOrders, updateOrder, deleteOrder } from "./lib/orders";
import { subscribeToTable } from "./lib/realtime";

/* ---------- Design tokens (Zarss-inspired, adapted for Aethion) ---------- */
const C = {
  canvas:   "#E9E6DF",
  sidebar:  "#1C1C1E",
  sbText:   "#8A8A90",
  sbActive: "#FFFFFF",
  card:     "#FFFFFF",
  soft:     "#FBFAF7",
  sage:     "#C7D5AD",
  sageInk:  "#54692F",
  butter:   "#F2DD97",
  butterInk:"#7E621A",
  peri:     "#ABA6EA",
  blue:     "#AEC1CC",
  blueInk:  "#3F5866",
  ink:      "#242429",
  sub:      "#9A9AA1",
  line:     "#EFEDE7",
  pos:      "#6E9A3E",
  neg:      "#9A463A",
  track:    "#EDEAE3",
  barFill:  "#242429",
};

const FONT = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

/* ---------- Realistic Aethion data ---------- */
// `view` is the page number used by setActive() and App; the order here is the
// order in the menu.
const NAV = [
  { view: 0, icon: LayoutDashboard, label: "Boshqaruv paneli", subtitle: "Jamoa faoliyati" },
  { view: 1, icon: Users,           label: "Jamoa",            subtitle: "Xodimlar va rollar" },
  { view: 8, icon: Inbox,           label: "Buyurtmalar", badge: "orders", adminOnly: true, subtitle: "Saytdan kelgan arizalar" },
  { view: 2, icon: FolderKanban,    label: "Loyihalar",        subtitle: "Faol va yakunlangan loyihalar" },
  { view: 3, icon: ListChecks,      label: "Vazifalar",        subtitle: "Barcha vazifalar holati" },
  { view: 4, icon: TrendingUp,      label: "Samaradorlik",     subtitle: "Jamoa samaradorlik ko'rsatkichlari" },
  { view: 5, icon: Wallet,          label: "Moliya",           subtitle: "Balans va tranzaksiyalar" },
  { view: 6, icon: MessageSquare,   label: "Xabarlar", badge: "messages", subtitle: "Suhbatlar" },
  { view: 7, icon: Settings,        label: "Sozlamalar",       subtitle: "Profil va tizim sozlamalari" },
];

const WEEK = [
  { d: "Du", v: 9 },
  { d: "Se", v: 13 },
  { d: "Ch", v: 19, peak: true },
  { d: "Pa", v: 11 },
  { d: "Ju", v: 15 },
  { d: "Sh", v: 6 },
  { d: "Ya", v: 4 },
];
const WEEK_MAX = 20;

const TASKS = [
  { name: "Dilnoza Yusupova", project: "AliCargo",  task: "Tracking ekrani UI",        amount: "12 soat", status: "Jarayonda", date: "16 Iyul 2026" },
  { name: "Jasur Karimov",    project: "LingRow",   task: "AI grading API",            amount: "8 soat",  status: "Bajarildi", date: "15 Iyul 2026" },
  { name: "Bekzod Rahimov",   project: "AliCargo",  task: "Deploy pipeline",           amount: "5 soat",  status: "To'siqda",  date: "15 Iyul 2026" },
  { name: "Nigora Tosheva",   project: "AliBrand",  task: "CRM dashboard dizayni",     amount: "10 soat", status: "Bajarildi", date: "14 Iyul 2026" },
  { name: "Sarvar Aliyev",    project: "LingRow",   task: "Auth xavfsizlik auditi",    amount: "6 soat",  status: "Tekshiruvda",date:"14 Iyul 2026" },
];

const ALL_TASKS = [
  ...TASKS,
  { name: "Malika Nazarova",   project: "AliBrand",    task: "Sprint rejalashtirish",        amount: "4 soat", status: "Jarayonda",  date: "16 Iyul 2026" },
  { name: "Kamola Saidova",    project: "ZoomSelling", task: "Reels ssenariysi",             amount: "3 soat", status: "Bajarildi",  date: "13 Iyul 2026" },
  { name: "Otabek Yo'ldoshev", project: "LingRow",     task: "Regression test to'plami",     amount: "7 soat", status: "Tekshiruvda",date: "12 Iyul 2026" },
  { name: "Jasur Karimov",     project: "LingRow",     task: "Rate limiting middleware",     amount: "5 soat", status: "To'siqda",   date: "16 Iyul 2026" },
  { name: "Dilnoza Yusupova",  project: "AliCargo",    task: "Onboarding ekranlari",         amount: "9 soat", status: "Jarayonda",  date: "17 Iyul 2026" },
  { name: "Nigora Tosheva",    project: "AliBrand",    task: "Mobil responsive tuzatish",    amount: "4 soat", status: "Bajarildi",  date: "11 Iyul 2026" },
  { name: "Sarvar Aliyev",     project: "LingRow",     task: "Penetratsion test hisoboti",   amount: "6 soat", status: "Tekshiruvda",date: "10 Iyul 2026" },
];

const STATUS_STYLE = {
  "Bajarildi":       { dot: "#6E9A3E", text: "#54692F" },
  "Jarayonda":       { dot: "#C9A227", text: "#8E6E12" },
  "To'siqda":        { dot: "#C56A5C", text: "#9A463A" },
  "Tekshiruvda":     { dot: "#7B76C9", text: "#565199" },
  "Rejalashtirilgan":{ dot: "#7B93C9", text: "#3F5A99" },
  "Yakunlangan":     { dot: "#6E9A3E", text: "#54692F" },
};

const DIST = [
  { name: "LingRow",     value: 38, color: "#ABA6EA" },
  { name: "AliCargo",    value: 31, color: "#F2DD97" },
  { name: "ZoomSelling", value: 18, color: "#C7D5AD" },
  { name: "AliBrand",    value: 13, color: "#AEC1CC" },
];

const FEED = [
  { name: "Jasur Karimov",   act: "LingRow API'ni yakunladi",       time: "5 daqiqa oldin",  tag: "+8 soat" },
  { name: "Dilnoza Yusupova",act: "AliCargo commit yubordi",        time: "12 daqiqa oldin", tag: "+3 soat" },
  { name: "Bekzod Rahimov",  act: "Deploy xatosini belgiladi",      time: "20 daqiqa oldin", tag: "To'siq" },
  { name: "Nigora Tosheva",  act: "CRM dizaynini topshirdi",        time: "40 daqiqa oldin", tag: "+10 soat" },
  { name: "Kamola Saidova",  act: "Reels kontent tayyorladi",       time: "1 soat oldin",    tag: "+4 soat" },
  { name: "Otabek Yo'ldoshev",act:"QA test hisobotini yozdi",       time: "2 soat oldin",    tag: "+5 soat" },
];

const TEAM = [
  { name: "Dilnoza Yusupova",  role: "UI/UX dizayner",       dept: "AliCargo",    status: "Onlayn", workload: 82, tasks: 6 },
  { name: "Jasur Karimov",     role: "Backend dasturchi",    dept: "LingRow",     status: "Onlayn", workload: 91, tasks: 8 },
  { name: "Bekzod Rahimov",    role: "DevOps muhandis",      dept: "AliCargo",    status: "Band",   workload: 64, tasks: 4 },
  { name: "Nigora Tosheva",    role: "Frontend dasturchi",   dept: "AliBrand",    status: "Onlayn", workload: 77, tasks: 5 },
  { name: "Sarvar Aliyev",     role: "Xavfsizlik muhandisi", dept: "LingRow",     status: "Oflayn", workload: 45, tasks: 3 },
  { name: "Kamola Saidova",    role: "SMM mutaxassisi",      dept: "ZoomSelling", status: "Onlayn", workload: 58, tasks: 7 },
  { name: "Otabek Yo'ldoshev", role: "QA muhandisi",         dept: "LingRow",     status: "Band",   workload: 70, tasks: 5 },
  { name: "Malika Nazarova",   role: "Loyiha menejeri",      dept: "AliBrand",    status: "Onlayn", workload: 88, tasks: 9 },
];

const DEPT_DIST = [
  { name: "LingRow",     value: 37, color: "#ABA6EA" },
  { name: "AliCargo",    value: 25, color: "#F2DD97" },
  { name: "AliBrand",    value: 25, color: "#C7D5AD" },
  { name: "ZoomSelling", value: 13, color: "#AEC1CC" },
];

// Keys are the project_status enum in 0003_projects.sql.
const PROJECT_STATUS_LABEL = { in_progress: "Jarayonda", review: "Tekshiruvda", planned: "Rejalashtirilgan", done: "Yakunlangan" };
const isActiveProject = (p) => p.status === "in_progress" || p.status === "review";

const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];

// "2026-08-05" -> "5 Avgust 2026". Split by hand: new Date("2026-08-05") is UTC
// midnight and shows the previous day west of it.
function formatDeadline(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function todayText() {
  const d = new Date();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function isOverdue(p) {
  if (!p.deadline || p.status === "done") return false;
  const [y, m, d] = p.deadline.split("-").map(Number);
  return new Date(y, m - 1, d + 1) <= new Date();
}

// Calendar days, not 24-hour periods: 23:00 yesterday is 1.
function daysAgo(isoString) {
  const dayStart = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((dayStart(new Date()) - dayStart(new Date(isoString))) / 86_400_000);
}

function lastPushText(isoString) {
  const days = daysAgo(isoString);
  if (days <= 0) return "bugun yangilangan";
  if (days === 1) return "kecha yangilangan";
  if (days < 30) return `${days} kun oldin yangilangan`;
  if (days < 365) return `${Math.floor(days / 30)} oy oldin yangilangan`;
  return `${Math.floor(days / 365)} yil oldin yangilangan`;
}

// One shared list for the Loyihalar page, search, dashboard and CSV report.
const ProjectsContext = createContext(null);

function ProjectsProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = () => {
    setLoading(true);
    setError("");
    return listProjects()
      .then(setProjects)
      .catch((err) => setError(`Loyihalarni yuklab bo'lmadi: ${err.message}`))
      .finally(() => setLoading(false));
  };

  useEffect(() => { reload(); }, []);

  return <ProjectsContext.Provider value={{ projects, loading, error, reload }}>{children}</ProjectsContext.Provider>;
}

// `version` goes up whenever rows of `table` may have changed; reload on it.
function useLiveTable(table, enabled = true) {
  const [version, setVersion] = useState(0);
  const [live, setLive] = useState(true);
  const refresh = () => setVersion((v) => v + 1);

  useEffect(() => {
    if (!enabled) return;
    const unsubscribe = subscribeToTable(table, refresh, setLive);
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [table, enabled]);

  // While the live connection is down, ask instead.
  useEffect(() => {
    if (!enabled || live) return;
    const t = setInterval(refresh, 15_000);
    return () => clearInterval(t);
  }, [enabled, live]);

  return { version, live, refresh };
}

// Lives above the pages so the unread count in the menu stays live everywhere.
// The conversation list and the open thread reload on `version`.
const MessagesContext = createContext(null);

function MessagesProvider({ userId, children }) {
  const { version, live, refresh } = useLiveTable("messages");
  const [conversations, setConversations] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listConversations()
      .then((rows) => { if (!cancelled) { setConversations(rows); setError(""); } })
      .catch(() => { if (!cancelled) setError("Suhbatlarni yuklab bo'lmadi"); });
    return () => { cancelled = true; };
  }, [version]);

  const unreadTotal = conversations.reduce((sum, c) => sum + c.unread, 0);
  return <MessagesContext.Provider value={{ userId, conversations, unreadTotal, version, refresh, live, error }}>{children}</MessagesContext.Provider>;
}

// Above the pages for the same reason: the count of new orders in the menu.
// `enabled` is false for employees, who may not read orders at all.
const OrdersContext = createContext(null);

function OrdersProvider({ enabled, children }) {
  const { version, live } = useLiveTable("orders", enabled);
  const [orders, setOrders] = useState(null); // null = loading
  const [error, setError] = useState("");
  const lastRequest = useRef(0);

  // Resolves once the new list is shown. An older, slower answer is ignored.
  const reload = () => {
    const request = ++lastRequest.current;
    const ifLatest = (apply) => (value) => { if (request === lastRequest.current) apply(value); };
    return listOrders().then(
      ifLatest((rows) => { setOrders(rows); setError(""); }),
      ifLatest(() => setError("Buyurtmalarni yuklab bo'lmadi")),
    );
  };

  useEffect(() => { if (enabled) reload(); }, [enabled, version]);

  const newCount = (orders || []).filter((o) => o.status === "new").length;
  return <OrdersContext.Provider value={{ orders, newCount, live, error, reload }}>{children}</OrdersContext.Provider>;
}

function csvCell(value) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildTeamReportCSV(projects, projectsError) {
  const lines = [];
  lines.push(`Jamoa hisoboti — ${new Date().toLocaleDateString("uz-UZ")}`);
  lines.push("");

  lines.push("LOYIHALAR");
  lines.push(["Nomi", "Tavsif", "Progress", "Muddat", "Holat"].map(csvCell).join(","));
  if (projectsError) lines.push(csvCell(projectsError));
  projects.forEach((p) => {
    lines.push([
      p.name, p.description, p.progress === null ? "" : `${p.progress}%`,
      p.deadline && formatDeadline(p.deadline), PROJECT_STATUS_LABEL[p.status],
    ].map(csvCell).join(","));
  });
  lines.push("");

  lines.push("ISH TAQSIMOTI (soat ulushi)");
  lines.push(["Loyiha", "Ulush (%)"].map(csvCell).join(","));
  DIST.forEach((d) => lines.push([d.name, d.value].map(csvCell).join(",")));
  lines.push("");

  lines.push("VAZIFALAR");
  lines.push(["Xodim", "Loyiha", "Vazifa", "Vaqt", "Holat", "Sana"].map(csvCell).join(","));
  ALL_TASKS.forEach((t) => {
    lines.push([t.name, t.project, t.task, t.amount, t.status, t.date].map(csvCell).join(","));
  });
  lines.push("");

  lines.push("JAMOA A'ZOLARI");
  lines.push(["Ism", "Lavozim", "Bo'lim", "Holat", "Yuklama (%)", "Vazifalar soni"].map(csvCell).join(","));
  TEAM.forEach((m) => {
    lines.push([m.name, m.role, m.dept, m.status, m.workload, m.tasks].map(csvCell).join(","));
  });

  return lines.join("\n");
}

function downloadReportCSV(projects, projectsError) {
  const csv = "﻿" + buildTeamReportCSV(projects, projectsError);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const dateSlug = new Date().toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Aethion_jamoa_hisoboti_${dateSlug}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const PROJECT_FILTERS = ["Barchasi", ...Object.values(PROJECT_STATUS_LABEL)];

const PERFORMANCE = [
  { name: "Jasur Karimov",     completed: 34, onTime: 94 },
  { name: "Malika Nazarova",   completed: 29, onTime: 88 },
  { name: "Nigora Tosheva",    completed: 27, onTime: 91 },
  { name: "Dilnoza Yusupova",  completed: 25, onTime: 85 },
  { name: "Otabek Yo'ldoshev", completed: 22, onTime: 96 },
  { name: "Kamola Saidova",    completed: 20, onTime: 80 },
  { name: "Bekzod Rahimov",    completed: 18, onTime: 75 },
  { name: "Sarvar Aliyev",     completed: 14, onTime: 90 },
];

const TRANSACTIONS = [
  { name: "AliCargo — dasturlash to'lovi", type: "in",  amount: "+$1,200", date: "16 Iyul 2026", status: "To'landi" },
  { name: "Jasur Karimov — oylik maosh",   type: "out", amount: "-$650",   date: "15 Iyul 2026", status: "To'landi" },
  { name: "LingRow — server xarajati",     type: "out", amount: "-$180",   date: "14 Iyul 2026", status: "To'landi" },
  { name: "AliBrand — dizayn xizmati",     type: "in",  amount: "+$850",   date: "13 Iyul 2026", status: "Kutilmoqda" },
  { name: "Nigora Tosheva — bonus",        type: "out", amount: "-$200",   date: "12 Iyul 2026", status: "To'landi" },
  { name: "ZoomSelling — kontent paketi",  type: "in",  amount: "+$430",   date: "11 Iyul 2026", status: "To'landi" },
];

const FIN_DIST = [
  { name: "AliCargo",    value: 34, color: "#F2DD97" },
  { name: "LingRow",     value: 28, color: "#ABA6EA" },
  { name: "AliBrand",    value: 22, color: "#C7D5AD" },
  { name: "ZoomSelling", value: 16, color: "#AEC1CC" },
];

/* ---------- Avatar (initials, no photos, no emoji) ---------- */
const AV_COLORS = [
  ["#D9C3E8", "#6A4E86"], ["#C7D5AD", "#54692F"], ["#F2DD97", "#7E621A"],
  ["#AEC1CC", "#3F5866"], ["#EAC6C0", "#8A473C"], ["#ABA6EA", "#3F3A85"],
];
function initials(name) {
  return name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
}
function avColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AV_COLORS[h % AV_COLORS.length];
}

// dd.mm.yy HH:mm — a ~10-person team cares about exact join time, not just month/year.
function formatDateTime(isoString) {
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(-2)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function Avatar({ name, size = 40, src }) {
  if (src) {
    return (
      <img src={src} alt={name} style={{
        width: size, height: size, borderRadius: size, objectFit: "cover", flexShrink: 0,
      }} />
    );
  }
  const [bg, fg] = avColor(name);
  return (
    <div style={{
      width: size, height: size, borderRadius: size, background: bg, color: fg,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontWeight: 700, fontSize: size * 0.36, flexShrink: 0, letterSpacing: "0.02em",
    }}>
      {initials(name)}
    </div>
  );
}

/* ---------- Small sparkline (inline SVG) ---------- */
function Spark({ color, points }) {
  const w = 132, h = 34, max = Math.max(...points), min = Math.min(...points);
  const path = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - ((p - min) / (max - min || 1)) * (h - 6) - 3;
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <path d={path} fill="none" stroke={color} strokeWidth="2.4"
        strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
    </svg>
  );
}

/* ---------- Stat card ---------- */
function StatCard({ tint, ink, icon: Icon, label, value, delta, spark, note }) {
  return (
    <div style={{
      background: tint, borderRadius: 22, padding: "18px 20px 16px",
      flex: 1, minWidth: 0, display: "flex", flexDirection: "column",
      justifyContent: "space-between", minHeight: 168,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 26, height: 26, borderRadius: 8, background: "rgba(255,255,255,0.55)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon size={15} color={ink} strokeWidth={2.2} />
          </div>
          <span style={{ color: ink, fontWeight: 600, fontSize: 13.5 }}>{label}</span>
        </div>
        {delta && (
          <span style={{
            background: "rgba(255,255,255,0.6)", color: ink, fontWeight: 700,
            fontSize: 11.5, padding: "3px 9px", borderRadius: 20,
          }}>{delta}</span>
        )}
      </div>
      <div>
        <div style={{ color: ink, fontWeight: 800, fontSize: 30, letterSpacing: "-0.02em" }}>{value}</div>
        <div style={{ marginTop: 6 }}>
          {spark ? <Spark color={ink} points={spark} /> : <div style={{ height: 34, color: ink, fontSize: 12.5, fontWeight: 600, opacity: 0.8 }}>{note}</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Weekly activity bars (pill progress, matches reference) ---------- */
function ActivityBars() {
  return (
    <div style={{
      background: C.card, borderRadius: 24, padding: "22px 24px 18px", flex: 1, minWidth: 0,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <div style={{ color: C.sub, fontSize: 13, fontWeight: 500 }}>Shu haftadagi faollik</div>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 26, letterSpacing: "-0.02em", marginTop: 2 }}>
            + 18,4%
          </div>
        </div>
        <button style={{
          border: "none", background: "transparent", color: C.sub, fontSize: 12.5,
          fontWeight: 600, cursor: "pointer", marginTop: 4,
        }}>Barcha statistika</button>
      </div>

      <div style={{ display: "flex", gap: 16, marginTop: 20 }}>
        {/* y axis */}
        <div style={{
          display: "flex", flexDirection: "column", justifyContent: "space-between",
          height: 190, paddingBottom: 22,
        }}>
          {[20, 15, 10, 5, 0].map(t => (
            <span key={t} style={{ color: C.sub, fontSize: 11, fontWeight: 500 }}>{t}</span>
          ))}
        </div>
        {/* bars */}
        <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: "3.2%", height: 212 }}>
          {WEEK.map((b, i) => {
            const pct = (b.v / WEEK_MAX) * 100;
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ position: "relative", width: "100%", maxWidth: 42, height: 190 }}>
                  {b.peak && (
                    <div style={{
                      position: "absolute", top: -8, left: "50%", transform: "translate(-50%,-100%)",
                      background: C.card, color: C.ink, fontWeight: 700, fontSize: 12,
                      padding: "6px 10px", borderRadius: 10, whiteSpace: "nowrap",
                      boxShadow: "0 8px 20px rgba(30,30,35,0.14)", border: `1px solid ${C.line}`,
                    }}>
                      {b.v} vazifa
                      <span style={{
                        position: "absolute", bottom: -4, left: "50%", transform: "translateX(-50%) rotate(45deg)",
                        width: 8, height: 8, background: C.card, borderRight: `1px solid ${C.line}`,
                        borderBottom: `1px solid ${C.line}`,
                      }} />
                    </div>
                  )}
                  {/* track */}
                  <div style={{
                    position: "absolute", inset: 0, background: C.track, borderRadius: 22,
                  }} />
                  {/* fill */}
                  <div style={{
                    position: "absolute", left: 0, right: 0, bottom: 0, height: `${pct}%`,
                    background: b.peak ? C.barFill : C.barFill, borderRadius: 22,
                    transition: "height 600ms cubic-bezier(0.23,1,0.32,1)",
                  }}>
                    {b.peak && (
                      <div style={{
                        position: "absolute", top: -5, left: "50%", transform: "translate(-50%,-50%)",
                        width: 12, height: 12, borderRadius: 12, background: C.card,
                        border: `2.5px solid ${C.barFill}`,
                      }} />
                    )}
                  </div>
                </div>
                <span style={{ color: C.sub, fontSize: 12, fontWeight: 500, marginTop: 10 }}>{b.d}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- Tasks table ---------- */
function TasksTable() {
  return (
    <div style={{ background: C.card, borderRadius: 24, padding: "22px 8px 10px" }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 16px 16px",
      }}>
        <div style={{ color: C.ink, fontWeight: 800, fontSize: 18 }}>So'nggi vazifalar</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{
            border: `1px solid ${C.line}`, borderRadius: 20, padding: "6px 12px",
            color: C.sub, fontSize: 11.5, fontWeight: 500,
          }}>Har 3 soatda yangilanadi</span>
          <button style={{
            border: "none", background: "transparent", color: C.sub,
            fontSize: 12.5, fontWeight: 600, cursor: "pointer",
          }}>Barchasini ko'rish</button>
        </div>
      </div>

      {TASKS.map((t, i) => {
        const s = STATUS_STYLE[t.status];
        const active = i === 1;
        return (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 14, padding: "12px 16px",
            borderRadius: 16, margin: "0 8px",
            background: active ? C.soft : "transparent",
            boxShadow: active ? "0 6px 18px rgba(30,30,35,0.05)" : "none",
          }}>
            <Avatar name={t.name} size={38} />
            <div style={{ flex: 1.4, minWidth: 0 }}>
              <div style={{ color: C.ink, fontWeight: 700, fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
              <div style={{ color: C.sub, fontSize: 12, marginTop: 1 }}>{t.task}</div>
            </div>
            <div style={{ flex: 0.8, color: C.ink, fontWeight: 600, fontSize: 13 }}>{t.project}</div>
            <div style={{ flex: 0.7, color: C.ink, fontWeight: 700, fontSize: 13 }}>{t.amount}</div>
            <div style={{ flex: 0.9, display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 8, height: 8, borderRadius: 8, background: s.dot }} />
              <span style={{ color: s.text, fontWeight: 600, fontSize: 12.5 }}>{t.status}</span>
            </div>
            <div style={{ flex: 0.9, color: C.sub, fontSize: 12.5, textAlign: "right" }}>{t.date}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Donut (generic: work distribution, department split, expense split) ---------- */
function DonutCard({ title, subtitle, data, centerLabel, centerValue }) {
  return (
    <div style={{ background: C.card, borderRadius: 24, padding: "22px 24px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 17 }}>{title}</div>
          <div style={{ color: C.sub, fontSize: 12.5, marginTop: 2 }}>{subtitle}</div>
        </div>
        <button style={{
          width: 30, height: 30, borderRadius: 10, border: `1px solid ${C.line}`,
          background: C.card, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}>
          <MoreHorizontal size={16} color={C.sub} />
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
        <div style={{ position: "relative", width: 150, height: 150, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" innerRadius={52} outerRadius={72}
                startAngle={90} endAngle={-270} paddingAngle={3} stroke="none">
                {data.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ color: C.sub, fontSize: 11.5, fontWeight: 500 }}>{centerLabel}</span>
            <span style={{ color: C.ink, fontWeight: 800, fontSize: 21, letterSpacing: "-0.02em" }}>{centerValue}</span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 13, paddingLeft: 4 }}>
          {data.map((d, i) => (
            <div key={i}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5, gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, flex: 1 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 3, background: d.color, flexShrink: 0 }} />
                  <span style={{ color: C.ink, fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
                </div>
                <span style={{ color: C.ink, fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>{d.value}%</span>
              </div>
              <div style={{ height: 5, borderRadius: 6, background: C.track, overflow: "hidden" }}>
                <div style={{ width: `${d.value}%`, height: "100%", borderRadius: 6, background: d.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Activity feed ---------- */
function ActivityFeed() {
  return (
    <div style={{ background: C.card, borderRadius: 24, padding: "22px 20px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ color: C.ink, fontWeight: 800, fontSize: 17 }}>So'nggi faollik</div>
        <button style={{
          border: "none", background: "transparent", color: C.sub,
          fontSize: 12.5, fontWeight: 600, cursor: "pointer",
        }}>Barchasi</button>
      </div>
      {FEED.map((f, i) => {
        const block = f.tag === "To'siq";
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 4px" }}>
            <Avatar name={f.name} size={38} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: C.ink, fontWeight: 700, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
              <div style={{ color: C.sub, fontSize: 12, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.act}</div>
              <div style={{ color: C.sub, fontSize: 11, marginTop: 1 }}>{f.time}</div>
            </div>
            <span style={{
              color: block ? "#9A463A" : C.pos, fontWeight: 700, fontSize: 12.5, whiteSpace: "nowrap",
            }}>{f.tag}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Shared: topbar, toggle, field, filter pills ---------- */
function SearchResultRow({ icon: Icon, title, subtitle, onClick }) {
  return (
    <button
      type="button" onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 10, width: "100%", border: "none",
        background: "transparent", cursor: "pointer", padding: "9px 12px", borderRadius: 10, textAlign: "left",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = C.soft)}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <div style={{
        width: 30, height: 30, borderRadius: 9, background: C.soft, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={14} color={C.sub} />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ color: C.ink, fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
        <div style={{ color: C.sub, fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{subtitle}</div>
      </div>
    </button>
  );
}

function Topbar({ title, subtitle, setActive }) {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [employees, setEmployees] = useState([]);
  const { projects } = useContext(ProjectsContext);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unread, setUnread] = useState(FEED.length);
  const searchRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    listEmployees().then(setEmployees).catch(() => {});
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const matchedEmployees = q
    ? employees.filter((e) => e.full_name?.toLowerCase().includes(q) || e.position?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedProjects = q ? projects.filter((p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)).slice(0, 3) : [];
  const matchedTasks = q ? ALL_TASKS.filter((t) => t.task.toLowerCase().includes(q) || t.project.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)).slice(0, 3) : [];
  const hasResults = matchedEmployees.length + matchedProjects.length + matchedTasks.length > 0;

  const goTo = (viewIndex) => {
    setActive?.(viewIndex);
    setQuery("");
    setSearchOpen(false);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div>
        <div style={{ color: C.ink, fontWeight: 800, fontSize: 22, letterSpacing: "-0.02em" }}>{title}</div>
        <div style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{subtitle} · {todayText()}</div>
      </div>

      <div ref={searchRef} style={{ position: "relative", flex: 1, maxWidth: 380, marginLeft: "auto" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 10, background: C.card, borderRadius: 14, padding: "11px 16px",
        }}>
          <Search size={17} color={C.sub} />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Jamoa, loyiha yoki vazifa qidirish"
            style={{
              flex: 1, border: "none", outline: "none", background: "transparent",
              color: C.ink, fontSize: 13.5, fontFamily: FONT, minWidth: 0,
            }}
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} style={{ border: "none", background: "transparent", cursor: "pointer", color: C.sub, display: "flex" }}>
              <X size={14} />
            </button>
          )}
        </div>

        {searchOpen && q && (
          <div style={{
            position: "absolute", top: "calc(100% + 8px)", left: 0, right: 0, background: C.card,
            borderRadius: 16, boxShadow: "0 16px 40px rgba(20,20,25,0.18)", padding: 8, zIndex: 30,
            maxHeight: 360, overflowY: "auto",
          }}>
            {!hasResults && (
              <div style={{ color: C.sub, fontSize: 12.5, padding: "12px 10px" }}>Hech narsa topilmadi</div>
            )}
            {matchedEmployees.length > 0 && (
              <div style={{ marginBottom: 4 }}>
                <div style={{ color: C.sub, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.04em", padding: "6px 12px" }}>XODIMLAR</div>
                {matchedEmployees.map((e) => (
                  <SearchResultRow key={e.id} icon={Users} title={e.full_name} subtitle={e.position || e.email} onClick={() => goTo(1)} />
                ))}
              </div>
            )}
            {matchedProjects.length > 0 && (
              <div style={{ marginBottom: 4 }}>
                <div style={{ color: C.sub, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.04em", padding: "6px 12px" }}>LOYIHALAR</div>
                {matchedProjects.map((p) => (
                  <SearchResultRow key={p.id} icon={FolderKanban} title={p.name} subtitle={p.description || PROJECT_STATUS_LABEL[p.status]} onClick={() => goTo(2)} />
                ))}
              </div>
            )}
            {matchedTasks.length > 0 && (
              <div>
                <div style={{ color: C.sub, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.04em", padding: "6px 12px" }}>VAZIFALAR</div>
                {matchedTasks.map((t, i) => (
                  <SearchResultRow key={i} icon={ListChecks} title={t.task} subtitle={`${t.project} · ${t.name}`} onClick={() => goTo(3)} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div ref={notifRef} style={{ position: "relative" }}>
        <button
          onClick={() => { setNotifOpen((v) => !v); setUnread(0); }}
          style={{
            width: 44, height: 44, borderRadius: 14, background: C.card, border: "none",
            display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative",
          }}
        >
          <Bell size={18} color={C.ink} />
          {unread > 0 && (
            <span style={{ position: "absolute", top: 12, right: 13, width: 7, height: 7, borderRadius: 7, background: "#C56A5C" }} />
          )}
        </button>

        {notifOpen && (
          <div style={{
            position: "absolute", top: "calc(100% + 8px)", right: 0, width: 320, background: C.card,
            borderRadius: 16, boxShadow: "0 16px 40px rgba(20,20,25,0.18)", padding: 10, zIndex: 30,
            maxHeight: 380, overflowY: "auto",
          }}>
            <div style={{ color: C.ink, fontWeight: 800, fontSize: 14, padding: "4px 10px 10px" }}>Bildirishnomalar</div>
            {FEED.map((f, i) => {
              const block = f.tag === "To'siq";
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px" }}>
                  <Avatar name={f.name} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: C.ink, fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
                    <div style={{ color: C.sub, fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.act}</div>
                  </div>
                  <span style={{ color: block ? C.neg : C.pos, fontWeight: 700, fontSize: 11, whiteSpace: "nowrap", flexShrink: 0 }}>{f.tag}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Toggle({ defaultOn = false }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button onClick={() => setOn(!on)} style={{
      width: 42, height: 24, borderRadius: 24, border: "none", cursor: "pointer",
      background: on ? C.sageInk : C.track, position: "relative", transition: "background 160ms", padding: 0, flexShrink: 0,
    }}>
      <span style={{
        position: "absolute", top: 3, left: on ? 21 : 3, width: 18, height: 18, borderRadius: 18,
        background: "#fff", transition: "left 160ms", boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
      }} />
    </button>
  );
}

function SettingRow({ label, desc, control }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0", borderBottom: `1px solid ${C.line}`, gap: 20 }}>
      <div>
        <div style={{ color: C.ink, fontWeight: 600, fontSize: 13.5 }}>{label}</div>
        {desc && <div style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{desc}</div>}
      </div>
      {control}
    </div>
  );
}

function Field({ label, value, icon: Icon }) {
  return (
    <div>
      <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: C.soft, border: `1px solid ${C.line}`, borderRadius: 12, padding: "11px 14px" }}>
        {Icon && <Icon size={15} color={C.sub} />}
        <span style={{ color: C.ink, fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
      </div>
    </div>
  );
}

function FilterPills({ value, onChange, options }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {options.map(o => (
        <button key={o} onClick={() => onChange(o)} style={{
          border: "none", cursor: "pointer", padding: "9px 16px", borderRadius: 20,
          background: value === o ? C.ink : C.card, color: value === o ? "#fff" : C.sub,
          fontWeight: 600, fontSize: 12.5,
        }}>{o}</button>
      ))}
    </div>
  );
}

function IconButton({ icon: Icon, label, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: 6, border: "none", cursor: "pointer",
      background: C.ink, color: "#fff", borderRadius: 12, padding: "10px 16px",
      fontWeight: 700, fontSize: 12.5,
    }}>
      <Icon size={14} /> {label}
    </button>
  );
}

/* ---------- Sidebar ---------- */
const ROLE_LABEL = { owner: "Asoschi", admin: "Administrator", employee: "Xodim" };
const isAdminProfile = (profile) => profile?.role === "owner" || profile?.role === "admin";

function Sidebar({ active, setActive, profile, profileLoading }) {
  const { unreadTotal } = useContext(MessagesContext);
  const { newCount } = useContext(OrdersContext);
  const badges = { messages: unreadTotal, orders: newCount };
  const displayName = profile?.full_name || "...";
  const displaySubtitle = profile
    ? [profile.position || ROLE_LABEL[profile.role], "Aethion Group"].filter(Boolean).join(" · ")
    : "Yuklanmoqda...";
  return (
    <div style={{
      width: 244, background: C.sidebar, borderRadius: 28, padding: "26px 18px",
      display: "flex", flexDirection: "column", flexShrink: 0, minHeight: 0,
    }}>
      {/* logo */}
      <div style={{ marginBottom: 26, height: 44, flexShrink: 0, display: "flex", alignItems: "center", padding: "0 8px" }}>
        <img src={logo} alt="Aethion Group" style={{ width: "auto", height: "100%", display: "block", filter: "invert(1)" }} />
      </div>

      {/* profile */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 26, opacity: profileLoading ? 0.6 : 1 }}>
        <div style={{ padding: 3, borderRadius: 60, border: "1.5px solid rgba(255,255,255,0.14)" }}>
          <Avatar name={displayName === "..." ? "?" : displayName} size={62} src={profile?.avatar_url} />
        </div>
        <div style={{ color: C.sbText, fontSize: 12, marginTop: 12 }}>Xush kelibsiz,</div>
        <div style={{ color: "#fff", fontWeight: 700, fontSize: 15.5, marginTop: 2 }}>{displayName}</div>
        <div style={{ color: C.sbText, fontSize: 11.5, marginTop: 2 }}>{displaySubtitle}</div>
      </div>

      {/* nav */}
      <div className="aethion-scroll" style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1, minHeight: 0, overflowY: "auto" }}>
        {NAV.filter((n) => !n.adminOnly || isAdminProfile(profile)).map((n) => {
          const on = n.view === active;
          return (
            <button key={n.view} onClick={() => setActive(n.view)} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "11px 14px",
              borderRadius: 13, border: "none", cursor: "pointer", position: "relative",
              background: on ? "rgba(255,255,255,0.08)" : "transparent",
              color: on ? C.sbActive : C.sbText, fontWeight: on ? 700 : 500,
              fontSize: 13.5, textAlign: "left", transition: "background 160ms, color 160ms",
            }}>
              {on && <span style={{
                position: "absolute", left: -18, top: "50%", transform: "translateY(-50%)",
                width: 3.5, height: 22, borderRadius: 4, background: "#F2DD97",
              }} />}
              <n.icon size={18} strokeWidth={on ? 2.4 : 2} />
              <span style={{ flex: 1 }}>{n.label}</span>
              {badges[n.badge] > 0 && (
                <span style={{
                  background: "#ABA6EA", color: "#fff", fontSize: 11, fontWeight: 700,
                  minWidth: 20, height: 20, borderRadius: 20, display: "flex",
                  alignItems: "center", justifyContent: "center", padding: "0 6px",
                }}>{badges[n.badge]}</span>
              )}
            </button>
          );
        })}
      </div>

      <button onClick={signOut} style={{
        display: "flex", alignItems: "center", gap: 12, padding: "11px 14px",
        borderRadius: 13, border: "none", cursor: "pointer", background: "transparent",
        color: C.sbText, fontWeight: 500, fontSize: 13.5, marginTop: 8,
      }}>
        <LogOut size={18} strokeWidth={2} />
        Chiqish
      </button>
    </div>
  );
}

/* ---------- View: Boshqaruv paneli (Dashboard) ---------- */
function ReportBadgeIcon({ loading }) {
  return (
    <div style={{ width: 32, height: 32, position: "relative", flexShrink: 0 }}>
      <style>{`
        .aethion-report-orbit { animation: aethion-report-spin 1s linear infinite; }
        @keyframes aethion-report-spin { to { transform: rotate(360deg); } }
      `}</style>
      <div style={{
        position: "absolute", inset: 0, borderRadius: "50%", background: "#000",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {loading
          ? <div style={{ width: 10, height: 10, borderRadius: 3, background: "#fff" }} />
          : <ArrowUpRight size={15} color="#fff" strokeWidth={2.5} />}
      </div>
      {loading && (
        <>
          <div style={{ position: "absolute", inset: -4, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.4)" }} />
          <div className="aethion-report-orbit" style={{ position: "absolute", inset: -4 }}>
            <div style={{
              position: "absolute", top: -1.5, left: "50%", transform: "translateX(-50%)",
              width: 5, height: 5, borderRadius: "50%", background: "#fff", boxShadow: "0 0 6px #fff",
            }} />
          </div>
        </>
      )}
    </div>
  );
}

function DashboardView({ setActive }) {
  const [reportLoading, setReportLoading] = useState(false);
  const { projects, loading: projectsLoading, error: projectsError } = useContext(ProjectsContext);

  useEffect(() => {
    if (!reportLoading || projectsLoading) return;
    const t = setTimeout(() => {
      downloadReportCSV(projects, projectsError);
      setReportLoading(false);
    }, 2200);
    return () => clearTimeout(t);
  }, [reportLoading, projects, projectsLoading, projectsError]);

  // Nothing loaded yet, or loading failed: don't show a misleading 0.
  const projectsUnknown = projects.length === 0 && (projectsLoading || projectsError);

  return (
    <>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <Topbar title="Boshqaruv paneli" subtitle="Jamoa faoliyati" setActive={setActive} />

        <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18, paddingRight: 4 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <StatCard tint={C.sage} ink={C.sageInk} icon={FolderKanban}
              label="Faol loyihalar" value={projectsUnknown ? "—" : String(projects.filter(isActiveProject).length)}
              note={projectsUnknown ? (projectsLoading ? "Yuklanmoqda..." : "Yuklab bo'lmadi") : `Jami ${projects.length} ta loyiha`} />
            <StatCard tint={C.butter} ink={C.butterInk} icon={ListChecks}
              label="Bajarilgan vazifalar" value="68" delta="+23%"
              spark={[3, 2.2, 3.5, 2.8, 4, 3.6, 4.4]} />
            <div style={{
              flex: 1, minWidth: 0, background: C.peri, borderRadius: 22, padding: "20px",
              display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 168,
            }}>
              <div>
                <div style={{ color: "#fff", fontWeight: 800, fontSize: 17 }}>Jamoa hisoboti</div>
                <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 12.5, marginTop: 6, lineHeight: 1.5 }}>
                  Haftalik samaradorlik va vazifalar hisobotini yig'ing
                </div>
              </div>
              <div style={{ width: 176, display: "flex", justifyContent: "center" }}>
                <button
                  onClick={() => setReportLoading(true)} disabled={reportLoading}
                  style={{
                    background: "#fff", border: "none", borderRadius: 999, height: 40,
                    padding: 4, overflow: "hidden",
                    display: "flex", alignItems: "center", gap: 10,
                    width: reportLoading ? 40 : 176,
                    cursor: reportLoading ? "default" : "pointer",
                    transition: "width 0.42s cubic-bezier(0.65,0,0.35,1)",
                  }}
                >
                  <ReportBadgeIcon loading={reportLoading} />
                  <span style={{
                    color: "#4A44A6", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap",
                    opacity: reportLoading ? 0 : 1, transition: "opacity 0.15s ease",
                  }}>
                    Hisobot olish
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 16 }}>
            <ActivityBars />
          </div>

          <TasksTable />
        </div>
      </div>

      <div className="aethion-scroll" style={{ width: 316, flexShrink: 0, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
        <DonutCard title="Ish taqsimoti" subtitle="Loyihalar bo'yicha, shu hafta" data={DIST} centerLabel="Jami" centerValue="320 soat" />
        <ActivityFeed />
      </div>
    </>
  );
}

/* ---------- View: Jamoa (Team) ---------- */
const EMPLOYEE_STATUS_LABEL = { invited: "Taklif yuborilgan", active: "Faol", suspended: "To'xtatilgan" };
const EMPLOYEE_STATUS_DOT = { invited: "#C9A227", active: C.pos, suspended: C.sub };
const DEPT_COLORS = ["#ABA6EA", "#F2DD97", "#C7D5AD", "#AEC1CC", "#EAC6C0", "#D9C3E8"];

function TeamCard({ m, isAdmin, onSuspend }) {
  const dot = EMPLOYEE_STATUS_DOT[m.status] || C.sub;
  return (
    <div style={{ background: C.card, borderRadius: 20, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar name={m.full_name} size={42} src={m.avatar_url} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: C.ink, fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.full_name}</div>
          <div style={{ color: C.sub, fontSize: 12, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.position || m.email}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <span style={{ width: 7, height: 7, borderRadius: 7, background: dot }} />
          <span style={{ color: C.sub, fontSize: 11.5, fontWeight: 600 }}>{EMPLOYEE_STATUS_LABEL[m.status] || m.status}</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ background: C.soft, color: C.ink, fontSize: 11.5, fontWeight: 600, padding: "4px 10px", borderRadius: 20, border: `1px solid ${C.line}` }}>
          {m.department?.name || "Bo'lim belgilanmagan"}
        </span>
        {isAdmin && m.status !== "suspended" && (
          <button onClick={() => onSuspend(m.id)} style={{ border: "none", background: "transparent", color: C.neg, fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
            Chetlashtirish
          </button>
        )}
      </div>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ color: C.sub, fontSize: 11 }}>Ish yuki</span>
          <span style={{ color: C.ink, fontSize: 11, fontWeight: 700 }}>{m.workload_percent}%</span>
        </div>
        <div style={{ height: 5, borderRadius: 6, background: C.track, overflow: "hidden" }}>
          <div style={{ width: `${m.workload_percent}%`, height: "100%", borderRadius: 6, background: C.barFill }} />
        </div>
      </div>
    </div>
  );
}

function RecentList({ members }) {
  return (
    <div style={{ background: C.card, borderRadius: 24, padding: "20px 20px 12px" }}>
      <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 10 }}>So'nggi qo'shilganlar</div>
      {members.length === 0 && <div style={{ color: C.sub, fontSize: 12.5, padding: "8px 0" }}>Hali xodim yo'q</div>}
      {members.map((m) => (
        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
          <Avatar name={m.full_name} size={32} src={m.avatar_url} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: C.ink, fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.full_name}</div>
            <div style={{ color: C.sub, fontSize: 11 }}>{m.position || EMPLOYEE_STATUS_LABEL[m.status]}</div>
          </div>
          <span style={{ width: 7, height: 7, borderRadius: 7, background: EMPLOYEE_STATUS_DOT[m.status] || C.sub, flexShrink: 0 }} />
        </div>
      ))}
    </div>
  );
}

function InviteEmployeeModal({ departments, onClose, onInvited }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [position, setPosition] = useState("");
  const [role, setRole] = useState("employee");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await inviteEmployee({ email: email.trim(), fullName: fullName.trim(), departmentId, position: position.trim(), role });
      onInvited();
    } catch (err) {
      setError(err.message || "Xodim qo'shilmadi");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle = {
    width: "100%", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 12,
    padding: "10px 14px", fontSize: 13.5, color: C.ink, fontFamily: FONT, boxSizing: "border-box",
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(20,20,22,0.45)", zIndex: 50,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onClick={onClose}>
      <div style={{ width: "100%", maxWidth: 420, background: C.card, borderRadius: 24, padding: "24px 24px" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <UserPlus size={18} color={C.ink} />
            <span style={{ color: C.ink, fontWeight: 800, fontSize: 16 }}>Yangi xodim qo'shish</span>
          </div>
          <button onClick={onClose} style={{ border: "none", background: "transparent", cursor: "pointer", color: C.sub }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>To'liq ism</div>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Masalan: Dilnoza Yusupova" style={fieldStyle} />
          </div>
          <div>
            <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>Email</div>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ism@aethion.uz" style={fieldStyle} />
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>Bo'lim</div>
              <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} style={fieldStyle}>
                <option value="">Tanlanmagan</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>Rol</div>
              <select value={role} onChange={(e) => setRole(e.target.value)} style={fieldStyle}>
                <option value="employee">Xodim</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
          <div>
            <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>Lavozim</div>
            <input value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Masalan: Backend dasturchi" style={fieldStyle} />
          </div>

          {error && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5 }}>
              <AlertCircle size={15} /> {error}
            </div>
          )}

          <button type="submit" disabled={submitting} style={{
            marginTop: 4, background: C.ink, color: "#fff", border: "none", borderRadius: 12,
            padding: "12px 16px", fontWeight: 700, fontSize: 13.5, cursor: submitting ? "default" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: submitting ? 0.7 : 1,
          }}>
            {submitting && <Loader2 size={15} className="aethion-spin" />}
            Taklifnoma yuborish
          </button>
        </form>
      </div>
    </div>
  );
}

function TeamView({ profile, setActive }) {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const isAdmin = isAdminProfile(profile);

  const refresh = () => {
    setLoading(true);
    setError("");
    Promise.all([listEmployees(), listDepartments()])
      .then(([emp, dep]) => { setEmployees(emp); setDepartments(dep); })
      .catch((err) => setError(err.message || "Xodimlarni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  };

  useEffect(refresh, []);

  const activeCount = employees.filter((e) => e.status === "active").length;
  const avgLoad = employees.length
    ? Math.round(employees.reduce((s, e) => s + e.workload_percent, 0) / employees.length)
    : 0;
  const recent = [...employees].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5);

  const deptCounts = {};
  employees.forEach((e) => {
    const name = e.department?.name || "Unassigned";
    deptCounts[name] = (deptCounts[name] || 0) + 1;
  });
  const deptDist = Object.entries(deptCounts).map(([name, count], i) => ({
    name, value: employees.length ? Math.round((count / employees.length) * 100) : 0,
    color: DEPT_COLORS[i % DEPT_COLORS.length],
  }));

  const handleSuspend = async (id) => {
    try {
      await suspendEmployee(id);
      refresh();
    } catch (err) {
      setError(err.message || "Amal bajarilmadi");
    }
  };

  return (
    <>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <Topbar title="Jamoa" subtitle="Xodimlar va rollar" setActive={setActive} />

        <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18, paddingRight: 4 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <StatCard tint={C.sage} ink={C.sageInk} icon={Users}
              label="Jami xodimlar" value={String(employees.length)} delta=""
              spark={[4, 5, 5, 6, 6, 7, Math.max(employees.length, 1)]} />
            <StatCard tint={C.butter} ink={C.butterInk} icon={CheckCircle2}
              label="Faol xodimlar" value={String(activeCount)} delta={employees.length ? `${Math.round((activeCount / employees.length) * 100)}%` : "0%"}
              spark={[3, 4, 3, 5, 4, 5, Math.max(activeCount, 1)]} />
            <StatCard tint={C.blue} ink={C.blueInk} icon={Target}
              label="O'rtacha ish yuki" value={`${avgLoad}%`} delta=""
              spark={[60, 64, 66, 70, 68, 72, avgLoad || 1]} />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ color: C.ink, fontWeight: 800, fontSize: 17 }}>Barcha xodimlar</div>
            {isAdmin && <IconButton icon={Plus} label="Xodim qo'shish" onClick={() => setModalOpen(true)} />}
          </div>

          {error && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5, background: "rgba(197,106,92,0.08)", padding: "10px 14px", borderRadius: 12 }}>
              <AlertCircle size={15} /> {error}
            </div>
          )}

          {loading ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.sub, fontSize: 13, padding: "20px 0" }}>
              <Loader2 size={16} className="aethion-spin" /> Yuklanmoqda...
            </div>
          ) : employees.length === 0 ? (
            <div style={{ color: C.sub, fontSize: 13, padding: "20px 0" }}>Hali xodim yo'q.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {employees.map((m) => <TeamCard key={m.id} m={m} isAdmin={isAdmin} onSuspend={handleSuspend} />)}
            </div>
          )}
        </div>
      </div>

      <div className="aethion-scroll" style={{ width: 316, flexShrink: 0, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
        {deptDist.length > 0 && (
          <DonutCard title="Bo'limlar" subtitle="Xodimlar taqsimoti" data={deptDist} centerLabel="Jami" centerValue={`${employees.length} kishi`} />
        )}
        <RecentList members={recent} />
      </div>

      {modalOpen && (
        <InviteEmployeeModal
          departments={departments}
          onClose={() => setModalOpen(false)}
          onInvited={() => { setModalOpen(false); refresh(); }}
        />
      )}
    </>
  );
}

/* ---------- View: Loyihalar (Projects) ---------- */
const GITHUB_ERROR = {
  token: "GitHub tokeni yaroqsiz yoki eskirgan",
  not_found: "Repo topilmadi yoki tokenda ruxsat yo'q",
  unavailable: "GitHub hozir javob bermadi",
};

// `info` is undefined while loading, null when the whole request failed.
function GithubLine({ repo, info }) {
  const text = info === undefined ? "GitHub tekshirilmoqda..."
    : info === null ? "GitHub ma'lumoti olinmadi"
    : info.error ? GITHUB_ERROR[info.error]
    : [info.pushedAt && lastPushText(info.pushedAt), info.language].filter(Boolean).join(" · ");
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, borderTop: `1px solid ${C.line}`, paddingTop: 12, color: C.sub, fontSize: 11.5 }}>
      <Github size={14} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{text}</span>
      <a href={info?.url || `https://github.com/${repo}`} target="_blank" rel="noreferrer" title={repo} aria-label={`${repo} — GitHub'da ochish`} style={{ color: C.ink, display: "flex", flexShrink: 0 }}>
        <ArrowUpRight size={15} />
      </a>
    </div>
  );
}

function ProjectCard({ p, github, onEdit }) {
  const label = PROJECT_STATUS_LABEL[p.status];
  const s = STATUS_STYLE[label];
  const shown = p.members.slice(0, 5);
  return (
    <div style={{ background: C.card, borderRadius: 22, padding: "20px 20px 18px", display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flex: 1 }}>
        <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 16 }}>{p.name}</div>
          {p.description && <div style={{ color: C.sub, fontSize: 12.5, marginTop: 3, lineHeight: 1.4 }}>{p.description}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, background: C.soft, padding: "4px 10px", borderRadius: 20 }}>
            <span style={{ width: 7, height: 7, borderRadius: 7, background: s.dot }} />
            <span style={{ color: s.text, fontSize: 11.5, fontWeight: 700, whiteSpace: "nowrap" }}>{label}</span>
          </span>
          {onEdit && (
            <button onClick={() => onEdit(p)} aria-label={`${p.name} — tahrirlash`} title="Tahrirlash" style={{ border: "none", background: "transparent", cursor: "pointer", color: C.sub, display: "flex", padding: 4 }}>
              <Pencil size={14} />
            </button>
          )}
        </div>
      </div>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
          <span style={{ color: C.sub, fontSize: 11.5 }}>Progress</span>
          <span style={{ color: p.progress === null ? C.sub : C.ink, fontSize: 11.5, fontWeight: 700 }}>{p.progress === null ? "Kiritilmagan" : `${p.progress}%`}</span>
        </div>
        <div style={{ height: 6, borderRadius: 6, background: C.track, overflow: "hidden" }}>
          <div style={{ width: `${p.progress ?? 0}%`, height: "100%", borderRadius: 6, background: C.barFill }} />
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 34 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {shown.map((m, i) => (
            <div key={m.id} title={m.full_name} style={{ marginLeft: i === 0 ? 0 : -10, border: `2px solid ${C.card}`, borderRadius: 40 }}>
              <Avatar name={m.full_name} size={30} src={m.avatar_url} />
            </div>
          ))}
          {p.members.length > shown.length && <span style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginLeft: 6 }}>+{p.members.length - shown.length}</span>}
          {p.members.length === 0 && <span style={{ color: C.sub, fontSize: 11.5 }}>Jamoa belgilanmagan</span>}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: p.deadline ? C.ink : C.sub, fontWeight: p.deadline ? 700 : 400, fontSize: p.deadline ? 13 : 11.5 }}>
            {p.deadline ? formatDeadline(p.deadline) : "Muddat belgilanmagan"}
          </div>
          {isOverdue(p) && <div style={{ color: C.neg, fontSize: 11, fontWeight: 600 }}>Muddati o'tgan</div>}
        </div>
      </div>
      {p.repo && <GithubLine repo={p.repo} info={github} />}
    </div>
  );
}

function ProjectsRail({ projects }) {
  const measured = projects.filter((p) => p.progress !== null);
  const avg = measured.length ? `${Math.round(measured.reduce((s, p) => s + p.progress, 0) / measured.length)}%` : "—";
  const upcoming = projects
    .filter((p) => p.deadline && p.status !== "done")
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 5);
  return (
    <>
      <div style={{ background: C.card, borderRadius: 24, padding: "20px 20px 16px" }}>
        <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 14 }}>Umumiy holat</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[["Jami loyihalar", projects.length], ["Faol loyihalar", projects.filter(isActiveProject).length], ["O'rtacha progress", avg]].map(([label, value]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.sub, fontSize: 12.5 }}>{label}</span>
              <span style={{ color: C.ink, fontWeight: 700, fontSize: 13 }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: C.card, borderRadius: 24, padding: "20px 20px 12px" }}>
        <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 12 }}>Yaqin muddatlar</div>
        {upcoming.length === 0 && <div style={{ color: C.sub, fontSize: 12.5, paddingBottom: 8 }}>Muddat belgilangan loyiha yo'q</div>}
        {upcoming.map((p, i) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 0", borderBottom: i < upcoming.length - 1 ? `1px solid ${C.line}` : "none" }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: C.ink, fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
              <div style={{ color: isOverdue(p) ? C.neg : C.sub, fontSize: 11, marginTop: 1 }}>{formatDeadline(p.deadline)}{isOverdue(p) && " · muddati o'tgan"}</div>
            </div>
            <Calendar size={15} color={isOverdue(p) ? C.neg : C.sub} style={{ flexShrink: 0 }} />
          </div>
        ))}
      </div>
    </>
  );
}

const PROJECT_FIELD = {
  width: "100%", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 12,
  padding: "10px 14px", fontSize: 13.5, color: C.ink, fontFamily: FONT, boxSizing: "border-box",
};
const PROJECT_FIELD_LABEL = { display: "block", color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 };

// `project` is null when creating a new one.
function ProjectModal({ project, onClose, onChanged }) {
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [status, setStatus] = useState(project?.status ?? "in_progress");
  const [progress, setProgress] = useState(project?.progress ?? "");
  const [deadline, setDeadline] = useState(project?.deadline ?? "");
  const [repo, setRepo] = useState(project?.repo ?? "");
  const [memberIds, setMemberIds] = useState(project?.members.map((m) => m.id) ?? []);
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    listEmployees().then(setEmployees).catch(() => setError("Xodimlar ro'yxatini yuklab bo'lmadi"));
  }, []);

  const selectable = employees.filter((e) => e.status !== "suspended" || memberIds.includes(e.id));
  const toggleMember = (id) => setMemberIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(err.message || "Amal bajarilmadi");
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedRepo = parseRepo(repo);
    if (parsedRepo === null) {
      setError("GitHub repo egasi/nomi ko'rinishida yoki havola bo'lishi kerak");
      return;
    }
    run(() => saveProject({
      id: project?.id ?? null, name, description, status,
      progress: progress === "" ? null : Number(progress),
      deadline: deadline || null, repo: parsedRepo || null, memberIds,
    }));
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(20,20,22,0.45)", zIndex: 50,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={project ? "Loyihani tahrirlash" : "Yangi loyiha"} className="aethion-scroll" style={{ width: "100%", maxWidth: 480, maxHeight: "100%", overflowY: "auto", background: C.card, borderRadius: 24, padding: "24px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {project ? <Pencil size={18} color={C.ink} /> : <FolderPlus size={18} color={C.ink} />}
            <span style={{ color: C.ink, fontWeight: 800, fontSize: 16 }}>{project ? "Loyihani tahrirlash" : "Yangi loyiha"}</span>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Yopish" style={{ border: "none", background: "transparent", cursor: "pointer", color: C.sub }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label>
            <span style={PROJECT_FIELD_LABEL}>Nomi</span>
            <input required autoFocus maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: LingRow" style={PROJECT_FIELD} />
          </label>
          <label>
            <span style={PROJECT_FIELD_LABEL}>Tavsif</span>
            <textarea rows={2} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Loyiha nima qiladi" style={{ ...PROJECT_FIELD, resize: "vertical", display: "block" }} />
          </label>
          <div style={{ display: "flex", gap: 12 }}>
            <label style={{ flex: 1.3, minWidth: 0 }}>
              <span style={PROJECT_FIELD_LABEL}>Holat</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={PROJECT_FIELD}>
                {Object.entries(PROJECT_STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label style={{ flex: 0.8, minWidth: 0 }}>
              <span style={PROJECT_FIELD_LABEL}>Progress (%)</span>
              <input type="number" min={0} max={100} step={1} value={progress} onChange={(e) => setProgress(e.target.value)} placeholder="0–100" style={PROJECT_FIELD} />
            </label>
            <label style={{ flex: 1.2, minWidth: 0 }}>
              <span style={PROJECT_FIELD_LABEL}>Muddat</span>
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} style={PROJECT_FIELD} />
            </label>
          </div>
          <label>
            <span style={PROJECT_FIELD_LABEL}>GitHub repo (ixtiyoriy)</span>
            <input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="egasi/nomi yoki GitHub havolasi" style={PROJECT_FIELD} />
          </label>
          <div role="group" aria-label="Jamoa">
            <span style={PROJECT_FIELD_LABEL}>Jamoa</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {selectable.map((e) => {
                const on = memberIds.includes(e.id);
                return (
                  <button key={e.id} type="button" aria-pressed={on} onClick={() => toggleMember(e.id)} style={{
                    display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontFamily: FONT, fontSize: 12, fontWeight: 600,
                    padding: "4px 12px 4px 4px", borderRadius: 20, border: `1px solid ${on ? C.ink : C.line}`,
                    background: on ? C.ink : C.soft, color: on ? "#fff" : C.ink,
                  }}>
                    <Avatar name={e.full_name} size={22} src={e.avatar_url} /> {e.full_name}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5 }}>
              <AlertCircle size={15} style={{ flexShrink: 0 }} /> {error}
            </div>
          )}

          <button type="submit" disabled={busy} style={{
            marginTop: 4, background: C.ink, color: "#fff", border: "none", borderRadius: 12,
            padding: "12px 16px", fontWeight: 700, fontSize: 13.5, cursor: busy ? "default" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.7 : 1,
          }}>
            {busy && <Loader2 size={15} className="aethion-spin" />}
            Saqlash
          </button>
          {project && (
            <button type="button" disabled={busy} onClick={() => (confirmDelete ? run(() => deleteProject(project.id)) : setConfirmDelete(true))} style={{
              border: "none", borderRadius: 12, padding: "10px 16px", fontWeight: 700, fontSize: 12.5, cursor: busy ? "default" : "pointer",
              background: confirmDelete ? C.neg : "transparent", color: confirmDelete ? "#fff" : C.neg,
            }}>
              {confirmDelete ? "Butunlay o'chirilsinmi? Qaytarib bo'lmaydi" : "Loyihani o'chirish"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

function ProjectsView({ profile, setActive }) {
  const { projects, loading, error, reload } = useContext(ProjectsContext);
  const [filter, setFilter] = useState("Barchasi");
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new project
  const [github, setGithub] = useState({}); // null = request failed

  const isAdmin = isAdminProfile(profile);
  const items = filter === "Barchasi" ? projects : projects.filter((p) => PROJECT_STATUS_LABEL[p.status] === filter);

  // Asked again only when the set of repos changes, not on every edit.
  const repoKey = [...new Set(projects.map((p) => p.repo).filter(Boolean))].sort().join(",");
  useEffect(() => {
    if (!repoKey) return;
    let cancelled = false;
    setGithub((g) => g || {});
    loadGithubInfo()
      .then((repos) => { if (!cancelled) setGithub(repos); })
      .catch(() => { if (!cancelled) setGithub(null); });
    return () => { cancelled = true; };
  }, [repoKey]);

  return (
    <>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <Topbar title="Loyihalar" subtitle="Faol va yakunlangan loyihalar" setActive={setActive} />

        <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18, paddingRight: 4 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <FilterPills value={filter} onChange={setFilter} options={PROJECT_FILTERS} />
            {isAdmin && <IconButton icon={Plus} label="Yangi loyiha" onClick={() => setEditing(null)} />}
          </div>

          {error && (
            <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5, background: "rgba(197,106,92,0.08)", padding: "10px 14px", borderRadius: 12 }}>
              <AlertCircle size={15} style={{ flexShrink: 0 }} /> {error}
            </div>
          )}

          {loading && projects.length === 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.sub, fontSize: 13, padding: "20px 0" }}>
              <Loader2 size={16} className="aethion-spin" /> Yuklanmoqda...
            </div>
          ) : items.length === 0 ? (
            !error && <div style={{ color: C.sub, fontSize: 13, padding: "20px 0" }}>{projects.length === 0 ? "Hali loyiha yo'q." : "Bu holatda loyiha yo'q."}</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 16 }}>
              {items.map((p) => <ProjectCard key={p.id} p={p} github={github && github[p.repo]} onEdit={isAdmin ? setEditing : undefined} />)}
            </div>
          )}
        </div>
      </div>

      <div className="aethion-scroll" style={{ width: 316, flexShrink: 0, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
        <ProjectsRail projects={projects} />
      </div>

      {editing !== undefined && (
        <ProjectModal
          project={editing}
          onClose={() => setEditing(undefined)}
          onChanged={() => { setEditing(undefined); reload(); }}
        />
      )}
    </>
  );
}

/* ---------- View: Vazifalar (Tasks kanban) ---------- */
function TasksView({ setActive }) {
  const columns = ["Jarayonda", "To'siqda", "Tekshiruvda", "Bajarildi"];
  return (
    <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
      <Topbar title="Vazifalar" subtitle="Barcha vazifalar holati" setActive={setActive} />
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 16, alignItems: "stretch" }}>
        {columns.map(col => {
          const items = ALL_TASKS.filter(t => t.status === col);
          const s = STATUS_STYLE[col];
          return (
            <div key={col} style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 4px", flexShrink: 0 }}>
                <span style={{ width: 8, height: 8, borderRadius: 8, background: s.dot }} />
                <span style={{ color: C.ink, fontWeight: 700, fontSize: 13.5 }}>{col}</span>
                <span style={{ color: C.sub, fontSize: 12, marginLeft: "auto" }}>{items.length}</span>
              </div>
              <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 10, paddingRight: 4, paddingBottom: 4 }}>
                {items.map((t, i) => (
                  <div key={i} style={{ background: C.card, borderRadius: 18, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, flexShrink: 0 }}>
                    <span style={{ alignSelf: "flex-start", background: C.soft, color: C.ink, fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, border: `1px solid ${C.line}` }}>{t.project}</span>
                    <div style={{ color: C.ink, fontWeight: 700, fontSize: 13 }}>{t.task}</div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                        <Avatar name={t.name} size={24} />
                        <span style={{ color: C.sub, fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name.split(" ")[0]}</span>
                      </div>
                      <span style={{ color: C.ink, fontWeight: 700, fontSize: 11.5, flexShrink: 0 }}>{t.amount}</span>
                    </div>
                    <div style={{ color: C.sub, fontSize: 10.5 }}>{t.date}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- View: Samaradorlik (Performance) ---------- */
function PerformanceView({ setActive }) {
  const top3 = PERFORMANCE.slice(0, 3);
  const totalCompleted = PERFORMANCE.reduce((s, p) => s + p.completed, 0);
  const avgOnTime = Math.round(PERFORMANCE.reduce((s, p) => s + p.onTime, 0) / PERFORMANCE.length);
  const maxCompleted = Math.max(...PERFORMANCE.map(p => p.completed));
  return (
    <>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <Topbar title="Samaradorlik" subtitle="Jamoa samaradorlik ko'rsatkichlari" setActive={setActive} />

        <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18, paddingRight: 4 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <StatCard tint={C.sage} ink={C.sageInk} icon={CheckCircle2}
              label="Bajarilgan vazifalar" value={String(totalCompleted)} delta="+12%"
              spark={[40, 44, 48, 50, 55, 60, totalCompleted]} />
            <StatCard tint={C.butter} ink={C.butterInk} icon={Target}
              label="Muddatida bajarish" value={`${avgOnTime}%`} delta="+3%"
              spark={[80, 82, 85, 84, 87, 88, avgOnTime]} />
            <StatCard tint={C.blue} ink={C.blueInk} icon={Clock}
              label="O'rtacha bajarish vaqti" value="2.4 kun" delta="-8%"
              spark={[3.2, 3, 2.9, 2.7, 2.6, 2.5, 2.4]} />
          </div>

          <div style={{ background: C.card, borderRadius: 24, padding: "22px 24px 18px" }}>
            <div style={{ color: C.ink, fontWeight: 800, fontSize: 17, marginBottom: 16 }}>Xodimlar bo'yicha samaradorlik</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {PERFORMANCE.map((p, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <Avatar name={p.name} size={34} />
                  <div style={{ width: 150, flexShrink: 0 }}>
                    <div style={{ color: C.ink, fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                    <div style={{ color: C.sub, fontSize: 11 }}>{p.onTime}% muddatida</div>
                  </div>
                  <div style={{ flex: 1, height: 8, borderRadius: 8, background: C.track, overflow: "hidden" }}>
                    <div style={{ width: `${(p.completed / maxCompleted) * 100}%`, height: "100%", borderRadius: 8, background: C.barFill }} />
                  </div>
                  <span style={{ color: C.ink, fontWeight: 700, fontSize: 13, width: 28, textAlign: "right" }}>{p.completed}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="aethion-scroll" style={{ width: 316, flexShrink: 0, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ background: C.card, borderRadius: 24, padding: "20px 20px 16px" }}>
          <div style={{ color: C.sub, fontSize: 13, fontWeight: 500 }}>Haftalik trend</div>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 24, marginTop: 2 }}>+18,4%</div>
          <div style={{ marginTop: 10 }}><Spark color={C.sageInk} points={[30, 34, 32, 38, 42, 45, 48]} /></div>
        </div>
        <div style={{ background: C.card, borderRadius: 24, padding: "20px 20px 12px" }}>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 12 }}>Top ijrochilar</div>
          {top3.map((p, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0" }}>
              <div style={{
                width: 24, height: 24, borderRadius: 24, flexShrink: 0,
                background: i === 0 ? C.butter : i === 1 ? C.track : "#EAC6C0",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Star size={12} color={i === 0 ? C.butterInk : C.ink} fill={i === 0 ? C.butterInk : "none"} />
              </div>
              <Avatar name={p.name} size={30} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: C.ink, fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                <div style={{ color: C.sub, fontSize: 11 }}>{p.completed} vazifa</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------- View: Moliya (Finance) ---------- */
function TransactionRow({ t }) {
  const positive = t.type === "in";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px" }}>
      <div style={{
        width: 38, height: 38, borderRadius: 38, flexShrink: 0,
        background: positive ? "rgba(110,154,62,0.12)" : "rgba(197,106,92,0.12)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {positive ? <ArrowUpRight size={16} color={C.pos} /> : <TrendingDown size={16} color={C.neg} />}
      </div>
      <div style={{ flex: 1.6, minWidth: 0 }}>
        <div style={{ color: C.ink, fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
        <div style={{ color: C.sub, fontSize: 11.5, marginTop: 1 }}>{t.date}</div>
      </div>
      <span style={{ flex: 0.7, fontWeight: 600, fontSize: 12, color: t.status === "To'landi" ? C.pos : "#8E6E12" }}>{t.status}</span>
      <span style={{ flex: 0.6, textAlign: "right", fontWeight: 800, fontSize: 13.5, color: positive ? C.pos : C.neg }}>{t.amount}</span>
    </div>
  );
}

function FinanceView({ setActive }) {
  const income = TRANSACTIONS.filter(t => t.type === "in").reduce((s, t) => s + parseFloat(t.amount.replace(/[^0-9.]/g, "")), 0);
  const expense = TRANSACTIONS.filter(t => t.type === "out").reduce((s, t) => s + parseFloat(t.amount.replace(/[^0-9.]/g, "")), 0);
  const balance = 8200 + income - expense;
  return (
    <>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <Topbar title="Moliya" subtitle="Balans va tranzaksiyalar" setActive={setActive} />

        <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18, paddingRight: 4 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <StatCard tint={C.peri} ink="#3F3A85" icon={Wallet}
              label="Joriy balans" value={`$${balance.toLocaleString()}`} delta="+6%"
              spark={[7.6, 7.8, 7.7, 7.9, 8.0, 8.1, balance / 1000]} />
            <StatCard tint={C.sage} ink={C.sageInk} icon={ArrowUpRight}
              label="Kirim (bu oy)" value={`$${income.toLocaleString()}`} delta="+18%"
              spark={[1.8, 2.0, 2.1, 2.3, 2.4, 2.5, income / 1000]} />
            <StatCard tint={C.butter} ink={C.butterInk} icon={TrendingDown}
              label="Chiqim (bu oy)" value={`$${expense.toLocaleString()}`} delta="-4%"
              spark={[1.2, 1.1, 1.15, 1.0, 1.05, 1.0, expense / 1000]} />
          </div>

          <div style={{ background: C.card, borderRadius: 24, padding: "22px 8px 10px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px 16px" }}>
              <div style={{ color: C.ink, fontWeight: 800, fontSize: 18 }}>So'nggi tranzaksiyalar</div>
              <button style={{ border: "none", background: "transparent", color: C.sub, fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>Barchasini ko'rish</button>
            </div>
            {TRANSACTIONS.map((t, i) => <TransactionRow key={i} t={t} />)}
          </div>
        </div>
      </div>

      <div className="aethion-scroll" style={{ width: 316, flexShrink: 0, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{
          background: C.peri, borderRadius: 22, padding: "20px",
          display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 140,
        }}>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: 17 }}>Balansni yechib olish</div>
            <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 12.5, marginTop: 6, lineHeight: 1.5 }}>
              Bankka o'tkazma 1-2 ish kunida amalga oshiriladi
            </div>
          </div>
          <button style={{
            background: "#fff", color: "#4A44A6", border: "none", borderRadius: 12,
            padding: "10px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: 14,
          }}>
            So'rov yuborish <ArrowUpRight size={15} strokeWidth={2.5} />
          </button>
        </div>
        <DonutCard title="Xarajatlar" subtitle="Loyihalar bo'yicha, shu oy" data={FIN_DIST} centerLabel="Jami" centerValue={`$${expense.toLocaleString()}`} />
      </div>
    </>
  );
}

/* ---------- View: Xabarlar (Messages) ---------- */
function clockText(isoString) {
  const d = new Date(isoString);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function dayText(isoString) {
  const days = daysAgo(isoString);
  if (days <= 0) return "Bugun";
  if (days === 1) return "Kecha";
  const d = new Date(isoString);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function ConversationRow({ peer, conv, selected, onClick }) {
  const last = conv && (daysAgo(conv.last_at) <= 0 ? clockText(conv.last_at) : dayText(conv.last_at));
  return (
    <button onClick={onClick} aria-current={selected} style={{
      display: "flex", alignItems: "center", gap: 10, padding: "10px 10px", borderRadius: 14, border: "none", cursor: "pointer", textAlign: "left",
      background: selected ? C.soft : "transparent", fontFamily: FONT, flexShrink: 0,
    }}>
      <Avatar name={peer.full_name} size={36} src={peer.avatar_url} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ color: C.ink, fontWeight: 700, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{peer.full_name}</span>
          {last && <span style={{ color: C.sub, fontSize: 10.5, flexShrink: 0 }}>{last}</span>}
        </div>
        <div style={{ color: C.sub, fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 1 }}>
          {conv ? `${conv.last_from_me ? "Siz: " : ""}${conv.last_body}` : peer.position || "Hali yozishma yo'q"}
        </div>
      </div>
      {conv?.unread > 0 && (
        <span aria-label={`${conv.unread} ta o'qilmagan`} style={{ background: C.peri, color: "#fff", fontSize: 10.5, fontWeight: 700, minWidth: 18, height: 18, padding: "0 5px", borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{conv.unread}</span>
      )}
    </button>
  );
}

// Adds a freshly loaded newest page to what is already shown. If more than a
// whole page arrived while offline the two don't meet, so start over from the
// page instead of leaving a silent gap.
function mergeThread(thread, page) {
  const full = page.length === THREAD_PAGE;
  if (!thread) return { messages: page, hasOlder: full };
  const fresh = new Set(page.map((m) => m.id));
  const kept = thread.messages.filter((m) => !fresh.has(m.id));
  const pending = kept.filter((m) => m.pending);
  if (full && kept.length === thread.messages.length) return { messages: [...page, ...pending], hasOlder: true };
  return { messages: [...kept.filter((m) => !m.pending), ...page, ...pending], hasOlder: thread.hasOlder };
}

// Mounted with key={peer.id}, so each conversation has its own state.
function Thread({ peer }) {
  const { userId, version, refresh } = useContext(MessagesContext);
  const [thread, setThread] = useState(null); // { messages, hasOlder }, null = first load
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const atBottom = useRef(true);
  const heightBeforeOlder = useRef(null);

  const messages = thread?.messages;
  const changeMessages = (fn) => setThread((t) => ({ ...t, messages: fn(t.messages) }));

  useEffect(() => {
    let cancelled = false;
    loadThread(userId, peer.id)
      .then((page) => {
        if (cancelled) return;
        setError("");
        setThread((t) => mergeThread(t, page));
        // A hidden tab hasn't been read; becoming visible bumps `version`.
        if (document.visibilityState === "visible" && page.some((m) => m.sender_id === peer.id && !m.read_at)) {
          markMessagesRead(peer.id).then(refresh).catch(() => {});
        }
      })
      .catch(() => { if (!cancelled) setError("Xabarlarni yuklab bo'lmadi"); });
    return () => { cancelled = true; };
  }, [version]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (heightBeforeOlder.current !== null) {
      el.scrollTop += el.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    } else if (atBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const showOlder = async () => {
    setLoadingOlder(true);
    try {
      const page = await loadThread(userId, peer.id, messages[0].created_at);
      heightBeforeOlder.current = scrollRef.current.scrollHeight;
      setThread((t) => ({ messages: [...page, ...t.messages], hasOlder: page.length === THREAD_PAGE }));
    } catch {
      setError("Oldingi xabarlarni yuklab bo'lmadi");
    } finally {
      setLoadingOlder(false);
    }
  };

  const send = async () => {
    const body = text.trim();
    if (!body || !messages) return;
    const id = crypto.randomUUID();
    atBottom.current = true;
    changeMessages((shown) => [...shown, { id, sender_id: userId, body, created_at: new Date().toISOString(), pending: true }]);
    setText("");
    setError("");
    try {
      const saved = await sendMessage({ id, recipientId: peer.id, body });
      changeMessages((shown) => shown.map((m) => (m.id === id ? saved : m)));
      refresh();
    } catch {
      changeMessages((shown) => shown.filter((m) => m.id !== id || !m.pending));
      setText((current) => current || body);
      setError("Xabar yuborilmadi, qayta urinib ko'ring");
    }
  };

  const suspended = peer.status === "suspended";

  return (
    <div style={{ flex: 1, minWidth: 0, minHeight: 0, background: C.card, borderRadius: 24, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "18px 20px", borderBottom: `1px solid ${C.line}`, flexShrink: 0 }}>
        <Avatar name={peer.full_name} size={38} src={peer.avatar_url} />
        <div style={{ minWidth: 0 }}>
          <div style={{ color: C.ink, fontWeight: 700, fontSize: 14 }}>{peer.full_name}</div>
          <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600 }}>{peer.position || ROLE_LABEL[peer.role]}</div>
        </div>
      </div>

      <div
        ref={scrollRef} className="aethion-scroll" role="log" aria-label={`${peer.full_name} bilan yozishma`}
        onScroll={(e) => { const el = e.currentTarget; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}
        style={{ flex: 1, minHeight: 0, padding: "20px 24px", display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }}
      >
        {!thread && !error && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.sub, fontSize: 13 }}>
            <Loader2 size={16} className="aethion-spin" /> Yuklanmoqda...
          </div>
        )}
        {messages?.length === 0 && <div style={{ color: C.sub, fontSize: 13, margin: "auto" }}>Hali yozishma yo'q. Birinchi xabarni yozing.</div>}
        {thread?.hasOlder && (
          <button onClick={showOlder} disabled={loadingOlder} style={{ alignSelf: "center", border: `1px solid ${C.line}`, background: "transparent", color: C.sub, borderRadius: 12, padding: "7px 14px", fontWeight: 600, fontSize: 12, cursor: "pointer", flexShrink: 0 }}>
            {loadingOlder ? "Yuklanmoqda..." : "Oldingi xabarlar"}
          </button>
        )}
        {messages?.map((m, i) => {
          const mine = m.sender_id === userId;
          const day = dayText(m.created_at);
          return (
            <React.Fragment key={m.id}>
              {(i === 0 || dayText(messages[i - 1].created_at) !== day) && (
                <div style={{ alignSelf: "center", color: C.sub, fontSize: 11, fontWeight: 600, flexShrink: 0 }}>{day}</div>
              )}
              <div style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start", flexShrink: 0 }}>
                <div style={{
                  maxWidth: "64%", padding: "10px 14px", borderRadius: 16,
                  background: mine ? C.ink : C.soft, color: mine ? "#fff" : C.ink,
                  fontSize: 13, lineHeight: 1.5, opacity: m.pending ? 0.6 : 1,
                  whiteSpace: "pre-wrap", overflowWrap: "anywhere",
                }}>
                  {m.body}
                  <div style={{ fontSize: 10, marginTop: 4, opacity: 0.6 }}>{m.pending ? "Yuborilmoqda..." : clockText(m.created_at)}</div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {error && (
        <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5, padding: "0 24px 10px", flexShrink: 0 }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} /> {error}
        </div>
      )}

      {suspended ? (
        <div style={{ padding: "18px 24px", borderTop: `1px solid ${C.line}`, color: C.sub, fontSize: 12.5, flexShrink: 0 }}>Bu xodim to'xtatilgan, unga yozib bo'lmaydi.</div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: "flex", alignItems: "flex-end", gap: 10, padding: "14px 20px", borderTop: `1px solid ${C.line}`, flexShrink: 0 }}>
          <textarea
            rows={1} maxLength={4000} autoFocus value={text} aria-label="Xabar matni" placeholder="Xabar yozing..."
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              send();
            }}
            style={{
              flex: 1, background: C.soft, borderRadius: 14, border: "none", outline: "none", padding: "11px 16px", minHeight: 42, maxHeight: 140,
              color: C.ink, fontSize: 13, lineHeight: 1.5, fontFamily: FONT, resize: "none", fieldSizing: "content",
            }}
          />
          <button type="submit" aria-label="Yuborish" disabled={!text.trim() || !messages} style={{ width: 42, height: 42, borderRadius: 14, background: C.ink, border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, opacity: text.trim() ? 1 : 0.5 }}>
            <Send size={16} color="#fff" />
          </button>
        </form>
      )}
    </div>
  );
}

function MessagesView({ setActive }) {
  const { userId, conversations, live, error } = useContext(MessagesContext);
  const [employees, setEmployees] = useState(null); // null = loading
  const [employeesError, setEmployeesError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    listEmployees().then(setEmployees).catch(() => setEmployeesError("Xodimlar ro'yxatini yuklab bo'lmadi"));
  }, []);

  const convOf = Object.fromEntries(conversations.map((c) => [c.peer_id, c]));
  // Latest conversation first, then colleagues you haven't written to, by name.
  const peers = (employees || [])
    .filter((e) => e.id !== userId && (e.status !== "suspended" || convOf[e.id]))
    .sort((a, b) => (convOf[b.id]?.last_at || "").localeCompare(convOf[a.id]?.last_at || "") || a.full_name.localeCompare(b.full_name));
  const selected = peers.find((p) => p.id === selectedId);
  const problem = employeesError || error || (!live && "Jonli ulanish uzildi, qayta ulanmoqda. Yangi xabarlar biroz kechikishi mumkin.");

  return (
    <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
      <Topbar title="Xabarlar" subtitle="Suhbatlar" setActive={setActive} />
      {problem && (
        <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5, background: "rgba(197,106,92,0.08)", padding: "10px 14px", borderRadius: 12 }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} /> {problem}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 16 }}>
        <div className="aethion-scroll" style={{ width: 300, flexShrink: 0, minHeight: 0, background: C.card, borderRadius: 24, padding: "14px 10px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto", overflowX: "hidden" }}>
          {employees === null && !employeesError && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.sub, fontSize: 13, padding: 10 }}>
              <Loader2 size={16} className="aethion-spin" /> Yuklanmoqda...
            </div>
          )}
          {employees && peers.length === 0 && <div style={{ color: C.sub, fontSize: 12.5, padding: 10 }}>Hali boshqa xodim yo'q. Jamoa sahifasidan taklif qiling.</div>}
          {peers.map((p) => <ConversationRow key={p.id} peer={p} conv={convOf[p.id]} selected={p.id === selectedId} onClick={() => setSelectedId(p.id)} />)}
        </div>

        {selected ? <Thread key={selected.id} peer={selected} /> : (
          <div style={{ flex: 1, minWidth: 0, background: C.card, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", color: C.sub, fontSize: 13 }}>
            Yozishish uchun chapdan xodimni tanlang
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- View: Buyurtmalar (Orders from the landing page) ---------- */
// Keys are the order_status enum in 0006_orders.sql.
const ORDER_STATUS = {
  new:       { label: "Yangi",        bg: C.butter,  ink: C.butterInk },
  contacted: { label: "Bog'lanildi",  bg: C.blue,    ink: C.blueInk },
  agreed:    { label: "Kelishildi",   bg: C.sage,    ink: C.sageInk },
  rejected:  { label: "Rad etildi",   bg: C.track,   ink: C.sub },
};
const ORDER_FILTERS = ["Barchasi", ...Object.values(ORDER_STATUS).map((s) => s.label)];

// The landing sends these exact values. One missing here is shown as it came.
const ORDER_SERVICE_LABEL = {
  "Web platform or SaaS": "Veb-platforma yoki SaaS",
  "Mobile application": "Mobil ilova",
  "AI and automation": "AI va avtomatlashtirish",
  "Marketplace integration": "Marketpleys integratsiyasi",
  "Product design or prototype": "Dizayn yoki prototip",
  "Other / Help me decide": "Boshqa / maslahat kerak",
};
const serviceText = (service) => ORDER_SERVICE_LABEL[service] || service;

function contactHref(contact) {
  return contact.includes("@")
    ? `mailto:${encodeURIComponent(contact).replace("%40", "@")}`
    : `tel:${contact.replace(/[^\d+]/g, "")}`;
}

function OrderStatusTag({ status }) {
  const s = ORDER_STATUS[status];
  return <span style={{ background: s.bg, color: s.ink, fontSize: 10.5, fontWeight: 700, padding: "3px 9px", borderRadius: 20, whiteSpace: "nowrap", flexShrink: 0 }}>{s.label}</span>;
}

function OrderRow({ order, selected, onClick }) {
  return (
    <button onClick={onClick} aria-current={selected} style={{
      display: "block", width: "100%", padding: "12px 12px", borderRadius: 14, border: "none", cursor: "pointer", textAlign: "left",
      background: selected ? C.soft : "transparent", fontFamily: FONT, flexShrink: 0,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ color: C.ink, fontWeight: 700, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{order.name}</span>
        <OrderStatusTag status={order.status} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, color: C.sub, fontSize: 11.5, marginTop: 4 }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{serviceText(order.service)}</span>
        <span style={{ flexShrink: 0 }}>{daysAgo(order.created_at) <= 0 ? clockText(order.created_at) : dayText(order.created_at)}</span>
      </div>
    </button>
  );
}

// Mounted with key={order.id}. `draft` is the unsaved note, undefined when the
// saved one is shown; the page keeps it so that opening another order doesn't
// lose it.
function OrderDetail({ order, employees, draft, setDraft }) {
  const { reload } = useContext(OrdersContext);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const note = draft ?? order.note ?? "";
  const noteChanged = note.trim() !== (order.note ?? "");
  // Only they can open this page. Someone assigned earlier stays selectable.
  const assignees = employees.filter((e) => (e.role !== "employee" && e.status !== "suspended") || e.id === order.assignee_id);

  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
      await reload();
    } catch (err) {
      setError(`Amal bajarilmadi: ${err.message}`);
      return false;
    } finally {
      setBusy(false);
    }
    return true;
  };

  const saveNote = async () => {
    if (await run(() => updateOrder(order.id, { note: note.trim() || null }))) setDraft(undefined);
  };

  return (
    <div className="aethion-scroll" style={{ flex: 1, minWidth: 0, background: C.card, borderRadius: 24, padding: "22px 24px", overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 14 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 18, overflowWrap: "anywhere" }}>{order.name}</div>
          <div style={{ color: C.sub, fontSize: 12, marginTop: 3 }}>{order.reference} · {dayText(order.created_at)}, {clockText(order.created_at)}</div>
        </div>
        <a href={contactHref(order.contact)} style={{ display: "flex", alignItems: "center", gap: 8, background: C.ink, color: "#fff", borderRadius: 12, padding: "10px 16px", fontWeight: 700, fontSize: 12.5, textDecoration: "none", overflowWrap: "anywhere" }}>
          {order.contact.includes("@") ? <Mail size={14} style={{ flexShrink: 0 }} /> : <Phone size={14} style={{ flexShrink: 0 }} />} {order.contact}
        </a>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
        {[["Xizmat", serviceText(order.service)], ["Budjet", order.budget], ["Muddat", order.deadline]].map(([label, value]) => (
          <div key={label} style={{ background: C.soft, borderRadius: 14, padding: "11px 14px" }}>
            <div style={{ color: C.sub, fontSize: 11, fontWeight: 600 }}>{label}</div>
            <div style={{ color: value ? C.ink : C.sub, fontSize: 13, fontWeight: 600, marginTop: 3, overflowWrap: "anywhere" }}>{value || "Ko'rsatilmagan"}</div>
          </div>
        ))}
      </div>

      <div>
        <div style={PROJECT_FIELD_LABEL}>Loyiha tavsifi</div>
        <div style={{ color: C.ink, fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{order.brief}</div>
      </div>

      <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 18, display: "flex", flexDirection: "column", gap: 14 }}>
        <div role="group" aria-label="Holat">
          <span style={PROJECT_FIELD_LABEL}>Holat</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(ORDER_STATUS).map(([value, s]) => {
              const on = value === order.status;
              return (
                <button key={value} type="button" aria-pressed={on} disabled={busy} onClick={() => !on && run(() => updateOrder(order.id, { status: value }))} style={{
                  border: `1px solid ${on ? "transparent" : C.line}`, background: on ? s.bg : C.soft, color: on ? s.ink : C.sub,
                  borderRadius: 20, padding: "8px 15px", fontFamily: FONT, fontSize: 12.5, fontWeight: 700, cursor: busy || on ? "default" : "pointer",
                }}>{s.label}</button>
              );
            })}
          </div>
        </div>

        <label style={{ maxWidth: 320 }}>
          <span style={PROJECT_FIELD_LABEL}>Mas'ul</span>
          <select value={order.assignee_id ?? ""} disabled={busy} onChange={(e) => { const id = e.target.value || null; run(() => updateOrder(order.id, { assignee_id: id })); }} style={PROJECT_FIELD}>
            <option value="">Belgilanmagan</option>
            {assignees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </label>

        <div>
          <label>
            <span style={PROJECT_FIELD_LABEL}>Izoh (mijozga ko'rinmaydi)</span>
            <textarea rows={3} maxLength={2000} value={note} onChange={(e) => setDraft(e.target.value)} placeholder="Suhbat natijasi, kelishilgan narx, keyingi qadam" style={{ ...PROJECT_FIELD, resize: "vertical", display: "block" }} />
          </label>
          {noteChanged && (
            <button type="button" disabled={busy} onClick={saveNote} style={{
              marginTop: 8, background: C.ink, color: "#fff", border: "none", borderRadius: 12, padding: "10px 16px", fontWeight: 700, fontSize: 12.5, cursor: busy ? "default" : "pointer", opacity: busy ? 0.7 : 1,
            }}>Izohni saqlash</button>
          )}
        </div>

        {error && (
          <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5 }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} /> {error}
          </div>
        )}

        <button type="button" disabled={busy} onClick={() => (confirmDelete ? run(() => deleteOrder(order.id)) : setConfirmDelete(true))} style={{
          alignSelf: "flex-start", border: "none", borderRadius: 12, padding: confirmDelete ? "10px 16px" : "10px 0", fontWeight: 700, fontSize: 12.5, cursor: busy ? "default" : "pointer",
          background: confirmDelete ? C.neg : "transparent", color: confirmDelete ? "#fff" : C.neg,
        }}>
          {confirmDelete ? "Butunlay o'chirilsinmi? Qaytarib bo'lmaydi" : "Buyurtmani o'chirish"}
        </button>
      </div>
    </div>
  );
}

function OrdersView({ setActive }) {
  const { orders, live, error } = useContext(OrdersContext);
  const [employees, setEmployees] = useState([]);
  const [employeesError, setEmployeesError] = useState("");
  const [filter, setFilter] = useState("Barchasi");
  const [selectedId, setSelectedId] = useState(null);
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    listEmployees().then(setEmployees).catch(() => setEmployeesError("Xodimlar ro'yxatini yuklab bo'lmadi"));
  }, []);

  const all = orders || [];
  const items = filter === "Barchasi" ? all : all.filter((o) => ORDER_STATUS[o.status].label === filter);
  // From the full list: changing the status must not close the open order.
  const selected = all.find((o) => o.id === selectedId);
  const problem = error || employeesError || (!live && "Jonli ulanish uzildi, qayta ulanmoqda. Yangi buyurtmalar biroz kechikishi mumkin.");

  return (
    <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
      <Topbar title="Buyurtmalar" subtitle="Saytdan kelgan arizalar" setActive={setActive} />
      <FilterPills value={filter} onChange={setFilter} options={ORDER_FILTERS} />
      {problem && (
        <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5, background: "rgba(197,106,92,0.08)", padding: "10px 14px", borderRadius: 12 }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} /> {problem}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 16 }}>
        <div className="aethion-scroll" style={{ width: "36%", maxWidth: 340, flexShrink: 0, minHeight: 0, background: C.card, borderRadius: 24, padding: "14px 10px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto", overflowX: "hidden" }}>
          {orders === null && !error && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.sub, fontSize: 13, padding: 10 }}>
              <Loader2 size={16} className="aethion-spin" /> Yuklanmoqda...
            </div>
          )}
          {orders && items.length === 0 && (
            <div style={{ color: C.sub, fontSize: 12.5, padding: 10 }}>{all.length === 0 ? "Hali buyurtma yo'q. Saytdagi forma to'ldirilsa, shu yerda chiqadi." : "Bu holatda buyurtma yo'q."}</div>
          )}
          {items.map((o) => <OrderRow key={o.id} order={o} selected={o.id === selectedId} onClick={() => setSelectedId(o.id)} />)}
          {all.length === ORDERS_LIMIT && <div style={{ color: C.sub, fontSize: 11.5, padding: 10 }}>Eng so'nggi {ORDERS_LIMIT} ta buyurtma ko'rsatilgan</div>}
        </div>

        {selected ? (
          <OrderDetail key={selected.id} order={selected} employees={employees} draft={drafts[selected.id]} setDraft={(text) => setDrafts((d) => ({ ...d, [selected.id]: text }))} />
        ) : (
          <div style={{ flex: 1, minWidth: 0, background: C.card, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", color: C.sub, fontSize: 13 }}>
            Ko'rish uchun chapdan buyurtmani tanlang
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- View: Sozlamalar (Settings) ---------- */
function ChangePasswordForm({ onDone, onCancel }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) {
      setError("Parol kamida 8 belgidan iborat bo'lishi kerak");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Parollar mos kelmadi");
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      onDone();
    } catch (err) {
      setError(err.message || "Parol o'zgartirilmadi");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle = {
    width: "100%", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 12,
    padding: "10px 40px 10px 14px", fontSize: 13, color: C.ink, fontFamily: FONT, boxSizing: "border-box",
  };

  // One switch for both fields, so the two entries can be compared.
  const eyeButton = (
    <button
      type="button" onClick={() => setShowPassword((v) => !v)}
      aria-label={showPassword ? "Parolni yashirish" : "Parolni ko'rsatish"}
      style={{
        position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
        border: "none", background: "transparent", cursor: "pointer", color: C.sub,
        padding: 4, display: "flex", alignItems: "center",
      }}
    >
      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10, padding: "12px 0" }}>
      <div style={{ position: "relative" }}>
        <input type={showPassword ? "text" : "password"} required placeholder="Yangi parol" value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)} style={fieldStyle} />
        {eyeButton}
      </div>
      <div style={{ position: "relative" }}>
        <input type={showPassword ? "text" : "password"} required placeholder="Parolni takrorlang" value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)} style={fieldStyle} />
        {eyeButton}
      </div>
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12 }}>
          <AlertCircle size={14} /> {error}
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit" disabled={submitting} style={{
          display: "flex", alignItems: "center", gap: 6, border: "none", background: C.ink, color: "#fff",
          borderRadius: 12, padding: "9px 14px", fontWeight: 600, fontSize: 12.5, cursor: submitting ? "default" : "pointer",
          opacity: submitting ? 0.7 : 1,
        }}>
          {submitting && <Loader2 size={13} className="aethion-spin" />} Saqlash
        </button>
        <button type="button" onClick={onCancel} style={{
          border: `1px solid ${C.line}`, background: "transparent", color: C.sub,
          borderRadius: 12, padding: "9px 14px", fontWeight: 600, fontSize: 12.5, cursor: "pointer",
        }}>
          Bekor qilish
        </button>
      </div>
    </form>
  );
}

function AvatarUpload({ profile, onUploaded }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file later
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      await uploadAvatar(profile.id, file);
      onUploaded();
    } catch (err) {
      setError(err.message || "Rasm yuklanmadi");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <Avatar name={profile?.full_name || "?"} size={56} src={profile?.avatar_url} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        title="Rasm yuklash"
        style={{
          position: "absolute", bottom: -2, right: -2, width: 22, height: 22, borderRadius: 22,
          background: C.ink, border: `2px solid ${C.card}`, display: "flex", alignItems: "center",
          justifyContent: "center", cursor: uploading ? "default" : "pointer", padding: 0,
        }}
      >
        {uploading ? <Loader2 size={11} color="#fff" className="aethion-spin" /> : <Camera size={11} color="#fff" />}
      </button>
      <input
        ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleChange} style={{ display: "none" }}
      />
      {error && (
        <div style={{ position: "absolute", top: "100%", left: 0, marginTop: 6, whiteSpace: "nowrap", color: C.neg, fontSize: 11, zIndex: 1 }}>
          {error}
        </div>
      )}
    </div>
  );
}

function ProfileEditForm({ profile, onSaved, onCancel }) {
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [position, setPosition] = useState(profile?.position || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!fullName.trim()) {
      setError("To'liq ism bo'sh bo'lishi mumkin emas");
      return;
    }
    setSubmitting(true);
    try {
      await updateOwnProfile(profile.id, { fullName: fullName.trim(), position: position.trim(), phone: phone.trim() });
      onSaved();
    } catch (err) {
      setError(err.message || "Saqlanmadi");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle = {
    width: "100%", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 12,
    padding: "10px 14px", fontSize: 13, color: C.ink, fontFamily: FONT, boxSizing: "border-box",
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div>
        <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>To'liq ism</div>
        <input required value={fullName} onChange={(e) => setFullName(e.target.value)} style={fieldStyle} />
      </div>
      <div>
        <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>Lavozim</div>
        <input value={position} onChange={(e) => setPosition(e.target.value)} placeholder="—" style={fieldStyle} />
      </div>
      <Field label="Email" value={profile?.email || "—"} icon={Mail} />
      <div>
        <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>Telefon</div>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 123 45 67" style={fieldStyle} />
      </div>

      {error && (
        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12 }}>
          <AlertCircle size={14} /> {error}
        </div>
      )}

      <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8 }}>
        <button type="submit" disabled={submitting} style={{
          display: "flex", alignItems: "center", gap: 6, border: "none", background: C.ink, color: "#fff",
          borderRadius: 12, padding: "9px 14px", fontWeight: 600, fontSize: 12.5, cursor: submitting ? "default" : "pointer",
          opacity: submitting ? 0.7 : 1,
        }}>
          {submitting && <Loader2 size={13} className="aethion-spin" />} Saqlash
        </button>
        <button type="button" onClick={onCancel} style={{
          border: `1px solid ${C.line}`, background: "transparent", color: C.sub,
          borderRadius: 12, padding: "9px 14px", fontWeight: 600, fontSize: 12.5, cursor: "pointer",
        }}>
          Bekor qilish
        </button>
      </div>
    </form>
  );
}

function SettingsView({ profile, onProfileUpdated, setActive }) {
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const joinedDate = profile?.created_at ? formatDateTime(profile.created_at) : "—";

  return (
    <>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <Topbar title="Sozlamalar" subtitle="Profil va tizim sozlamalari" setActive={setActive} />

        <div className="aethion-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18, paddingRight: 4 }}>
          <div style={{ background: C.card, borderRadius: 24, padding: "22px 24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                {profile
                  ? <AvatarUpload profile={profile} onUploaded={() => onProfileUpdated?.()} />
                  : <Avatar name="?" size={56} />}
                <div>
                  <div style={{ color: C.ink, fontWeight: 800, fontSize: 17 }}>{profile?.full_name || "..."}</div>
                  <div style={{ color: C.sub, fontSize: 12.5, marginTop: 2 }}>
                    {(profile?.position || ROLE_LABEL[profile?.role]) ?? "..."} · Aethion Group
                  </div>
                </div>
              </div>
              {!editingProfile && profile && (
                <button onClick={() => setEditingProfile(true)} style={{ display: "flex", alignItems: "center", gap: 6, border: `1px solid ${C.line}`, background: "transparent", borderRadius: 12, padding: "9px 14px", color: C.ink, fontWeight: 600, fontSize: 12.5, cursor: "pointer", flexShrink: 0 }}>
                  <Pencil size={14} /> Tahrirlash
                </button>
              )}
            </div>

            {editingProfile ? (
              <ProfileEditForm
                profile={profile}
                onCancel={() => setEditingProfile(false)}
                onSaved={() => { setEditingProfile(false); onProfileUpdated?.(); }}
              />
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Field label="To'liq ism" value={profile?.full_name || "—"} icon={Users} />
                <Field label="Lavozim" value={profile?.position || "—"} icon={Building2} />
                <Field label="Email" value={profile?.email || "—"} icon={Mail} />
                <Field label="Telefon" value={profile?.phone || "—"} icon={Phone} />
              </div>
            )}
          </div>

          <div style={{ background: C.card, borderRadius: 24, padding: "22px 24px" }}>
            <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 4 }}>Bildirishnomalar</div>
            <SettingRow label="Email bildirishnomalar" desc="Yangi vazifa va xabarlar haqida email orqali xabar oling" control={<Toggle defaultOn />} />
            <SettingRow label="Push bildirishnomalar" desc="Brauzer orqali tezkor bildirishnomalar" control={<Toggle defaultOn />} />
            <SettingRow label="Haftalik hisobot" desc="Har dushanba ertalab jamoa hisobotini oling" control={<Toggle />} />
          </div>

          <div style={{ background: C.card, borderRadius: 24, padding: "22px 24px" }}>
            <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 4 }}>Xavfsizlik</div>
            <SettingRow label="Ikki bosqichli autentifikatsiya" desc="Hisobingizni qo'shimcha himoya bilan ta'minlang" control={<Toggle />} />
            <div style={{ padding: "14px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ color: C.ink, fontWeight: 600, fontSize: 13.5 }}>Parol</div>
                  <div style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
                    {passwordChanged ? "Hozirgina yangilandi" : "Xavfsizlik uchun vaqti-vaqti bilan yangilang"}
                  </div>
                </div>
                {!changingPassword && (
                  <button onClick={() => { setChangingPassword(true); setPasswordChanged(false); }} style={{ display: "flex", alignItems: "center", gap: 6, border: `1px solid ${C.line}`, background: "transparent", borderRadius: 12, padding: "9px 14px", color: C.ink, fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}>
                    <Lock size={14} /> Almashtirish
                  </button>
                )}
              </div>
              {changingPassword && (
                <ChangePasswordForm
                  onDone={() => { setChangingPassword(false); setPasswordChanged(true); }}
                  onCancel={() => setChangingPassword(false)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="aethion-scroll" style={{ width: 316, flexShrink: 0, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ background: C.card, borderRadius: 24, padding: "20px 20px" }}>
          <div style={{ color: C.ink, fontWeight: 800, fontSize: 16, marginBottom: 14 }}>Hisob ma'lumotlari</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.sub, fontSize: 12.5 }}>Rol</span>
              <span style={{ color: C.ink, fontWeight: 700, fontSize: 13 }}>{ROLE_LABEL[profile?.role] || "—"}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.sub, fontSize: 12.5 }}>Qo'shilgan sana</span>
              <span style={{ color: C.ink, fontWeight: 700, fontSize: 13 }}>{joinedDate}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Login ---------- */
const AUTH_THEME = {
  signin: {
    bg: "linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)",
    panelBg: "rgba(76,29,149,0.6)",
    accent: "#7C3AED",
  },
  signup: {
    bg: "linear-gradient(135deg, #FB923C 0%, #EA580C 100%)",
    panelBg: "rgba(154,52,18,0.6)",
    accent: "#EA580C",
  },
};

function AuthField({ label, type = "text", value, onChange, placeholder, toggle }) {
  return (
    <div>
      <div style={{ color: C.sub, fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ position: "relative" }}>
        <input
          type={type} required value={value} onChange={onChange} placeholder={placeholder}
          style={{
            width: "100%", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 12,
            padding: toggle ? "11px 40px 11px 14px" : "11px 14px", fontSize: 13.5, color: C.ink,
            fontFamily: FONT, boxSizing: "border-box",
          }}
        />
        {toggle}
      </div>
    </div>
  );
}

function LoginScreen() {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const theme = AUTH_THEME[mode];

  // Sign in
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Sign up (UI only — accounts are admin-provisioned, see invite-employee)
  const [suName, setSuName] = useState("");
  const [suEmail, setSuEmail] = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [suConfirm, setSuConfirm] = useState("");
  const [suShowPassword, setSuShowPassword] = useState(false);
  const [suNotice, setSuNotice] = useState("");

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setSuNotice("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      // onAuthChange (subscribed in App) picks up the new session — no
      // further action needed here.
    } catch (err) {
      console.error("Sign-in failed:", err); // TODO: remove once login is confirmed working
      setError("Email yoki parol noto'g'ri");
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = (e) => {
    e.preventDefault();
    if (suPassword !== suConfirm) {
      setSuNotice("error:Parollar mos kelmadi");
      return;
    }
    setSuNotice("info:Ro'yxatdan o'tish yopiq — Aethion Group xodimlari faqat admin taklifi orqali qo'shiladi. Iltimos, administratorga murojaat qiling.");
  };

  const noticeIsError = suNotice.startsWith("error:");
  const noticeText = suNotice.slice(suNotice.indexOf(":") + 1);

  return (
    <div style={{
      fontFamily: FONT, height: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center", padding: 20, boxSizing: "border-box",
      background: theme.bg, transition: "background 0.7s ease",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        html, body, #root { margin: 0; height: 100%; }
        .aethion-spin { animation: aethion-spin 0.8s linear infinite; }
        @keyframes aethion-spin { to { transform: rotate(360deg); } }
        .aethion-auth-stage { position: relative; width: 100%; max-width: 760px; height: 640px; max-height: 92vh; }
        .aethion-auth-card, .aethion-auth-panel {
          position: absolute; top: 0; bottom: 0; width: 50%;
          transition: left 0.6s cubic-bezier(0.65, 0, 0.35, 1);
          box-sizing: border-box;
        }
        @media (max-width: 640px) {
          .aethion-auth-stage { height: auto; }
          .aethion-auth-panel { display: none !important; }
          .aethion-auth-card { position: relative !important; left: 0 !important; width: 100% !important; }
        }
      `}</style>

      <div className="aethion-auth-stage">
        {/* colored CTA panel */}
        <div
          className="aethion-auth-panel"
          style={{
            left: mode === "signin" ? "50%" : "0%",
            zIndex: 1, borderRadius: 24, background: theme.panelBg,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: 18, padding: 32, backdropFilter: "blur(2px)",
          }}
        >
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 17, textAlign: "center" }}>
            {mode === "signin" ? "Hisobingiz yo'qmi?" : "Hisobingiz bormi?"}
          </div>
          <button
            type="button" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
            style={{
              background: "#fff", color: theme.accent, border: "none", borderRadius: 12,
              padding: "11px 24px", fontWeight: 700, fontSize: 13.5, cursor: "pointer",
            }}
          >
            {mode === "signin" ? "Ro'yxatdan o'tish" : "Kirish"}
          </button>
        </div>

        {/* white form card */}
        <div
          className="aethion-auth-card"
          style={{
            left: mode === "signin" ? "0%" : "50%",
            zIndex: 2, background: C.card, borderRadius: 24, padding: "32px 28px",
            boxShadow: "0 20px 50px rgba(20,20,25,0.25)", overflowY: "auto",
          }}
        >
          <div style={{ height: 40, marginBottom: 24 }}>
            <img src={logo} alt="Aethion Group" style={{ height: "100%", width: "auto", display: "block" }} />
          </div>

          {mode === "signin" ? (
            <>
              <div style={{ color: C.ink, fontWeight: 800, fontSize: 20, marginBottom: 4 }}>Xush kelibsiz</div>
              <div style={{ color: C.sub, fontSize: 13, marginBottom: 24 }}>Davom etish uchun tizimga kiring</div>

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <AuthField
                  label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="ism@aethion.uz"
                />
                <AuthField
                  label="Parol" type={showPassword ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
                  toggle={
                    <button
                      type="button" onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Parolni yashirish" : "Parolni ko'rsatish"}
                      style={{
                        position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                        border: "none", background: "transparent", cursor: "pointer", color: C.sub,
                        padding: 4, display: "flex", alignItems: "center",
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />

                {error && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.neg, fontSize: 12.5 }}>
                    <AlertCircle size={15} /> {error}
                  </div>
                )}

                <button type="submit" disabled={loading} style={{
                  marginTop: 6, background: C.ink, color: "#fff", border: "none", borderRadius: 12,
                  padding: "12px 16px", fontWeight: 700, fontSize: 13.5, cursor: loading ? "default" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: loading ? 0.7 : 1,
                }}>
                  {loading && <Loader2 size={15} className="aethion-spin" />}
                  Kirish
                </button>
              </form>
              <div style={{ color: C.sub, fontSize: 11.5, marginTop: 18, textAlign: "center", lineHeight: 1.5 }}>
                Hisobingiz yo'qmi? Admin sizni "Xodim qo'shish" orqali taklif qilishi kerak — taklifnoma emailingizga yuboriladi.
              </div>
            </>
          ) : (
            <>
              <div style={{ color: C.ink, fontWeight: 800, fontSize: 20, marginBottom: 4 }}>Ro'yxatdan o'tish</div>
              <div style={{ color: C.sub, fontSize: 13, marginBottom: 24 }}>Aethion Group jamoasiga qo'shiling</div>

              <form onSubmit={handleSignupSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <AuthField label="To'liq ism" value={suName} onChange={(e) => setSuName(e.target.value)} placeholder="Ism Familiya" />
                <AuthField label="Email" type="email" value={suEmail} onChange={(e) => setSuEmail(e.target.value)} placeholder="ism@aethion.uz" />
                <AuthField
                  label="Parol" type={suShowPassword ? "text" : "password"} value={suPassword}
                  onChange={(e) => setSuPassword(e.target.value)} placeholder="••••••••"
                  toggle={
                    <button
                      type="button" onClick={() => setSuShowPassword((v) => !v)}
                      aria-label={suShowPassword ? "Parolni yashirish" : "Parolni ko'rsatish"}
                      style={{
                        position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                        border: "none", background: "transparent", cursor: "pointer", color: C.sub,
                        padding: 4, display: "flex", alignItems: "center",
                      }}
                    >
                      {suShowPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
                <AuthField
                  label="Parolni tasdiqlang" type={suShowPassword ? "text" : "password"} value={suConfirm}
                  onChange={(e) => setSuConfirm(e.target.value)} placeholder="••••••••"
                />

                {suNotice && (
                  <div style={{
                    display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12.5, lineHeight: 1.5,
                    color: noticeIsError ? C.neg : C.blueInk,
                  }}>
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} /> {noticeText}
                  </div>
                )}

                <button type="submit" style={{
                  marginTop: 6, background: theme.accent, color: "#fff", border: "none", borderRadius: 12,
                  padding: "12px 16px", fontWeight: 700, fontSize: 13.5, cursor: "pointer",
                }}>
                  Ro'yxatdan o'tish
                </button>
              </form>
              <div style={{ color: C.sub, fontSize: 11.5, marginTop: 18, textAlign: "center", lineHeight: 1.5 }}>
                Hisobingiz bormi?{" "}
                <button type="button" onClick={() => switchMode("signin")} style={{
                  border: "none", background: "transparent", color: theme.accent, fontWeight: 700, cursor: "pointer", fontSize: 11.5,
                }}>Kirish</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Auth confirmed (brief checkmark after a successful sign-in) ---------- */
function AuthConfirmed() {
  return (
    <div style={{
      fontFamily: FONT, height: "100vh", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", gap: 22, background: "#0B0B0D",
    }}>
      <style>{`
        html, body, #root { margin: 0; height: 100%; }
        #aethion-mark-confirm {
          fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round;
          stroke-dasharray: 1000; stroke-dashoffset: 1000;
          animation: aethion-draw-confirm 1.8s ease forwards;
          filter: drop-shadow(0 0 10px rgba(255,255,255,0.85));
        }
        @keyframes aethion-draw-confirm { to { stroke-dashoffset: 0; } }
        .aethion-mark-confirm-dot { filter: drop-shadow(0 0 10px rgba(255,255,255,0.9)); }
        .aethion-confirm-label {
          opacity: 0; transform: translateY(6px); color: #fff; font-weight: 800; font-size: 17px;
          animation: aethion-confirm-label-in 0.4s ease 1.3s forwards;
        }
        @keyframes aethion-confirm-label-in { to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <svg viewBox="0 0 304 304" width="140" height="140">
        <path id="aethion-mark-confirm" d={AETHION_MARK_PATH} pathLength="1000" />
        <circle r="4" fill="#fff" className="aethion-mark-confirm-dot">
          <animateMotion dur="1.8s" repeatCount="1" fill="freeze">
            <mpath href="#aethion-mark-confirm" />
          </animateMotion>
        </circle>
      </svg>
      <div className="aethion-confirm-label">Aethionga xush kelibsiz</div>
    </div>
  );
}

/* ---------- Splash (auth check in flight) ---------- */
const AETHION_MARK_PATH = "M 130.500 0.628 C 104.641 4.506, 84.244 11.773, 67 23.252 C 23.952 51.909, 1.029 93.564, 1.006 143.178 C 0.987 183.751, 14.928 217.154, 44.269 246.840 C 67.389 270.231, 92.459 283.642, 127.120 291.161 C 141.127 294.199, 174.065 294.461, 189.500 291.657 C 240.904 282.319, 283.025 246.614, 299.811 198.151 L 303.500 187.500 303.798 152.755 L 304.096 118.010 300.070 105.967 C 284.516 59.446, 248.011 23.001, 201.980 8.037 C 184.028 2.202, 175.359 0.854, 153.500 0.501 C 142.500 0.324, 132.150 0.381, 130.500 0.628 M 139.624 18.580 C 129.795 21.712, 121.129 29.153, 113.360 41.129 C 98.047 64.734, 86.977 108.582, 87.011 145.494 C 87.029 164.822, 86.668 163.954, 98.600 173.371 C 109.621 182.070, 124.160 191.507, 135.479 197.309 C 141.125 200.203, 142.080 201.015, 140.479 201.557 C 139.391 201.925, 135.006 203.534, 130.735 205.131 C 121.420 208.616, 123.323 209.293, 101.500 194.745 C 82.557 182.118, 72.052 173.936, 61.220 163.368 C 56.509 158.772, 52.577 155.122, 52.481 155.256 C 46.181 164.112, 38.243 183.380, 37.342 192.002 C 35.569 208.967, 45.772 216.960, 72.901 219.859 C 76.805 220.276, 80 220.331, 80 219.981 C 80 219.631, 78.869 216.561, 77.486 213.159 C 76.104 209.757, 73.828 202.367, 72.429 196.737 C 71.030 191.106, 69.652 185.701, 69.367 184.725 C 68.974 183.379, 84.439 192.605, 90.765 197.492 C 90.911 197.605, 91.665 200.135, 92.441 203.113 C 93.217 206.092, 94.809 211.086, 95.978 214.211 L 98.104 219.893 103.302 219.355 C 135.944 215.976, 170.895 201.501, 201.003 178.892 C 207.382 174.102, 209.994 172.625, 209.981 173.818 C 209.970 174.743, 209.309 180, 208.512 185.500 C 207.715 191, 207.049 195.823, 207.032 196.218 C 206.988 197.202, 198.099 203.596, 188.801 209.330 C 167.466 222.489, 135.365 233.922, 114.984 235.622 C 105.490 236.413, 105.546 235.863, 113.796 247.334 C 126.588 265.120, 141.368 275.013, 156.312 275.792 C 166.488 276.322, 171.115 275.107, 179.020 269.828 C 193.854 259.922, 207.894 234.898, 215.070 205.573 C 220.475 183.487, 223.139 151.959, 221.552 128.845 L 220.821 118.191 211.660 111.759 C 200.331 103.805, 185.295 94.930, 175.415 90.366 C 171.302 88.465, 168.172 86.531, 168.458 86.068 C 168.745 85.604, 173.715 83.538, 179.503 81.475 L 190.028 77.726 202.264 85.098 C 218.741 95.026, 236.071 108.195, 248.355 120.124 C 259.802 131.240, 259.033 131.188, 263.728 121.161 C 270.513 106.672, 270.919 90.112, 264.716 80.906 C 259.842 73.674, 249.360 69.530, 233.112 68.411 L 223.113 67.722 225.029 71.611 C 227.452 76.528, 233 91.869, 233 93.650 C 233 94.389, 228.346 91.641, 222.658 87.544 C 213.174 80.713, 212.089 79.589, 209.583 74.006 L 206.851 67.918 200.675 68.560 C 171.231 71.622, 136.743 87.083, 108.721 109.783 C 104.992 112.804, 101.749 115.083, 101.514 114.848 C 101.028 114.361, 104.789 90.151, 105.540 88.936 C 106.514 87.360, 126.905 75.066, 136.592 70.215 C 153.969 61.512, 176.690 54.112, 191.308 52.394 C 194.438 52.026, 197 51.512, 197 51.252 C 197 50.993, 195.630 48.209, 193.955 45.068 C 187.797 33.514, 177.520 23.520, 168 19.829 C 160.742 17.015, 146.503 16.389, 139.624 18.580 M 91.235 29.757 C 77.613 37.378, 70.160 42.908, 60.919 52.247 C 42.910 70.449, 35.722 86.710, 38.906 102.048 C 41.014 112.201, 50.990 128.722, 63.242 142.348 L 68.500 148.196 68.612 134.348 C 68.794 111.814, 72.493 89.513, 79.544 68.438 C 84.858 52.553, 94.551 33.778, 101.324 26.250 C 104.423 22.806, 102.410 23.506, 91.235 29.757 M 202.974 29.367 C 205.098 32.190, 208.662 37.896, 210.895 42.046 L 214.954 49.592 227.727 50.786 C 234.752 51.442, 241.625 52.241, 243 52.561 C 245.144 53.060, 244.860 52.546, 241 48.950 C 230.090 38.784, 218.313 31.481, 204.306 26.195 L 199.113 24.235 202.974 29.367 M 21.872 118.250 C 18.453 138.805, 21.902 191.327, 25.434 172.498 C 26.392 167.391, 31.264 156.988, 36.454 148.965 L 40.961 141.997 35.094 133.061 C 31.866 128.146, 27.979 120.947, 26.455 117.062 C 24.931 113.178, 23.585 110, 23.464 110 C 23.343 110, 22.627 113.713, 21.872 118.250 M 282.644 115.082 C 281.795 119.610, 275.858 131.979, 271.864 137.540 L 268.742 141.887 271.727 145.693 C 276.486 151.763, 280.113 157.949, 283.580 165.910 L 286.807 173.319 287.653 166.410 C 289.368 152.412, 287.334 122.484, 284.067 113.653 C 283.406 111.866, 283.211 112.062, 282.644 115.082 M 239.354 144.573 C 241.979 191.015, 227.787 243.643, 206.649 265.860 C 202.967 269.730, 202.781 270.139, 205 269.498 C 225.298 263.634, 250.656 244.430, 262.824 225.707 C 275.158 206.729, 275.846 193.071, 265.560 171.357 C 260.377 160.417, 252.998 149.152, 244.694 139.503 L 238.672 132.506 239.354 144.573 M 61.516 238.662 C 73.246 250.046, 89.384 260.401, 104 265.921 C 111.816 268.874, 111.849 268.733, 105.073 261.338 C 101.716 257.674, 96.412 250.699, 93.287 245.838 L 87.604 237 80.890 237 C 74.772 237, 62.468 235.155, 57.500 233.493 C 56.400 233.125, 58.207 235.451, 61.516 238.662";

function Splash() {
  return (
    <div style={{
      fontFamily: FONT, background: "#0B0B0D", height: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center", overflow: "hidden",
    }}>
      <style>{`
        html, body, #root { margin: 0; height: 100%; }
        #aethion-mark {
          fill: none;
          stroke: #fff;
          stroke-width: 3;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 1000;
          stroke-dashoffset: 1000;
          animation: aethion-draw 2.8s ease forwards;
          filter: drop-shadow(0 0 10px rgba(255,255,255,0.85));
        }
        @keyframes aethion-draw { to { stroke-dashoffset: 0; } }
        .aethion-mark-dot { filter: drop-shadow(0 0 10px rgba(255,255,255,0.9)); }
      `}</style>
      <svg viewBox="0 0 304 304" width="220" height="220">
        <path id="aethion-mark" d={AETHION_MARK_PATH} pathLength="1000" />
        <circle r="4" fill="#fff" className="aethion-mark-dot">
          <animateMotion dur="2.8s" repeatCount="1" fill="freeze">
            <mpath href="#aethion-mark" />
          </animateMotion>
        </circle>
      </svg>
    </div>
  );
}

/* ---------- App ---------- */
export default function App() {
  const [active, setActive] = useState(0);
  const [session, setSession] = useState(undefined); // undefined = checking, null = signed out
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [justSignedIn, setJustSignedIn] = useState(false);
  const prevSessionRef = useRef(undefined);

  useEffect(() => {
    const unsubscribe = onAuthChange((nextSession) => {
      setSession(nextSession);
    });
    return unsubscribe;
  }, []);

  // Only the transition from "signed out" to "signed in" — i.e. an actual
  // login submission — earns the confirmation animation. A page refresh
  // that restores an existing session (undefined -> session) should not.
  useEffect(() => {
    const prev = prevSessionRef.current;
    prevSessionRef.current = session;
    if (prev === null && session) {
      setJustSignedIn(true);
      const t = setTimeout(() => setJustSignedIn(false), 3600);
      return () => clearTimeout(t);
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    setProfileLoading(true);
    getCurrentProfile()
      .then((p) => { if (!cancelled) setProfile(p); })
      .catch(() => { if (!cancelled) setProfile(null); })
      .finally(() => { if (!cancelled) setProfileLoading(false); });
    return () => { cancelled = true; };
  }, [session]);

  const refreshProfile = () => {
    getCurrentProfile().then(setProfile).catch(() => {});
  };

  if (session === undefined) return <Splash />;
  if (session === null) return <LoginScreen />;
  if (justSignedIn) return <AuthConfirmed />;

  return (
    <div style={{ fontFamily: FONT, background: C.canvas, height: "100vh", padding: 20, boxSizing: "border-box", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        html, body, #root { margin: 0; height: 100%; overflow: hidden; }
        * { box-sizing: border-box; }
        .aethion-scroll { scrollbar-width: thin; scrollbar-color: rgba(36,36,41,0.18) transparent; }
        .aethion-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
        .aethion-scroll::-webkit-scrollbar-thumb { background: rgba(36,36,41,0.18); border-radius: 10px; }
        .aethion-scroll::-webkit-scrollbar-track { background: transparent; }
        .aethion-spin { animation: aethion-spin 0.8s linear infinite; }
        @keyframes aethion-spin { to { transform: rotate(360deg); } }
      `}</style>

      <ProjectsProvider>
      <MessagesProvider userId={session.user.id}>
      <OrdersProvider enabled={isAdminProfile(profile)}>
      <div style={{ display: "flex", gap: 20, width: "100%", maxWidth: 1800, height: "100%", margin: "0 auto", alignItems: "stretch" }}>
        <Sidebar active={active} setActive={setActive} profile={profile} profileLoading={profileLoading} />

        {active === 0 && <DashboardView setActive={setActive} />}
        {active === 1 && <TeamView profile={profile} setActive={setActive} />}
        {active === 2 && <ProjectsView profile={profile} setActive={setActive} />}
        {active === 3 && <TasksView setActive={setActive} />}
        {active === 4 && <PerformanceView setActive={setActive} />}
        {active === 5 && <FinanceView setActive={setActive} />}
        {active === 6 && <MessagesView setActive={setActive} />}
        {active === 8 && isAdminProfile(profile) && <OrdersView setActive={setActive} />}
        {active === 7 && <SettingsView profile={profile} onProfileUpdated={refreshProfile} setActive={setActive} />}
      </div>
      </OrdersProvider>
      </MessagesProvider>
      </ProjectsProvider>
    </div>
  );
}
