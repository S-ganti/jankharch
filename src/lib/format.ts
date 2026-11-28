// Money and date formatting. All amounts in the data are rupees.

const CRORE = 1e7;
const LAKH = 1e5;

/** ₹12.4 Cr · ₹8.4 L · ₹84,000 */
export function inr(rs: number | undefined): string {
  if (rs == null || !Number.isFinite(rs)) return "—";
  const a = Math.abs(rs);
  if (a >= CRORE) {
    const cr = rs / CRORE;
    return `₹${cr >= 100 ? Math.round(cr).toLocaleString("en-IN") : cr.toFixed(cr >= 10 ? 1 : 2).replace(/\.?0+$/, "")} Cr`;
  }
  if (a >= LAKH) return `₹${(rs / LAKH).toFixed(1).replace(/\.0$/, "")} L`;
  return `₹${Math.round(rs).toLocaleString("en-IN")}`;
}

/** ₹8,40,00,000 */
export function inrFull(rs: number | undefined): string {
  if (rs == null || !Number.isFinite(rs)) return "—";
  return `₹${Math.round(rs).toLocaleString("en-IN")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(iso: string | undefined): string {
  if (!iso) return "undated";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function shortDate(iso: string | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${String(y).slice(2)}`;
}

const ROMAN: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function roman(n: number): string {
  let out = "";
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
