// shadcn/ui-style primitives (Button, Card, Input, Badge) written by hand with Tailwind.
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { CheckCircleIcon, ExclamationTriangleIcon, XCircleIcon } from "@heroicons/react/24/solid";
import { useT } from "./i18n.js";
export const cn = (...a) => twMerge(clsx(a));
// c = chart colour, bg = darker badge shade (white text stays readable), k = translation key
export const STATUS = { "Likely Genuine": { c: "#10B981", bg: "#047857", k: "genuine", risk: "Low risk", I: CheckCircleIcon }, "Potentially Suspicious": { c: "#F59E0B", bg: "#B45309", k: "suspicious", risk: "Medium risk", I: ExclamationTriangleIcon }, "Unable to Verify": { c: "#EF4444", bg: "#B91C1C", k: "unverified", risk: "High risk", I: XCircleIcon } };
export const StatusBadge = ({ result }) => { const t = useT(), s = STATUS[result], I = s.I; return <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-white" style={{ background: s.bg }}><I className="h-4 w-4" aria-hidden />{t(s.k)}</span>; };
export const Card = ({ className, ...p }) => <div className={cn("rounded-2xl border border-line bg-surface/60 p-6 shadow-xl shadow-brand-purple/5 backdrop-blur-xl", className)} {...p} />;
export const Button = ({ variant = "gradient", className, ...p }) => (
  <button className={cn("inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 font-semibold transition-all duration-300 hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60",
    variant === "gradient" ? "bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan bg-[length:200%_100%] text-white shadow-lg shadow-brand-purple/30 hover:bg-right" : variant === "glass" ? "border border-line bg-surface/50 text-ink hover:bg-surface/90" : "text-mute hover:text-ink", className)} {...p} />);
export const Input = ({ className, ...p }) => <input className={cn("w-full rounded-2xl border border-line bg-bg/60 px-4 py-3 text-ink outline-none transition placeholder:text-mute focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/30", className)} {...p} />;
export const Badge = ({ color, children }) => <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-white" style={{ background: color }}>{children}</span>;
