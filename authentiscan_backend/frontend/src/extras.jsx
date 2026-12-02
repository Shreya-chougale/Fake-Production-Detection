import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { Badge, Button, Card, Input, cn } from "./ui.jsx";

// ---- toasts ----
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [list, set] = useState([]);
  const push = (msg, tone = "ok") => { const id = Math.random(); set((l) => [...l, { id, msg, tone }]); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), 3500); };
  return (<ToastCtx.Provider value={push}>{children}
    <div role="status" aria-live="polite" className="fixed bottom-20 right-4 z-[70] space-y-2 md:bottom-4">{list.map((x) => <div key={x.id} className={cn("rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-xl", x.tone === "err" ? "bg-[#B91C1C]" : "bg-[#047857]")}>{x.msg}</div>)}</div></ToastCtx.Provider>);
}

export const Skeleton = ({ className }) => <div className={cn("animate-pulse rounded-2xl bg-line/60", className)} aria-hidden />;

export function CountUp({ to }) {
  const [v, setV] = useState(0);
  useEffect(() => { let raf, t0; const step = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / 700); setV(Math.round(to * p)); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf); }, [to]);
  return v;
}

// Warns about low resolution, dark, overexposed or blurry photos before upload.
export function checkQuality(file) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight, warns = [];
      if (Math.min(w, h) < 400) warns.push("Low resolution");
      const s = Math.min(1, 256 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
      const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height).data, g = []; let sum = 0;
      for (let i = 0; i < d.length; i += 4) { const y = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; g.push(y); sum += y; }
      const mean = sum / g.length; if (mean < 50) warns.push("Too dark"); if (mean > 225) warns.push("Overexposed");
      let lv = 0, n = 0; const W = c.width;
      for (let r = 1; r < c.height - 1; r++) for (let q = 1; q < W - 1; q++) { const i = r * W + q, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - W] - g[i + W]; lv += l * l; n++; }
      if (n && lv / n < 20) warns.push("Looks blurry");
      URL.revokeObjectURL(img.src); res(warns);
    };
    img.onerror = () => res([]); img.src = URL.createObjectURL(file);
  });
}

// ---- live camera with a framing guide ----
export function CameraModal({ onShot, onClose }) {
  const v = useRef(), [err, setErr] = useState("");
  useEffect(() => { let s; if (!navigator.mediaDevices?.getUserMedia) { setErr("Camera not available here. Use the upload option instead."); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((st) => { s = st; v.current.srcObject = st; v.current.play(); }).catch(() => setErr("Camera permission denied or unavailable. Use the upload option instead."));
    return () => s?.getTracks().forEach((t) => t.stop()); }, []);
  const snap = () => { const el = v.current, c = document.createElement("canvas"); c.width = el.videoWidth; c.height = el.videoHeight; c.getContext("2d").drawImage(el, 0, 0);
    c.toBlob((b) => { onShot(new File([b], "camera.jpg", { type: "image/jpeg" })); onClose(); }, "image/jpeg", 0.92); };
  return (<div role="dialog" aria-modal="true" aria-label="Camera" className="fixed inset-0 z-[80] grid place-items-center bg-black/85 p-4">
    <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-black">
      <video ref={v} playsInline muted className="aspect-[3/4] w-full object-cover" />
      <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-dashed border-white/80" />
      <p className="absolute left-0 right-0 top-3 text-center text-sm text-white">Line up the barcode and label inside the frame</p>
      {err && <p className="absolute inset-x-6 top-1/2 rounded-2xl bg-black/70 p-4 text-center text-white">{err}</p>}
      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-3"><Button variant="glass" onClick={onClose} className="text-white">Cancel</Button><Button onClick={snap} disabled={!!err}>Capture</Button></div></div></div>);
}

// ---- admin: trusted products, statistics, feedback review ----
export function Admin({ user }) {
  const toast = useToast(), empty = { barcode: "", brand: "", product_name: "", category: "cosmetics", batch_no: "", mfg_date: "", exp_date: "" };
  const [list, setList] = useState(null), [stats, setStats] = useState(null), [fb, setFb] = useState([]), [f, setF] = useState(empty);
  const load = () => { api("/products").then(setList).catch((e) => toast(e.message, "err")); api("/stats").then(setStats).catch(() => {}); api("/feedback").then(setFb).catch(() => {}); };
  useEffect(() => { if (user.role === "admin") load(); }, []);
  if (user.role !== "admin") return <Card><p className="py-8 text-center text-mute">Admin access required. Register with an admin email.</p></Card>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async () => { try { await api("/products", { method: "POST", json: f }); setF(empty); toast("Product added"); load(); } catch (e) { toast(e.message, "err"); } };
  const del = async (id) => { await api("/products/" + id, { method: "DELETE" }); toast("Product deleted"); load(); };
  return (<div className="space-y-5"><h1 className="font-display text-3xl font-bold">Admin</h1>
    {stats && <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><Card><p className="text-sm text-mute">Verifications</p><p className="font-display text-3xl font-bold">{stats.total}</p></Card>{Object.entries(stats.by_result).map(([k, v]) => <Card key={k}><p className="text-sm text-mute">{k}</p><p className="font-display text-3xl font-bold">{v}</p></Card>)}<Card><p className="text-sm text-mute">“Incorrect” feedback</p><p className="font-display text-3xl font-bold">{stats.negative_feedback}</p></Card></div>}
    <div className="grid gap-5 lg:grid-cols-3">
      <Card><h3 className="mb-3 font-display text-lg font-bold">Add genuine product</h3>
        {[["barcode", "Barcode / QR value *"], ["brand", "Brand *"], ["product_name", "Product name"], ["batch_no", "Batch number"]].map(([k, p]) => <Input key={k} className="mb-3" placeholder={p} aria-label={p} value={f[k]} onChange={set(k)} />)}
        <select aria-label="Category" value={f.category} onChange={set("category")} className="mb-3 w-full rounded-2xl border border-line bg-bg/60 px-4 py-3 text-ink">{["electronics", "cosmetics", "medicine", "fashion", "food"].map((c) => <option key={c}>{c}</option>)}</select>
        <label className="text-xs text-mute">Expiry date<Input type="date" className="mb-3" value={f.exp_date} onChange={set("exp_date")} /></label>
        <Button className="w-full" onClick={add} disabled={!f.barcode || !f.brand}>Add product</Button></Card>
      <Card className="overflow-x-auto lg:col-span-2"><h3 className="mb-3 font-display text-lg font-bold">Trusted products ({list?.length ?? "…"})</h3>
        <table className="w-full text-left text-sm"><thead className="text-mute"><tr><th className="py-2">Barcode</th><th>Brand</th><th>Name</th><th /></tr></thead>
          <tbody>{(list || []).map((p) => <tr key={p.id} className="border-t border-line"><td className="py-2 pr-2">{p.barcode}</td><td>{p.brand}</td><td className="max-w-[200px] truncate">{p.product_name}</td><td><Button variant="ghost" className="px-2 py-1 text-sm text-fake" onClick={() => del(p.id)} aria-label={"Delete " + p.barcode}>Delete</Button></td></tr>)}</tbody></table></Card></div>
    <Card><h3 className="mb-3 font-display text-lg font-bold">Feedback review</h3>{!fb.length ? <p className="text-mute">No feedback yet.</p> : fb.map((x) => <div key={x.id} className="flex items-center justify-between border-t border-line py-2 text-sm"><span>{x.code || "no code"} · {x.result}</span><Badge color={x.is_correct ? "#047857" : "#B91C1C"}>{x.is_correct ? "Marked correct" : "Marked incorrect"}</Badge></div>)}</Card></div>);
}
