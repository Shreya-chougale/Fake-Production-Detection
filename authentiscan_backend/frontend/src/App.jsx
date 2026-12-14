// import { useEffect, useMemo, useState } from "react";
// import { AnimatePresence, motion } from "framer-motion";
// import { ArrowDownTrayIcon, ArrowRightOnRectangleIcon, CameraIcon, ChartBarIcon, CheckCircleIcon, CircleStackIcon, ClockIcon, CloudArrowUpIcon, Cog6ToothIcon, CpuChipIcon, DocumentTextIcon, HomeIcon, LightBulbIcon, MagnifyingGlassIcon, MoonIcon, PrinterIcon, QrCodeIcon, ScaleIcon, ShieldCheckIcon, SparklesIcon, SunIcon, UserCircleIcon, XCircleIcon } from "@heroicons/react/24/outline";
// import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip } from "chart.js";
// import { Bar, Doughnut, Line } from "react-chartjs-2";
// import { api, getUser, logout, saveAuth } from "./api.js";
// import { Badge, Button, Card, Input, STATUS, StatusBadge, cn } from "./ui.jsx";
// import { Admin, CameraModal, CountUp, Skeleton, ToastProvider, checkQuality, useToast } from "./extras.jsx";
// import { LANGS, LangCtx, useLang, useT } from "./i18n.js";

// ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);
// ChartJS.defaults.color = "#94a3b8"; ChartJS.defaults.font.family = "Inter, system-ui, sans-serif";

// const NAV = [["home", "home", HomeIcon], ["verify", "verify", ShieldCheckIcon], ["activity", "activity", ClockIcon], ["analytics", "analytics", ChartBarIcon], ["profile", "profile", UserCircleIcon]];
// const STEPS = ["Analyzing Packaging", "Reading Product Text", "Checking QR Code", "Comparing Database"];
// const MODULES = [["AI image analysis", "image", CpuChipIcon], ["OCR text match", "ocr", DocumentTextIcon], ["QR / barcode check", "code", QrCodeIcon], ["Database validation", "db", CircleStackIcon], ["Duplicate QR check", "dup", ShieldCheckIcon]];
// const GRAD = "bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan";

// const useHash = () => { const [h, setH] = useState(location.hash.slice(1) || "home"); useEffect(() => { const f = () => { setH(location.hash.slice(1) || "home"); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []); return h; };
// const Fade = ({ children, d = 0, className }) => <motion.div className={className} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d, duration: 0.45 }}>{children}</motion.div>;
// const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
// const day = (r) => String(r.created_at).slice(0, 10);

// export default function App() {
//   const lang = useState("en");
//   return <LangCtx.Provider value={lang}><ToastProvider><Shell /></ToastProvider></LangCtx.Provider>;
// }

// function Shell() {
//   const page = useHash(), t = useT(), toast = useToast(), [lang, setLang] = useLang();
//   const [user, setUser] = useState(getUser()), [shots, setShots] = useState([]), [result, setResult] = useState(null), [error, setError] = useState(""), [history, setHistory] = useState([]), [loaded, setLoaded] = useState(false);
//   const [dark, setDark] = useState(() => (document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches));
//   const flipTheme = () => { const v = !dark; setDark(v); document.documentElement.dataset.theme = v ? "dark" : "light"; };
//   const loadHistory = () => user && api("/history?limit=100").then((h) => { setHistory(h); setLoaded(true); }).catch(() => { setHistory([]); setLoaded(true); });
//   useEffect(() => { loadHistory(); }, [user, result]);

//   const startVerify = async (files, code) => {
//     setError(""); setResult(null); setShots(files.map((f) => ({ file: f, url: URL.createObjectURL(f) }))); location.hash = "analysis";
//     const form = new FormData(); files.forEach((f) => form.append("images", f)); if (code.trim()) form.append("barcode", code.trim());
//     try { const [r] = await Promise.all([api("/verify", { method: "POST", form }), new Promise((ok) => setTimeout(ok, 3800))]); setResult(r); location.hash = "result"; }
//     catch (e) { setError(e.message); toast(e.message, "err"); location.hash = "verify"; }
//   };
//   const signOut = () => { logout(); setUser(null); setHistory([]); setLoaded(false); location.hash = "login"; };

//   if (!user) return <Login onAuth={(d) => { saveAuth(d); setUser(d.user); location.hash = "home"; }} />;
//   const items = [...NAV, ...(user.role === "admin" ? [["admin", "admin", Cog6ToothIcon]] : [])];
//   const P = { history, user, signOut, loaded };
//   const view = { verify: <Verify onGo={startVerify} error={error} />, analysis: <Analysis />, result: <Result r={result} shots={shots} />, activity: <Activity {...P} />, analytics: <Analytics {...P} />, profile: <Profile {...P} />, admin: <Admin user={user} /> }[page] || <Home {...P} />;
//   return (<>
//     <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[90] focus:rounded-xl focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>
//     <header className="no-print sticky top-[env(safe-area-inset-top,0px)] z-50 border-b border-line bg-surface/70 backdrop-blur-xl">
//       <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
//         <a href="#home" className="mr-2 flex shrink-0 items-center gap-2 font-display text-lg font-bold"><span className={cn("grid h-9 w-9 place-items-center rounded-xl text-white", GRAD)}><ShieldCheckIcon className="h-5 w-5" /></span><span className="hidden sm:inline">AuthentiScan AI</span></a>
//         <div className="hidden flex-1 gap-1 md:flex">{items.map(([k, key, I]) => <a key={k} href={"#" + k} aria-current={page === k ? "page" : undefined} className={cn("flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-mute transition hover:text-ink", page === k && cn(GRAD, "text-white hover:text-white"))}><I className="h-4 w-4" />{t(key)}</a>)}</div>
//         <div className="flex-1 md:hidden" />
//         <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-xl border border-line bg-surface/60 px-2 py-2 text-sm text-ink">{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
//         <Button variant="ghost" onClick={flipTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="px-3 py-2">{dark ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}</Button>
//         <Button variant="ghost" onClick={signOut} className="shrink-0 px-3 py-2 text-sm"><ArrowRightOnRectangleIcon className="h-4 w-4" /><span className="hidden sm:inline">{t("logout")}</span></Button>
//       </nav></header>
//     <main id="main" className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-10"><AnimatePresence mode="wait"><motion.div key={page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{view}</motion.div></AnimatePresence>
//       <footer className="mt-10 border-t border-line pt-4 text-center text-xs text-mute">Photos are used only to verify products. Results are indicative and are not legal proof of counterfeiting. © 2026 AuthentiScan AI</footer></main>
//     <nav aria-label="Mobile" className="no-print fixed inset-x-0 bottom-0 z-50 flex border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl md:hidden">{items.map(([k, key, I]) => <a key={k} href={"#" + k} aria-current={page === k ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-mute", page === k && "text-brand-purple")}><I className="h-6 w-6" />{t(key)}</a>)}</nav>
//   </>);
// }

// function Login({ onAuth }) {
//   const [mode, setMode] = useState("login"), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
//   const go = async (e) => { e.preventDefault(); setMsg(""); setBusy(true); try { onAuth(await api("/auth/" + (mode === "login" ? "login" : "register"), { method: "POST", json: { email, password: pw } })); } catch (x) { setMsg(x.message); } setBusy(false); };
//   return (<div className="relative grid min-h-screen place-items-center overflow-hidden p-4">
//     <div className="aurora strong" /><div className="absolute -left-24 top-10 h-72 w-72 animate-float rounded-full bg-brand-cyan/40 blur-3xl" /><div className="absolute -right-24 bottom-10 h-80 w-80 animate-float rounded-full bg-brand-purple/50 blur-3xl" />
//     <motion.form onSubmit={go} initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="relative w-full max-w-md rounded-3xl border border-white/30 bg-white/15 p-8 text-white shadow-2xl backdrop-blur-2xl">
//       <div className="mb-6 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20"><ShieldCheckIcon className="h-7 w-7" /></span><div><h1 className="font-display text-2xl font-bold">AuthentiScan AI</h1><p className="text-sm text-white/75">Counterfeit detection &amp; authenticity verification</p></div></div>
//       <label className="mb-1 block text-sm text-white/80">Email</label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mb-4 border-white/30 bg-white/15 text-white placeholder:text-white/60" />
//       <label className="mb-1 block text-sm text-white/80">Password</label><Input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" className="mb-4 border-white/30 bg-white/15 text-white placeholder:text-white/60" />
//       {msg && <p className="mb-3 rounded-xl bg-fake/80 px-3 py-2 text-sm">{msg}</p>}
//       <Button disabled={busy} className="w-full bg-white text-brand-purple shadow-xl" style={{ backgroundImage: "none" }}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</Button>
//       <button type="button" onClick={() => setMsg("Google sign-in needs OAuth keys and is not enabled in this build.")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 py-2.5 font-semibold transition hover:bg-white/20"><svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="#fff" d="M21.35 11.1H12v2.9h5.35c-.5 2.4-2.5 3.6-5.35 3.6a6 6 0 1 1 3.9-10.5l2.1-2.1A9 9 0 1 0 12 21c5 0 9-3.5 9-9 0-.3 0-.6-.05-.9z" /></svg>Continue with Google</button>
//       <p className="mt-5 text-center text-sm text-white/80">{mode === "login" ? "New here? " : "Already have an account? "}<button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="font-bold underline">{mode === "login" ? "Sign Up" : "Log in"}</button></p>
//     </motion.form></div>);
// }

// const counts = (h) => ({ g: h.filter((r) => r.result === "Likely Genuine").length, s: h.filter((r) => r.result === "Potentially Suspicious").length, u: h.filter((r) => r.result === "Unable to Verify").length });
// const last7 = () => [...Array(7)].map((_, i) => new Date(Date.now() - (6 - i) * 864e5).toISOString().slice(0, 10));
// const Donut = ({ h }) => { const c = counts(h); return <div role="img" aria-label={`Results: ${c.g} genuine, ${c.s} suspicious, ${c.u} unverified`}><Doughnut data={{ labels: ["Genuine", "Suspicious", "Unverified"], datasets: [{ data: [c.g, c.s, c.u], backgroundColor: ["#10B981", "#F59E0B", "#EF4444"], borderWidth: 0 }] }} options={{ cutout: "68%", plugins: { legend: { position: "bottom" } } }} /></div>; };
// const Trend = ({ h }) => { const d = last7(), n = d.map((x) => h.filter((r) => day(r) === x).length); return <div role="img" aria-label={"Scans per day over the last 7 days: " + n.join(", ")}><Line data={{ labels: d.map((x) => x.slice(5)), datasets: [{ label: "Scans", data: n, borderColor: "#7C3AED", backgroundColor: "rgba(124,58,237,.2)", fill: true, tension: 0.4 }] }} options={{ plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }} /></div>; };
// const Empty = ({ t }) => <p className="py-10 text-center text-mute">{t}</p>;

// function Tour() {
//   return (<Card><div className="flex items-center gap-2 font-display text-lg font-bold"><LightBulbIcon className="h-6 w-6 text-brand-purple" />Get started in 3 steps</div>
//     <ol className="mt-3 grid gap-3 md:grid-cols-3">{["Photograph the pack: front, back and the barcode or batch text.", "We check packaging, label text, the code and trusted records.", "Get a clear result with the reasons and what to do next."].map((x, i) => <li key={i} className="flex gap-3 rounded-2xl border border-line p-4"><span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full font-bold text-white", GRAD)}>{i + 1}</span><span className="text-sm text-mute">{x}</span></li>)}</ol>
//     <a href="#verify"><Button className="mt-4">Start your first scan</Button></a></Card>);
// }

// function Home({ history, user, loaded }) {
//   const t = useT(), c = counts(history), name = user.email.split("@")[0];
//   const stats = [[t("total"), history.length, "#7C3AED"], [t("genuine"), c.g, "#10B981"], [t("suspicious"), c.s, "#F59E0B"], [t("unverified"), c.u, "#EF4444"]];
//   return (<div className="space-y-6">
//     <Fade><div className={cn("relative overflow-hidden rounded-3xl p-8 text-white shadow-2xl shadow-brand-purple/30", GRAD)}><SparklesIcon className="absolute -right-4 -top-4 h-40 w-40 text-white/15" /><h1 className="font-display text-3xl font-bold md:text-4xl">{t("welcome")}, {name}</h1><p className="mt-2 max-w-xl text-white/90">Verify any product in seconds. Our AI checks packaging, text, QR codes and trusted records together.</p><a href="#verify" className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-brand-purple transition hover:-translate-y-0.5"><ShieldCheckIcon className="h-5 w-5" />{t("verifyBtn")}</a></div></Fade>
//     <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([l, v, col], i) => <Fade key={l} d={i * 0.07}><Card className="transition hover:-translate-y-1"><p className="text-sm text-mute">{l}</p><p className="mt-1 font-display text-4xl font-bold" style={{ color: col }}>{loaded ? <CountUp to={v} /> : "–"}</p></Card></Fade>)}</div>
//     <div className="grid gap-4 md:grid-cols-3">{[["verify", "Scan a product", "Upload or take a photo", CameraIcon], ["activity", "My activity", "Search, compare and export scans", ClockIcon], ["analytics", "Analytics", "Charts and trends", ChartBarIcon]].map(([k, tt, d, I]) => <a key={k} href={"#" + k}><Card className="group h-full transition hover:-translate-y-1 hover:border-brand-purple/50"><span className={cn("mb-3 grid h-11 w-11 place-items-center rounded-xl text-white", GRAD)}><I className="h-6 w-6" /></span><h3 className="font-display text-lg font-bold">{tt}</h3><p className="text-sm text-mute">{d}</p></Card></a>)}</div>
//     {!loaded ? <div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-64 lg:col-span-2" /><Skeleton className="h-64" /></div> : !history.length ? <Tour /> : <>
//       <div className="grid gap-4 lg:grid-cols-3"><Card className="lg:col-span-2"><h3 className="mb-3 font-display text-lg font-bold">Scans in the last 7 days</h3><Trend h={history} /></Card><Card><h3 className="mb-3 font-display text-lg font-bold">Results</h3><Donut h={history} /></Card></div>
//       <Card><h3 className="mb-3 font-display text-lg font-bold">Recent scans</h3>{history.slice(0, 5).map((r) => <Row key={r.id} r={r} />)}</Card></>}
//   </div>);
// }
// const Row = ({ r }) => <div className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0"><div className="min-w-0"><p className="truncate font-medium">{r.code || "No code"}</p><p className="truncate text-xs text-mute">{String(r.created_at).slice(0, 16).replace("T", " ")} · {r.reasons[0] || ""}</p></div><div className="flex shrink-0 items-center gap-3"><span className="text-sm text-mute">Risk {r.risk_score}</span><StatusBadge result={r.result} /></div></div>;

// const SLOTS = ["Front", "Back", "Side"];
// function Verify({ onGo, error }) {
//   const t = useT(), [slots, setSlots] = useState([null, null, null]), [code, setCode] = useState(""), [cam, setCam] = useState(false), [over, setOver] = useState(-1);
//   const put = async (i, file) => {
//     if (!file || !file.type.startsWith("image/")) return;
//     setSlots((s) => s.map((x, k) => (k === i ? { file, url: URL.createObjectURL(file), warn: [] } : x)));
//     const warn = await checkQuality(file); setSlots((s) => s.map((x, k) => (k === i && x?.file === file ? { ...x, warn } : x)));
//   };
//   const fromCamera = (file) => { const i = slots.findIndex((x) => !x); put(i < 0 ? 0 : i, file); };
//   const chosen = slots.filter(Boolean);
//   return (<div className="mx-auto max-w-3xl space-y-5"><Fade><h1 className="font-display text-3xl font-bold">{t("verify")}</h1><p className="text-mute">Add up to 3 photos: front, back and side.</p></Fade>
//     <Card className="flex items-start gap-3 !p-4"><LightBulbIcon className="h-6 w-6 shrink-0 text-warn" /><p className="text-sm text-mute"><b className="text-ink">Tip:</b> include the barcode and the batch / expiry text in one photo. Use good light and avoid glare. We warn you if a photo looks blurry or dark.</p></Card>
//     <Card>
//       <div className="grid grid-cols-3 gap-3">{SLOTS.map((label, i) => { const s = slots[i]; return (<div key={label}>
//         <label onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(-1)} onDrop={(e) => { e.preventDefault(); setOver(-1); put(i, e.dataTransfer.files[0]); }}
//           className={cn("flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-dashed border-line text-center text-sm text-mute transition hover:border-brand-purple focus-within:border-brand-purple", over === i && "border-brand-cyan bg-brand-cyan/10")}>
//           {s ? <img src={s.url} alt={label + " view preview"} className="h-full w-full object-cover" /> : <><CloudArrowUpIcon className="h-8 w-8 text-brand-purple" /><span className="font-semibold text-ink">{label}</span><span className="px-1 text-xs">drop or click</span></>}
//           <input type="file" accept="image/*" className="sr-only" aria-label={label + " photo"} onChange={(e) => put(i, e.target.files[0])} /></label>
//         {s && <div className="mt-1 flex items-center justify-between text-xs"><span className="font-semibold">{label}</span><button className="text-fake underline" onClick={() => setSlots((sl) => sl.map((x, k) => (k === i ? null : x)))}>Remove</button></div>}
//         {s?.warn?.map((w) => <p key={w} className="mt-1 rounded-lg bg-warn/20 px-2 py-1 text-xs font-medium text-ink">⚠ {w}</p>)}</div>); })}</div>
//       <div className="mt-4 flex justify-center"><Button variant="glass" onClick={() => setCam(true)}><CameraIcon className="h-5 w-5" />Scan with camera</Button></div>
//       <label className="mb-1 mt-5 block text-sm text-mute" htmlFor="code">QR / barcode value (optional, read from the photo if empty)</label><Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. 8906147701706" />
//       {error && <p role="alert" className="mt-3 rounded-xl bg-fake/15 px-3 py-2 text-sm text-ink">{error}</p>}
//       <Button disabled={!chosen.length} onClick={() => onGo(chosen.map((x) => x.file), code)} className="mt-5 w-full py-4 text-lg"><ShieldCheckIcon className="h-6 w-6" />{t("verifyBtn")}</Button></Card>
//     {cam && <CameraModal onShot={fromCamera} onClose={() => setCam(false)} />}</div>);
// }

// function Analysis() {
//   const [i, setI] = useState(0);
//   useEffect(() => { const t = setInterval(() => setI((x) => Math.min(x + 1, STEPS.length)), 950); return () => clearInterval(t); }, []);
//   return (<div className="mx-auto max-w-xl pt-8"><Card className="text-center"><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }} className={cn("mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full", GRAD)}><CpuChipIcon className="h-10 w-10 text-white" /></motion.div>
//     <h1 className="font-display text-2xl font-bold">AI analysis in progress</h1>
//     <div className="mx-auto my-5 h-3 w-full overflow-hidden rounded-full bg-line"><motion.div className={cn("h-full", GRAD)} animate={{ width: Math.min(100, (i / STEPS.length) * 100 + 8) + "%" }} transition={{ duration: 0.6 }} /></div>
//     <ul className="space-y-3 text-left">{STEPS.map((s, k) => <li key={s} className={cn("flex items-center gap-3 rounded-2xl border border-line px-4 py-3 transition", k < i ? "text-ink" : k === i ? "border-brand-purple text-ink" : "text-mute opacity-60")}>{k < i ? <CheckCircleIcon className="h-6 w-6 text-genuine" /> : <span className={cn("h-6 w-6 rounded-full border-2 border-line", k === i && "animate-pulse border-brand-purple")} />}{s}</li>)}</ul></Card></div>);
// }

// function Gauge({ score, color }) { const C = 2 * Math.PI * 54; return (<svg viewBox="0 0 128 128" className="mx-auto h-44 w-44 -rotate-90"><circle cx="64" cy="64" r="54" fill="none" stroke="rgb(var(--line))" strokeWidth="12" /><motion.circle cx="64" cy="64" r="54" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - score / 100) }} transition={{ duration: 1.2 }} /><text x="64" y="64" textAnchor="middle" dominantBaseline="central" className="rotate-90 origin-center fill-current font-display text-3xl font-bold" style={{ fill: "rgb(var(--ink))" }}>{score}</text></svg>); }

// const summary = (r) => { const s = r.scores, p = [];
//   if (s.code === 1 && s.db === 1) p.push("the barcode is valid and matches a registered product"); else if (s.db === 0) p.push("the code is not in the trusted database"); else if (s.code === 0) p.push("the barcode check digit is invalid");
//   if (s.ocr != null) p.push(s.ocr >= 0.6 ? "the label text agrees with the record" : "the label text does not match the record");
//   if (s.dup === 0) p.push("this code has been scanned many times (possible copy)"); else if (s.dup === 1) p.push("no copying was detected");
//   return p.length ? p.join("; ").replace(/^./, (c) => c.toUpperCase()) + "." : "Not enough information to explain this result."; };
// const NEXT = { "Likely Genuine": "This product looks genuine. Keep your receipt and check the batch and expiry date on the pack yourself.", "Potentially Suspicious": "Do not buy or use it. Compare the pack with an original, and report the seller to the brand or the consumer helpline.", "Unable to Verify": "Retake clear photos that include the barcode, or type the code in. Until it is confirmed, treat the product as unverified." };

// function Result({ r, shots }) {
//   const t = useT(), toast = useToast(), [fb, setFb] = useState(false);
//   if (!r) return <Card><Empty t="No result yet. Start from the Verify page." /></Card>;
//   const st = STATUS[r.result], auth = 100 - r.risk_score, avail = MODULES.filter(([, k]) => r.scores[k] != null).length, rec = r.record, ex = r.ocr?.extracted;
//   const rows = [["Brand", "brand", ex?.brand, rec?.brand]];
//   const report = () => { download("authentiscan-report.html", `<html><body style="font-family:sans-serif;max-width:640px;margin:30px auto"><h1>AuthentiScan AI report</h1><p><b>Result:</b> ${r.result} (${st.risk})</p><p><b>Authenticity score:</b> ${auth}/100 &middot; <b>Risk score:</b> ${r.risk_score}/100</p><p><b>Code:</b> ${r.code || "none"}</p>${rec ? `<p><b>Registered product:</b> ${rec.brand} ${rec.product_name || ""}</p>` : ""}<h3>Checks</h3><ul>${MODULES.map(([l, k]) => `<li>${l}: ${r.scores[k] == null ? "not available" : Math.round(r.scores[k] * 100) + "%"}</li>`).join("")}</ul><h3>Why</h3><ul>${r.reasons.map((x) => `<li>${x}</li>`).join("")}</ul><p style="color:#666">Generated ${new Date().toLocaleString()}. Indicative result only.</p></body></html>`, "text/html"); toast("Report downloaded"); };
//   const send = (ok) => api("/feedback", { method: "POST", json: { verification_id: r.verification_id, is_correct: ok } }).then(() => { setFb(true); toast("Thanks for the feedback"); }).catch((e) => toast(e.message, "err"));
//   return (<div className="space-y-5"><Fade><h1 className="font-display text-3xl font-bold">{t("result")}</h1></Fade>
//     <Card className="flex items-start gap-3" style={{ borderColor: st.c }}><st.I className="h-7 w-7 shrink-0" style={{ color: st.c }} /><div><p className="font-semibold">{r.result}: {st.risk}</p><p className="text-mute">{summary(r)}</p></div></Card>
//     <div className="grid gap-5 lg:grid-cols-3">
//       <Card className="text-center">{shots[0] && <img src={shots[0].url} alt="Scanned product" className="mx-auto mb-4 h-44 w-full rounded-2xl object-cover" />}<Gauge score={auth} color={st.c} /><p className="text-sm text-mute">Authenticity score</p><div className="mt-2"><StatusBadge result={r.result} /></div></Card>
//       <Card className="lg:col-span-2"><div className="grid grid-cols-3 gap-3 text-center">{[["Confidence", Math.round((avail / 5) * 100) + "%"], ["Risk level", st.risk], ["Risk score", r.risk_score + "/100"]].map(([l, v]) => <div key={l} className="rounded-2xl border border-line p-3"><p className="text-xs text-mute">{l}</p><p className="font-display text-xl font-bold" style={{ color: st.c }}>{v}</p></div>)}</div>
//         <div className="mt-4 space-y-3">{MODULES.map(([l, k, I]) => { let v = r.scores[k];

//         // QR module not implemented yet
//         if (k === "code" && !r.code) {
//           v = null;
//         } return (
//           <div key={k}>
//             <div className="flex items-center justify-between text-sm">
//               <span className="flex items-center gap-2">
//                 <I className="h-4 w-4 text-brand-purple" />
//                 {l}
//               </span>
//               <b>
//                 {v == null
//                   ? k === "dup"
//                     ? r.code
//                       ? "Not applicable"
//                       : "No QR code scanned"
//                     : k === "code"
//                       ? "No code found"
//                       : "Not available"
//                   : Math.round(v * 100) + "%"}
//               </b>
//             </div>
//             <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
//               <motion.div
//                 className={cn("h-full", GRAD)}
//                 initial={{ width: 0 }}
//                 animate={{
//                   width: v == null ? "0%" : v * 100 + "%",
//                 }}
//                 transition={{ duration: 0.9 }}
//               />
//             </div>
//           </div>
//         ); })}</div></Card></div>
//     <div className="grid gap-5 lg:grid-cols-2">
//       <Card><h3 className="mb-3 font-display text-lg font-bold">What the label says vs the record</h3>
//         {r.ocr?.extracted ? <><table className="w-full text-left text-sm"><thead className="text-mute"><tr><th className="py-2">Field</th><th>Read from photo</th><th>Registered</th><th>Match</th></tr></thead><tbody>{rows.map(([l, k, a, b]) => { const ok = r.ocr.checks?.[k]; return <tr key={k} className="border-t border-line"><td className="py-2">{l}</td><td>{a || "not read"}</td><td>{b || "none on file"}</td><td>{ok === true ? <span className="flex items-center gap-1 text-genuine"><CheckCircleIcon className="h-5 w-5" />Match</span> : ok === false ? <span className="flex items-center gap-1 text-fake"><XCircleIcon className="h-5 w-5" />Differs</span> : <span className="text-mute">Not checked</span>}</td></tr>; })}</tbody></table></> : <p className="text-sm text-mute">{r.ocr?.error ? "OCR could not run: " + r.ocr.error : "Label text was not read for this scan."}</p>}</Card>
//       <Card><h3 className="mb-3 font-display text-lg font-bold">Registered product</h3>{rec ? <dl className="grid grid-cols-3 gap-y-2 text-sm"><dt className="text-mute">Brand</dt><dd className="col-span-2 font-medium">{rec.brand}</dd><dt className="text-mute">Product</dt><dd className="col-span-2">{rec.product_name || "—"}</dd><dt className="text-mute">Category</dt><dd className="col-span-2">{rec.category || "—"}</dd><dt className="text-mute">Barcode</dt><dd className="col-span-2">{rec.barcode}</dd></dl> : <p className="text-sm text-mute">No matching product is registered for this code.</p>}</Card></div>
//     <Card><h3 className="font-display text-lg font-bold">Why this result?</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-mute">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
//       <div className="mt-4 rounded-2xl border p-4" style={{ borderColor: st.c }}><p className="font-semibold">{t("next")}</p><p className="text-mute">{NEXT[r.result]}</p></div>
//       <div className="no-print mt-5 flex flex-wrap items-center gap-3"><Button onClick={report}><ArrowDownTrayIcon className="h-5 w-5" />{t("download")}</Button><Button variant="glass" onClick={() => window.print()}><PrinterIcon className="h-5 w-5" />{t("print")}</Button><a href="#verify"><Button variant="glass">{t("scanAnother")}</Button></a>
//         <span className="ml-auto text-sm text-mute">{fb ? "Feedback saved" : <>Was this correct? {[true, false].map((ok) => <button key={ok} className="ml-2 rounded-xl border border-line px-3 py-1 hover:bg-surface" onClick={() => send(ok)}>{ok ? "Yes" : "No"}</button>)}</>}</span></div></Card></div>);
// }

// function Activity({ history, loaded }) {
//   const toast = useToast(), [q, setQ] = useState(""), [f, setF] = useState("All"), [sel, setSel] = useState([]), [cmp, setCmp] = useState(false);
//   const rows = useMemo(() => history.filter((r) => (f === "All" || r.result === f) && (!q || (r.code || "").includes(q) || r.reasons.join(" ").toLowerCase().includes(q.toLowerCase()))), [history, q, f]);
//   const exp = () => { download("scan-history.csv", "date,code,risk,result\n" + rows.map((r) => [String(r.created_at).slice(0, 16), r.code || "", r.risk_score, r.result].join(",")).join("\n"), "text/csv"); toast("CSV exported"); };
//   const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 2 ? [...s, id] : [s[1], id]));
//   const pair = sel.map((id) => history.find((r) => r.id === id)).filter(Boolean);
//   return (<div className="space-y-5"><Fade><h1 className="font-display text-3xl font-bold">My activity</h1></Fade>
//     <Card><div className="mb-4 flex flex-wrap gap-3"><div className="relative min-w-[200px] flex-1"><MagnifyingGlassIcon className="absolute left-3 top-3.5 h-5 w-5 text-mute" /><Input className="pl-10" aria-label="Search scans" placeholder="Search code or reason" value={q} onChange={(e) => setQ(e.target.value)} /></div>
//       <select aria-label="Filter by result" value={f} onChange={(e) => setF(e.target.value)} className="rounded-2xl border border-line bg-bg/60 px-4 py-3 text-ink">{["All", ...Object.keys(STATUS)].map((x) => <option key={x}>{x}</option>)}</select>
//       <Button variant="glass" disabled={sel.length !== 2} onClick={() => setCmp(true)}><ScaleIcon className="h-5 w-5" />Compare ({sel.length}/2)</Button><Button variant="glass" onClick={exp}><ArrowDownTrayIcon className="h-5 w-5" />Export CSV</Button></div>
//       {!loaded ? <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : rows.map((r) => <label key={r.id} className="flex cursor-pointer items-center gap-3"><input type="checkbox" aria-label={"Select scan " + (r.code || r.id) + " to compare"} checked={sel.includes(r.id)} onChange={() => toggle(r.id)} /><div className="flex-1"><Row r={r} /></div></label>)}
//       {loaded && !rows.length && <div className="py-10 text-center"><p className="text-mute">{history.length ? "No matching scans." : "No scans yet."}</p>{!history.length && <a href="#verify"><Button className="mt-3">Verify your first product</Button></a>}</div>}</Card>
//     {cmp && pair.length === 2 && <div role="dialog" aria-modal="true" aria-label="Compare scans" className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/70 p-4"><Card className="w-full max-w-3xl !bg-surface"><h3 className="mb-4 font-display text-xl font-bold">Compare two scans</h3>
//       <div className="grid gap-4 md:grid-cols-2">{pair.map((r) => <div key={r.id} className="rounded-2xl border border-line p-4"><p className="font-medium">{r.code || "No code"}</p><p className="text-xs text-mute">{String(r.created_at).slice(0, 16).replace("T", " ")}</p><p className="my-2 font-display text-3xl font-bold" style={{ color: STATUS[r.result].c }}>{r.risk_score}<span className="text-sm text-mute"> /100 risk</span></p><StatusBadge result={r.result} /><ul className="mt-3 list-disc pl-5 text-sm text-mute">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
//       <p className="mt-4 text-sm text-mute">Risk differs by <b className="text-ink">{Math.abs(pair[0].risk_score - pair[1].risk_score)}</b> points. {pair[0].result === pair[1].result ? "Both have the same result." : "The results are different."}</p>
//       <Button className="mt-4" onClick={() => setCmp(false)}>Close</Button></Card></div>}</div>);
// }

// function Analytics({ history }) {
//   const bins = ["0-20", "21-40", "41-60", "61-80", "81-100"], hist = bins.map((_, i) => history.filter((r) => r.risk_score >= i * 20 + (i ? 1 : 0) && r.risk_score <= i * 20 + 20).length);
//   return (<div className="space-y-5"><Fade><h1 className="font-display text-3xl font-bold">Analytics</h1></Fade>{!history.length ? <Card><Empty t="Scan a few products to see analytics." /></Card> :
//     <div className="grid gap-5 lg:grid-cols-2"><Card><h3 className="mb-3 font-display text-lg font-bold">Results split</h3><div className="mx-auto max-w-xs"><Donut h={history} /></div></Card>
//       <Card><h3 className="mb-3 font-display text-lg font-bold">Scans per day</h3><Trend h={history} /></Card>
//       <Card className="lg:col-span-2"><h3 className="mb-3 font-display text-lg font-bold">Risk score distribution</h3><div role="img" aria-label="Risk score distribution of your scans"><Bar data={{ labels: bins, datasets: [{ label: "Scans", data: hist, backgroundColor: ["#10B981", "#06B6D4", "#2563EB", "#F59E0B", "#EF4444"], borderRadius: 10 }] }} options={{ plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }} /></div></Card></div>}</div>);
// }

// function Profile({ user, history, signOut }) {
//   const [prefs, setPrefs] = useState({ alerts: true, dark: matchMedia("(prefers-color-scheme: dark)").matches });
//   const flip = (k) => { const v = !prefs[k]; setPrefs({ ...prefs, [k]: v }); if (k === "dark") document.documentElement.dataset.theme = v ? "dark" : "light"; };
//   return (<div className="mx-auto max-w-2xl space-y-5"><Fade><Card className="flex items-center gap-5"><span className={cn("grid h-20 w-20 place-items-center rounded-full font-display text-3xl font-bold text-white", GRAD)}>{user.email[0].toUpperCase()}</span><div><h1 className="font-display text-2xl font-bold">{user.email}</h1><Badge color="#7C3AED">{user.role}</Badge><p className="mt-1 text-sm text-mute">Total scans: <b className="text-ink">{history.length}</b></p></div></Card></Fade>
//     <Card><h3 className="mb-3 font-display text-lg font-bold">Account settings</h3>{[["alerts", "Email alerts for suspicious results"], ["dark", "Dark mode"]].map(([k, l]) => <div key={k} className="flex items-center justify-between border-b border-line py-3 last:border-0"><span>{l}</span><button onClick={() => flip(k)} className={cn("h-7 w-12 rounded-full p-1 transition", prefs[k] ? GRAD : "bg-line")}><span className={cn("block h-5 w-5 rounded-full bg-white transition", prefs[k] && "translate-x-5")} /></button></div>)}</Card>
//     <Button variant="glass" onClick={signOut} className="w-full"><ArrowRightOnRectangleIcon className="h-5 w-5" />Logout</Button></div>);
// }

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownTrayIcon,
  ArrowRightOnRectangleIcon,
  CameraIcon,
  ChartBarIcon,
  CheckCircleIcon,
  CircleStackIcon,
  ClockIcon,
  CloudArrowUpIcon,
  Cog6ToothIcon,
  CpuChipIcon,
  DocumentTextIcon,
  HomeIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  PrinterIcon,
  QrCodeIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
  UserCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { api, getUser, logout, saveAuth } from "./api.js";
import { Badge, Button, Card, Input, STATUS, StatusBadge, cn } from "./ui.jsx";
import {
  Admin,
  CameraModal,
  CountUp,
  Skeleton,
  ToastProvider,
  checkQuality,
  useToast,
} from "./extras.jsx";
import { LANGS, LangCtx, useLang, useT } from "./i18n.js";
import GoogleSignIn from "./GoogleSignIn.jsx";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);
ChartJS.defaults.color = "#94a3b8";
ChartJS.defaults.font.family = "Inter, system-ui, sans-serif";

const NAV = [
  ["home", "home", HomeIcon],
  ["verify", "verify", ShieldCheckIcon],
  ["activity", "activity", ClockIcon],
  ["analytics", "analytics", ChartBarIcon],
  ["profile", "profile", UserCircleIcon],
];
const STEPS = [
  "Analyzing Packaging",
  "Reading Product Text",
  "Checking QR Code",
  "Comparing Database",
];
const MODULES = [
  ["AI image analysis", "image", CpuChipIcon],
  ["OCR text match", "ocr", DocumentTextIcon],
  ["QR / barcode check", "code", QrCodeIcon],
  ["Database validation", "db", CircleStackIcon],
  ["Duplicate QR check", "dup", ShieldCheckIcon],
];
const GRAD = "bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan";

const useHash = () => {
  const [h, setH] = useState(location.hash.slice(1) || "home");
  useEffect(() => {
    const f = () => {
      setH(location.hash.slice(1) || "home");
      scrollTo(0, 0);
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return h;
};
const Fade = ({ children, d = 0, className }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: d, duration: 0.45 }}
  >
    {children}
  </motion.div>
);
const download = (name, text, type) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
};
const day = (r) => String(r.created_at).slice(0, 10);

export default function App() {
  const lang = useState("en");
  return (
    <LangCtx.Provider value={lang}>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </LangCtx.Provider>
  );
}

function Shell() {
  const page = useHash(),
    t = useT(),
    toast = useToast(),
    [lang, setLang] = useLang();
  const [user, setUser] = useState(getUser()),
    [shots, setShots] = useState([]),
    [result, setResult] = useState(null),
    [error, setError] = useState(""),
    [history, setHistory] = useState([]),
    [loaded, setLoaded] = useState(false);
  const [dark, setDark] = useState(() =>
    document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const flipTheme = () => {
    const v = !dark;
    setDark(v);
    document.documentElement.dataset.theme = v ? "dark" : "light";
  };
  const loadHistory = () =>
    user &&
    api("/history?limit=100")
      .then((h) => {
        setHistory(h);
        setLoaded(true);
      })
      .catch(() => {
        setHistory([]);
        setLoaded(true);
      });
  useEffect(() => {
    loadHistory();
  }, [user, result]);

  const startVerify = async (files, code) => {
    setError("");
    setResult(null);
    setShots(files.map((f) => ({ file: f, url: URL.createObjectURL(f) })));
    location.hash = "analysis";
    const form = new FormData();
    files.forEach((f) => form.append("images", f));
    if (code.trim()) form.append("barcode", code.trim());
    try {
      const [r] = await Promise.all([
        api("/verify", { method: "POST", form }),
        new Promise((ok) => setTimeout(ok, 3800)),
      ]);
      setResult(r);
      location.hash = "result";
    } catch (e) {
      setError(e.message);
      toast(e.message, "err");
      location.hash = "verify";
    }
  };
  const signOut = () => {
    logout();
    setUser(null);
    setHistory([]);
    setLoaded(false);
    location.hash = "login";
  };

  if (!user)
    return (
      <Login
        onAuth={(d) => {
          saveAuth(d);
          setUser(d.user);
          location.hash = "home";
        }}
      />
    );
  const items = [
    ...NAV,
    ...(user.role === "admin" ? [["admin", "admin", Cog6ToothIcon]] : []),
  ];
  const P = { history, user, signOut, loaded };
  const view = {
    verify: <Verify onGo={startVerify} error={error} />,
    analysis: <Analysis />,
    result: <Result r={result} shots={shots} />,
    activity: <Activity {...P} />,
    analytics: <Analytics {...P} />,
    profile: <Profile {...P} />,
    admin: <Admin user={user} />,
  }[page] || <Home {...P} />;
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[90] focus:rounded-xl focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="no-print sticky top-[env(safe-area-inset-top,0px)] z-50 border-b border-line bg-surface/70 backdrop-blur-xl">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3"
        >
          <a
            href="#home"
            className="mr-2 flex shrink-0 items-center gap-2 font-display text-lg font-bold"
          >
            <span
              className={cn(
                "grid h-9 w-9 place-items-center rounded-xl text-white",
                GRAD,
              )}
            >
              <ShieldCheckIcon className="h-5 w-5" />
            </span>
            <span className="hidden sm:inline">AuthentiScan AI</span>
          </a>
          <div className="hidden flex-1 gap-1 md:flex">
            {items.map(([k, key, I]) => (
              <a
                key={k}
                href={"#" + k}
                aria-current={page === k ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-mute transition hover:text-ink",
                  page === k && cn(GRAD, "text-white hover:text-white"),
                )}
              >
                <I className="h-4 w-4" />
                {t(key)}
              </a>
            ))}
          </div>
          <div className="flex-1 md:hidden" />
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="rounded-xl border border-line bg-surface/60 px-2 py-2 text-sm text-ink"
          >
            {LANGS.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            onClick={flipTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="px-3 py-2"
          >
            {dark ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </Button>
          <Button
            variant="ghost"
            onClick={signOut}
            className="shrink-0 px-3 py-2 text-sm"
          >
            <ArrowRightOnRectangleIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{t("logout")}</span>
          </Button>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {view}
          </motion.div>
        </AnimatePresence>
        <footer className="mt-10 border-t border-line pt-4 text-center text-xs text-mute">
          Photos are used only to verify products. Results are indicative and
          are not legal proof of counterfeiting. © 2026 AuthentiScan AI
        </footer>
      </main>
      <nav
        aria-label="Mobile"
        className="no-print fixed inset-x-0 bottom-0 z-50 flex border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl md:hidden"
      >
        {items.map(([k, key, I]) => (
          <a
            key={k}
            href={"#" + k}
            aria-current={page === k ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-mute",
              page === k && "text-brand-purple",
            )}
          >
            <I className="h-6 w-6" />
            {t(key)}
          </a>
        ))}
      </nav>
    </>
  );
}

function Login({ onAuth }) {
<<<<<<< HEAD
  const [mode, setMode] = useState("login"), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e) => { e.preventDefault(); setMsg(""); setBusy(true); try { onAuth(await api("/auth/" + (mode === "login" ? "login" : "register"), { method: "POST", json: { email, password: pw } })); } catch (x) { setMsg(x.message); } setBusy(false); };
  return (<div className="relative grid min-h-screen place-items-center overflow-hidden p-4">
    <div className="aurora strong" /><div className="absolute -left-24 top-10 h-72 w-72 animate-float rounded-full bg-brand-cyan/40 blur-3xl" /><div className="absolute -right-24 bottom-10 h-80 w-80 animate-float rounded-full bg-brand-purple/50 blur-3xl" />
    <motion.form onSubmit={go} initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="relative w-full max-w-md rounded-3xl border border-white/30 bg-white/15 p-8 text-white shadow-2xl backdrop-blur-2xl">
      <div className="mb-6 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20"><ShieldCheckIcon className="h-7 w-7" /></span><div><h1 className="font-display text-2xl font-bold">AuthentiScan AI</h1><p className="text-sm text-white/75">Counterfeit detection &amp; authenticity verification</p></div></div>
      <label className="mb-1 block text-sm text-white/80">Email</label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mb-4 border-white/30 bg-white/15 text-white placeholder:text-white/60" />
      <label className="mb-1 block text-sm text-white/80">Password</label><Input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" className="mb-4 border-white/30 bg-white/15 text-white placeholder:text-white/60" />
      {msg && <p className="mb-3 rounded-xl bg-fake/80 px-3 py-2 text-sm">{msg}</p>}
      <Button disabled={busy} className="w-full bg-white text-brand-purple shadow-xl" style={{ backgroundImage: "none" }}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</Button>
      {/* <button type="button" onClick={() => setMsg("Google sign-in needs OAuth keys and is not enabled in this build.")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 py-2.5 font-semibold transition hover:bg-white/20"><svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="#fff" d="M21.35 11.1H12v2.9h5.35c-.5 2.4-2.5 3.6-5.35 3.6a6 6 0 1 1 3.9-10.5l2.1-2.1A9 9 0 1 0 12 21c5 0 9-3.5 9-9 0-.3 0-.6-.05-.9z" /></svg>Continue with Google</button> */}
      <div className="mt-3 flex justify-center"><GoogleSignIn onLogin={onAuth} /></div>
      <p className="mt-5 text-center text-sm text-white/80">{mode === "login" ? "New here? " : "Already have an account? "}<button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="font-bold underline">{mode === "login" ? "Sign Up" : "Log in"}</button></p>
    </motion.form></div>);
=======
  const [mode, setMode] = useState("login"),
    [email, setEmail] = useState(""),
    [pw, setPw] = useState(""),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    try {
      onAuth(
        await api("/auth/" + (mode === "login" ? "login" : "register"), {
          method: "POST",
          json: { email, password: pw },
        }),
      );
    } catch (x) {
      setMsg(x.message);
    }
    setBusy(false);
  };
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div className="aurora strong" />
      <div className="absolute -left-24 top-10 h-72 w-72 animate-float rounded-full bg-brand-cyan/40 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-80 w-80 animate-float rounded-full bg-brand-purple/50 blur-3xl" />
      <motion.form
        onSubmit={go}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-md rounded-3xl border border-white/30 bg-white/15 p-8 text-white shadow-2xl backdrop-blur-2xl"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20">
            <ShieldCheckIcon className="h-7 w-7" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold">AuthentiScan AI</h1>
            <p className="text-sm text-white/75">
              Counterfeit detection &amp; authenticity verification
            </p>
          </div>
        </div>
        <label className="mb-1 block text-sm text-white/80">Email</label>
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mb-4 border-white/30 bg-white/15 text-white placeholder:text-white/60"
        />
        <label className="mb-1 block text-sm text-white/80">Password</label>
        <Input
          type="password"
          required
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="At least 6 characters"
          className="mb-4 border-white/30 bg-white/15 text-white placeholder:text-white/60"
        />
        {msg && (
          <p className="mb-3 rounded-xl bg-fake/80 px-3 py-2 text-sm">{msg}</p>
        )}
        <Button
          disabled={busy}
          className="w-full bg-white text-brand-purple shadow-xl"
          style={{ backgroundImage: "none" }}
        >
          {busy
            ? "Please wait…"
            : mode === "login"
              ? "Log in"
              : "Create account"}
        </Button>
        {/* <button type="button" onClick={() => setMsg("Google sign-in needs OAuth keys and is not enabled in this build.")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 py-2.5 font-semibold transition hover:bg-white/20"><svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="#fff" d="M21.35 11.1H12v2.9h5.35c-.5 2.4-2.5 3.6-5.35 3.6a6 6 0 1 1 3.9-10.5l2.1-2.1A9 9 0 1 0 12 21c5 0 9-3.5 9-9 0-.3 0-.6-.05-.9z" /></svg>Continue with Google</button> */}
        <div className="mt-3 flex justify-center">
          <GoogleSignIn onLogin={onAuth} />
        </div>
        <p className="mt-5 text-center text-sm text-white/80">
          {mode === "login" ? "New here? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="font-bold underline"
          >
            {mode === "login" ? "Sign Up" : "Log in"}
          </button>
        </p>
      </motion.form>
    </div>
  );
>>>>>>> e4f4eb8 (Update OCR,barcode verification,database,and frontend)
}

const counts = (h) => ({
  g: h.filter((r) => r.result === "Likely Genuine").length,
  s: h.filter((r) => r.result === "Potentially Suspicious").length,
  u: h.filter((r) => r.result === "Unable to Verify").length,
});
const last7 = () =>
  [...Array(7)].map((_, i) =>
    new Date(Date.now() - (6 - i) * 864e5).toISOString().slice(0, 10),
  );
const Donut = ({ h }) => {
  const c = counts(h);
  return (
    <div
      role="img"
      aria-label={`Results: ${c.g} genuine, ${c.s} suspicious, ${c.u} unverified`}
    >
      <Doughnut
        data={{
          labels: ["Genuine", "Suspicious", "Unverified"],
          datasets: [
            {
              data: [c.g, c.s, c.u],
              backgroundColor: ["#10B981", "#F59E0B", "#EF4444"],
              borderWidth: 0,
            },
          ],
        }}
        options={{ cutout: "68%", plugins: { legend: { position: "bottom" } } }}
      />
    </div>
  );
};
const Trend = ({ h }) => {
  const d = last7(),
    n = d.map((x) => h.filter((r) => day(r) === x).length);
  return (
    <div
      role="img"
      aria-label={"Scans per day over the last 7 days: " + n.join(", ")}
    >
      <Line
        data={{
          labels: d.map((x) => x.slice(5)),
          datasets: [
            {
              label: "Scans",
              data: n,
              borderColor: "#7C3AED",
              backgroundColor: "rgba(124,58,237,.2)",
              fill: true,
              tension: 0.4,
            },
          ],
        }}
        options={{
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
        }}
      />
    </div>
  );
};
const Empty = ({ t }) => <p className="py-10 text-center text-mute">{t}</p>;

function Tour() {
  return (
    <Card>
      <div className="flex items-center gap-2 font-display text-lg font-bold">
        <LightBulbIcon className="h-6 w-6 text-brand-purple" />
        Get started in 3 steps
      </div>
      <ol className="mt-3 grid gap-3 md:grid-cols-3">
        {[
          "Photograph the pack: front, back and the barcode or batch text.",
          "We check packaging, label text, the code and trusted records.",
          "Get a clear result with the reasons and what to do next.",
        ].map((x, i) => (
          <li key={i} className="flex gap-3 rounded-2xl border border-line p-4">
            <span
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full font-bold text-white",
                GRAD,
              )}
            >
              {i + 1}
            </span>
            <span className="text-sm text-mute">{x}</span>
          </li>
        ))}
      </ol>
      <a href="#verify">
        <Button className="mt-4">Start your first scan</Button>
      </a>
    </Card>
  );
}

function Home({ history, user, loaded }) {
  const t = useT(),
    c = counts(history),
    name = user.email.split("@")[0];
  const stats = [
    [t("total"), history.length, "#7C3AED"],
    [t("genuine"), c.g, "#10B981"],
    [t("suspicious"), c.s, "#F59E0B"],
    [t("unverified"), c.u, "#EF4444"],
  ];
  return (
    <div className="space-y-6">
      <Fade>
        <div
          className={cn(
            "relative overflow-hidden rounded-3xl p-8 text-white shadow-2xl shadow-brand-purple/30",
            GRAD,
          )}
        >
          <SparklesIcon className="absolute -right-4 -top-4 h-40 w-40 text-white/15" />
          <h1 className="font-display text-3xl font-bold md:text-4xl">
            {t("welcome")}, {name}
          </h1>
          <p className="mt-2 max-w-xl text-white/90">
            Verify any product in seconds. Our AI checks packaging, text, QR
            codes and trusted records together.
          </p>
          <a
            href="#verify"
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-brand-purple transition hover:-translate-y-0.5"
          >
            <ShieldCheckIcon className="h-5 w-5" />
            {t("verifyBtn")}
          </a>
        </div>
      </Fade>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([l, v, col], i) => (
          <Fade key={l} d={i * 0.07}>
            <Card className="transition hover:-translate-y-1">
              <p className="text-sm text-mute">{l}</p>
              <p
                className="mt-1 font-display text-4xl font-bold"
                style={{ color: col }}
              >
                {loaded ? <CountUp to={v} /> : "–"}
              </p>
            </Card>
          </Fade>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["verify", "Scan a product", "Upload or take a photo", CameraIcon],
          [
            "activity",
            "My activity",
            "Search, compare and export scans",
            ClockIcon,
          ],
          ["analytics", "Analytics", "Charts and trends", ChartBarIcon],
        ].map(([k, tt, d, I]) => (
          <a key={k} href={"#" + k}>
            <Card className="group h-full transition hover:-translate-y-1 hover:border-brand-purple/50">
              <span
                className={cn(
                  "mb-3 grid h-11 w-11 place-items-center rounded-xl text-white",
                  GRAD,
                )}
              >
                <I className="h-6 w-6" />
              </span>
              <h3 className="font-display text-lg font-bold">{tt}</h3>
              <p className="text-sm text-mute">{d}</p>
            </Card>
          </a>
        ))}
      </div>
      {!loaded ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      ) : !history.length ? (
        <Tour />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <h3 className="mb-3 font-display text-lg font-bold">
                Scans in the last 7 days
              </h3>
              <Trend h={history} />
            </Card>
            <Card>
              <h3 className="mb-3 font-display text-lg font-bold">Results</h3>
              <Donut h={history} />
            </Card>
          </div>
          <Card>
            <h3 className="mb-3 font-display text-lg font-bold">
              Recent scans
            </h3>
            {history.slice(0, 5).map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
const Row = ({ r }) => (
  <div className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0">
    <div className="min-w-0">
      <p className="truncate font-medium">{r.code || "No code"}</p>
      <p className="truncate text-xs text-mute">
        {String(r.created_at).slice(0, 16).replace("T", " ")} ·{" "}
        {r.reasons[0] || ""}
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-3">
      <span className="text-sm text-mute">Risk {r.risk_score}</span>
      <StatusBadge result={r.result} />
    </div>
  </div>
);

const SLOTS = ["Front", "Back", "Side"];
function Verify({ onGo, error }) {
  const t = useT(),
    [slots, setSlots] = useState([null, null, null]),
    [code, setCode] = useState(""),
    [cam, setCam] = useState(false),
    [over, setOver] = useState(-1);
  const put = async (i, file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setSlots((s) =>
      s.map((x, k) =>
        k === i ? { file, url: URL.createObjectURL(file), warn: [] } : x,
      ),
    );
    const warn = await checkQuality(file);
    setSlots((s) =>
      s.map((x, k) => (k === i && x?.file === file ? { ...x, warn } : x)),
    );
  };
  const fromCamera = (file) => {
    const i = slots.findIndex((x) => !x);
    put(i < 0 ? 0 : i, file);
  };
  const chosen = slots.filter(Boolean);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Fade>
        <h1 className="font-display text-3xl font-bold">{t("verify")}</h1>
        <p className="text-mute">Add up to 3 photos: front, back and side.</p>
      </Fade>
      <Card className="flex items-start gap-3 !p-4">
        <LightBulbIcon className="h-6 w-6 shrink-0 text-warn" />
        <p className="text-sm text-mute">
          <b className="text-ink">Tip:</b> include the barcode and the batch /
          expiry text in one photo. Use good light and avoid glare. We warn you
          if a photo looks blurry or dark.
        </p>
      </Card>
      <Card>
        <div className="grid grid-cols-3 gap-3">
          {SLOTS.map((label, i) => {
            const s = slots[i];
            return (
              <div key={label}>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(i);
                  }}
                  onDragLeave={() => setOver(-1)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver(-1);
                    put(i, e.dataTransfer.files[0]);
                  }}
                  className={cn(
                    "flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-dashed border-line text-center text-sm text-mute transition hover:border-brand-purple focus-within:border-brand-purple",
                    over === i && "border-brand-cyan bg-brand-cyan/10",
                  )}
                >
                  {s ? (
                    <img
                      src={s.url}
                      alt={label + " view preview"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <CloudArrowUpIcon className="h-8 w-8 text-brand-purple" />
                      <span className="font-semibold text-ink">{label}</span>
                      <span className="px-1 text-xs">drop or click</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    aria-label={label + " photo"}
                    onChange={(e) => put(i, e.target.files[0])}
                  />
                </label>
                {s && (
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-semibold">{label}</span>
                    <button
                      className="text-fake underline"
                      onClick={() =>
                        setSlots((sl) => sl.map((x, k) => (k === i ? null : x)))
                      }
                    >
                      Remove
                    </button>
                  </div>
                )}
                {s?.warn?.map((w) => (
                  <p
                    key={w}
                    className="mt-1 rounded-lg bg-warn/20 px-2 py-1 text-xs font-medium text-ink"
                  >
                    ⚠ {w}
                  </p>
                ))}
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex justify-center">
          <Button variant="glass" onClick={() => setCam(true)}>
            <CameraIcon className="h-5 w-5" />
            Scan with camera
          </Button>
        </div>
        <label className="mb-1 mt-5 block text-sm text-mute" htmlFor="code">
          QR / barcode value (optional, read from the photo if empty)
        </label>
        <Input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. 8906147701706"
        />
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-fake/15 px-3 py-2 text-sm text-ink"
          >
            {error}
          </p>
        )}
        <Button
          disabled={!chosen.length}
          onClick={() =>
            onGo(
              chosen.map((x) => x.file),
              code,
            )
          }
          className="mt-5 w-full py-4 text-lg"
        >
          <ShieldCheckIcon className="h-6 w-6" />
          {t("verifyBtn")}
        </Button>
      </Card>
      {cam && <CameraModal onShot={fromCamera} onClose={() => setCam(false)} />}
    </div>
  );
}

function Analysis() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => setI((x) => Math.min(x + 1, STEPS.length)),
      950,
    );
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mx-auto max-w-xl pt-8">
      <Card className="text-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
          className={cn(
            "mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full",
            GRAD,
          )}
        >
          <CpuChipIcon className="h-10 w-10 text-white" />
        </motion.div>
        <h1 className="font-display text-2xl font-bold">
          AI analysis in progress
        </h1>
        <div className="mx-auto my-5 h-3 w-full overflow-hidden rounded-full bg-line">
          <motion.div
            className={cn("h-full", GRAD)}
            animate={{
              width: Math.min(100, (i / STEPS.length) * 100 + 8) + "%",
            }}
            transition={{ duration: 0.6 }}
          />
        </div>
        <ul className="space-y-3 text-left">
          {STEPS.map((s, k) => (
            <li
              key={s}
              className={cn(
                "flex items-center gap-3 rounded-2xl border border-line px-4 py-3 transition",
                k < i
                  ? "text-ink"
                  : k === i
                    ? "border-brand-purple text-ink"
                    : "text-mute opacity-60",
              )}
            >
              {k < i ? (
                <CheckCircleIcon className="h-6 w-6 text-genuine" />
              ) : (
                <span
                  className={cn(
                    "h-6 w-6 rounded-full border-2 border-line",
                    k === i && "animate-pulse border-brand-purple",
                  )}
                />
              )}
              {s}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Gauge({ score, color }) {
  const C = 2 * Math.PI * 54;
  return (
    <svg viewBox="0 0 128 128" className="mx-auto h-44 w-44 -rotate-90">
      <circle
        cx="64"
        cy="64"
        r="54"
        fill="none"
        stroke="rgb(var(--line))"
        strokeWidth="12"
      />
      <motion.circle
        cx="64"
        cy="64"
        r="54"
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={C}
        initial={{ strokeDashoffset: C }}
        animate={{ strokeDashoffset: C * (1 - score / 100) }}
        transition={{ duration: 1.2 }}
      />
      <text
        x="64"
        y="64"
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 origin-center fill-current font-display text-3xl font-bold"
        style={{ fill: "rgb(var(--ink))" }}
      >
        {score}
      </text>
    </svg>
  );
}

const summary = (r) => {
  const s = r.scores,
    p = [];
  if (s.code === 1 && s.db === 1)
    p.push("the barcode is valid and matches a registered product");
  else if (s.db === 0) p.push("the code is not in the trusted database");
  else if (s.code === 0) p.push("the barcode check digit is invalid");
  if (s.ocr != null)
    p.push(
      s.ocr >= 0.6
        ? "the label text agrees with the record"
        : "the label text does not match the record",
    );
  if (s.dup === 0)
    p.push("this code has been scanned many times (possible copy)");
  else if (s.dup === 1) p.push("no copying was detected");
  return p.length
    ? p.join("; ").replace(/^./, (c) => c.toUpperCase()) + "."
    : "Not enough information to explain this result.";
};
const NEXT = {
  "Likely Genuine":
    "This product looks genuine. Keep your receipt and check the batch and expiry date on the pack yourself.",
  "Potentially Suspicious":
    "Do not buy or use it. Compare the pack with an original, and report the seller to the brand or the consumer helpline.",
  "Unable to Verify":
    "Retake clear photos that include the barcode, or type the code in. Until it is confirmed, treat the product as unverified.",
};

function Result({ r, shots }) {
  const t = useT(),
    toast = useToast(),
    [fb, setFb] = useState(false);
  if (!r)
    return (
      <Card>
        <Empty t="No result yet. Start from the Verify page." />
      </Card>
    );
  const st = STATUS[r.result],
    auth = 100 - r.risk_score,
    avail = MODULES.filter(([, k]) => r.scores[k] != null).length,
    rec = r.record,
    ex = r.ocr?.extracted;
  const rows = [["Brand", "brand", ex?.brand, rec?.brand]];
  const report = () => {
    download(
      "authentiscan-report.html",
      `<html><body style="font-family:sans-serif;max-width:640px;margin:30px auto"><h1>AuthentiScan AI report</h1><p><b>Result:</b> ${r.result} (${st.risk})</p><p><b>Authenticity score:</b> ${auth}/100 &middot; <b>Risk score:</b> ${r.risk_score}/100</p><p><b>Code:</b> ${r.code || "none"}</p>${rec ? `<p><b>Registered product:</b> ${rec.brand} ${rec.product_name || ""}</p>` : ""}<h3>Checks</h3><ul>${MODULES.map(([l, k]) => `<li>${l}: ${r.scores[k] == null ? "not available" : Math.round(r.scores[k] * 100) + "%"}</li>`).join("")}</ul><h3>Why</h3><ul>${r.reasons.map((x) => `<li>${x}</li>`).join("")}</ul><p style="color:#666">Generated ${new Date().toLocaleString()}. Indicative result only.</p></body></html>`,
      "text/html",
    );
    toast("Report downloaded");
  };
  const send = (ok) =>
    api("/feedback", {
      method: "POST",
      json: { verification_id: r.verification_id, is_correct: ok },
    })
      .then(() => {
        setFb(true);
        toast("Thanks for the feedback");
      })
      .catch((e) => toast(e.message, "err"));
  return (
    <div className="space-y-5">
      <Fade>
        <h1 className="font-display text-3xl font-bold">{t("result")}</h1>
      </Fade>
      <Card className="flex items-start gap-3" style={{ borderColor: st.c }}>
        <st.I className="h-7 w-7 shrink-0" style={{ color: st.c }} />
        <div>
          <p className="font-semibold">
            {r.result}: {st.risk}
          </p>
          <p className="text-mute">{summary(r)}</p>
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="text-center">
          {shots[0] && (
            <img
              src={shots[0].url}
              alt="Scanned product"
              className="mx-auto mb-4 h-44 w-full rounded-2xl object-cover"
            />
          )}
          <Gauge score={auth} color={st.c} />
          <p className="text-sm text-mute">Authenticity score</p>
          <div className="mt-2">
            <StatusBadge result={r.result} />
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              ["Confidence", Math.round((avail / 5) * 100) + "%"],
              ["Risk level", st.risk],
              ["Risk score", r.risk_score + "/100"],
            ].map(([l, v]) => (
              <div key={l} className="rounded-2xl border border-line p-3">
                <p className="text-xs text-mute">{l}</p>
                <p
                  className="font-display text-xl font-bold"
                  style={{ color: st.c }}
                >
                  {v}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {MODULES.map(([l, k, I]) => {
              let v = r.scores[k];

              // QR module not implemented yet
              if (k === "code" && !r.code) {
                v = null;
              }
              return (
                <div key={k}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <I className="h-4 w-4 text-brand-purple" />
                      {l}
                    </span>
                    <b>
                      {v == null
                        ? k === "dup"
                          ? r.code
                            ? "Not applicable"
                            : "No QR code scanned"
                          : k === "code"
                            ? "No code found"
                            : "Not available"
                        : Math.round(v * 100) + "%"}
                    </b>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                    <motion.div
                      className={cn("h-full", GRAD)}
                      initial={{ width: 0 }}
                      animate={{
                        width: v == null ? "0%" : v * 100 + "%",
                      }}
                      transition={{ duration: 0.9 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-display text-lg font-bold">
            What the label says vs the record
          </h3>
          {r.ocr?.extracted ? (
            <>
              <table className="w-full text-left text-sm">
                <thead className="text-mute">
                  <tr>
                    <th className="py-2">Field</th>
                    <th>Read from photo</th>
                    <th>Registered</th>
                    <th>Match</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([l, k, a, b]) => {
                    const ok = r.ocr.checks?.[k];
                    return (
                      <tr key={k} className="border-t border-line">
                        <td className="py-2">{l}</td>
                        <td>{a || "not read"}</td>
                        <td>{b || "none on file"}</td>
                        <td>
                          {ok === true ? (
                            <span className="flex items-center gap-1 text-genuine">
                              <CheckCircleIcon className="h-5 w-5" />
                              Match
                            </span>
                          ) : ok === false ? (
                            <span className="flex items-center gap-1 text-fake">
                              <XCircleIcon className="h-5 w-5" />
                              Differs
                            </span>
                          ) : (
                            <span className="text-mute">Not checked</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          ) : (
            <p className="text-sm text-mute">
              {r.ocr?.error
                ? "OCR could not run: " + r.ocr.error
                : "Label text was not read for this scan."}
            </p>
          )}
        </Card>
        <Card>
          <h3 className="mb-3 font-display text-lg font-bold">
            Registered product
          </h3>
          {rec ? (
            <dl className="grid grid-cols-3 gap-y-2 text-sm">
              <dt className="text-mute">Brand</dt>
              <dd className="col-span-2 font-medium">{rec.brand}</dd>
              <dt className="text-mute">Product</dt>
              <dd className="col-span-2">{rec.product_name || "—"}</dd>
              <dt className="text-mute">Category</dt>
              <dd className="col-span-2">{rec.category || "—"}</dd>
              <dt className="text-mute">Barcode</dt>
              <dd className="col-span-2">{rec.barcode}</dd>
            </dl>
          ) : (
            <p className="text-sm text-mute">
              No matching product is registered for this code.
            </p>
          )}
        </Card>
      </div>
      <Card>
        <h3 className="font-display text-lg font-bold">Why this result?</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-mute">
          {r.reasons.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <div
          className="mt-4 rounded-2xl border p-4"
          style={{ borderColor: st.c }}
        >
          <p className="font-semibold">{t("next")}</p>
          <p className="text-mute">{NEXT[r.result]}</p>
        </div>
        <div className="no-print mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={report}>
            <ArrowDownTrayIcon className="h-5 w-5" />
            {t("download")}
          </Button>
          <Button variant="glass" onClick={() => window.print()}>
            <PrinterIcon className="h-5 w-5" />
            {t("print")}
          </Button>
          <a href="#verify">
            <Button variant="glass">{t("scanAnother")}</Button>
          </a>
          <span className="ml-auto text-sm text-mute">
            {fb ? (
              "Feedback saved"
            ) : (
              <>
                Was this correct?{" "}
                {[true, false].map((ok) => (
                  <button
                    key={ok}
                    className="ml-2 rounded-xl border border-line px-3 py-1 hover:bg-surface"
                    onClick={() => send(ok)}
                  >
                    {ok ? "Yes" : "No"}
                  </button>
                ))}
              </>
            )}
          </span>
        </div>
      </Card>
    </div>
  );
}

function Activity({ history, loaded }) {
  const toast = useToast(),
    [q, setQ] = useState(""),
    [f, setF] = useState("All"),
    [sel, setSel] = useState([]),
    [cmp, setCmp] = useState(false);
  const rows = useMemo(
    () =>
      history.filter(
        (r) =>
          (f === "All" || r.result === f) &&
          (!q ||
            (r.code || "").includes(q) ||
            r.reasons.join(" ").toLowerCase().includes(q.toLowerCase())),
      ),
    [history, q, f],
  );
  const exp = () => {
    download(
      "scan-history.csv",
      "date,code,risk,result\n" +
        rows
          .map((r) =>
            [
              String(r.created_at).slice(0, 16),
              r.code || "",
              r.risk_score,
              r.result,
            ].join(","),
          )
          .join("\n"),
      "text/csv",
    );
    toast("CSV exported");
  };
  const toggle = (id) =>
    setSel((s) =>
      s.includes(id)
        ? s.filter((x) => x !== id)
        : s.length < 2
          ? [...s, id]
          : [s[1], id],
    );
  const pair = sel
    .map((id) => history.find((r) => r.id === id))
    .filter(Boolean);
  return (
    <div className="space-y-5">
      <Fade>
        <h1 className="font-display text-3xl font-bold">My activity</h1>
      </Fade>
      <Card>
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative min-w-[200px] flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-3.5 h-5 w-5 text-mute" />
            <Input
              className="pl-10"
              aria-label="Search scans"
              placeholder="Search code or reason"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by result"
            value={f}
            onChange={(e) => setF(e.target.value)}
            className="rounded-2xl border border-line bg-bg/60 px-4 py-3 text-ink"
          >
            {["All", ...Object.keys(STATUS)].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <Button
            variant="glass"
            disabled={sel.length !== 2}
            onClick={() => setCmp(true)}
          >
            <ScaleIcon className="h-5 w-5" />
            Compare ({sel.length}/2)
          </Button>
          <Button variant="glass" onClick={exp}>
            <ArrowDownTrayIcon className="h-5 w-5" />
            Export CSV
          </Button>
        </div>
        {!loaded ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : (
          rows.map((r) => (
            <label
              key={r.id}
              className="flex cursor-pointer items-center gap-3"
            >
              <input
                type="checkbox"
                aria-label={"Select scan " + (r.code || r.id) + " to compare"}
                checked={sel.includes(r.id)}
                onChange={() => toggle(r.id)}
              />
              <div className="flex-1">
                <Row r={r} />
              </div>
            </label>
          ))
        )}
        {loaded && !rows.length && (
          <div className="py-10 text-center">
            <p className="text-mute">
              {history.length ? "No matching scans." : "No scans yet."}
            </p>
            {!history.length && (
              <a href="#verify">
                <Button className="mt-3">Verify your first product</Button>
              </a>
            )}
          </div>
        )}
      </Card>
      {cmp && pair.length === 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare scans"
          className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/70 p-4"
        >
          <Card className="w-full max-w-3xl !bg-surface">
            <h3 className="mb-4 font-display text-xl font-bold">
              Compare two scans
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {pair.map((r) => (
                <div key={r.id} className="rounded-2xl border border-line p-4">
                  <p className="font-medium">{r.code || "No code"}</p>
                  <p className="text-xs text-mute">
                    {String(r.created_at).slice(0, 16).replace("T", " ")}
                  </p>
                  <p
                    className="my-2 font-display text-3xl font-bold"
                    style={{ color: STATUS[r.result].c }}
                  >
                    {r.risk_score}
                    <span className="text-sm text-mute"> /100 risk</span>
                  </p>
                  <StatusBadge result={r.result} />
                  <ul className="mt-3 list-disc pl-5 text-sm text-mute">
                    {r.reasons.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-mute">
              Risk differs by{" "}
              <b className="text-ink">
                {Math.abs(pair[0].risk_score - pair[1].risk_score)}
              </b>{" "}
              points.{" "}
              {pair[0].result === pair[1].result
                ? "Both have the same result."
                : "The results are different."}
            </p>
            <Button className="mt-4" onClick={() => setCmp(false)}>
              Close
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

function Analytics({ history }) {
  const bins = ["0-20", "21-40", "41-60", "61-80", "81-100"],
    hist = bins.map(
      (_, i) =>
        history.filter(
          (r) =>
            r.risk_score >= i * 20 + (i ? 1 : 0) && r.risk_score <= i * 20 + 20,
        ).length,
    );
  return (
    <div className="space-y-5">
      <Fade>
        <h1 className="font-display text-3xl font-bold">Analytics</h1>
      </Fade>
      {!history.length ? (
        <Card>
          <Empty t="Scan a few products to see analytics." />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <h3 className="mb-3 font-display text-lg font-bold">
              Results split
            </h3>
            <div className="mx-auto max-w-xs">
              <Donut h={history} />
            </div>
          </Card>
          <Card>
            <h3 className="mb-3 font-display text-lg font-bold">
              Scans per day
            </h3>
            <Trend h={history} />
          </Card>
          <Card className="lg:col-span-2">
            <h3 className="mb-3 font-display text-lg font-bold">
              Risk score distribution
            </h3>
            <div role="img" aria-label="Risk score distribution of your scans">
              <Bar
                data={{
                  labels: bins,
                  datasets: [
                    {
                      label: "Scans",
                      data: hist,
                      backgroundColor: [
                        "#10B981",
                        "#06B6D4",
                        "#2563EB",
                        "#F59E0B",
                        "#EF4444",
                      ],
                      borderRadius: 10,
                    },
                  ],
                }}
                options={{
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                }}
              />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function Profile({ user, history, signOut }) {
  const [prefs, setPrefs] = useState({
    alerts: true,
    dark: matchMedia("(prefers-color-scheme: dark)").matches,
  });
  const flip = (k) => {
    const v = !prefs[k];
    setPrefs({ ...prefs, [k]: v });
    if (k === "dark")
      document.documentElement.dataset.theme = v ? "dark" : "light";
  };
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Fade>
        <Card className="flex items-center gap-5">
          <span
            className={cn(
              "grid h-20 w-20 place-items-center rounded-full font-display text-3xl font-bold text-white",
              GRAD,
            )}
          >
            {user.email[0].toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold">{user.email}</h1>
            <Badge color="#7C3AED">{user.role}</Badge>
            <p className="mt-1 text-sm text-mute">
              Total scans: <b className="text-ink">{history.length}</b>
            </p>
          </div>
        </Card>
      </Fade>
      <Card>
        <h3 className="mb-3 font-display text-lg font-bold">
          Account settings
        </h3>
        {[
          ["alerts", "Email alerts for suspicious results"],
          ["dark", "Dark mode"],
        ].map(([k, l]) => (
          <div
            key={k}
            className="flex items-center justify-between border-b border-line py-3 last:border-0"
          >
            <span>{l}</span>
            <button
              onClick={() => flip(k)}
              className={cn(
                "h-7 w-12 rounded-full p-1 transition",
                prefs[k] ? GRAD : "bg-line",
              )}
            >
              <span
                className={cn(
                  "block h-5 w-5 rounded-full bg-white transition",
                  prefs[k] && "translate-x-5",
                )}
              />
            </button>
          </div>
        ))}
      </Card>
      <Button variant="glass" onClick={signOut} className="w-full">
        <ArrowRightOnRectangleIcon className="h-5 w-5" />
        Logout
      </Button>
    </div>
  );
}