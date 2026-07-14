// Indian currency + date formatting helpers

/** Format an amount in lakh as ₹X Cr / ₹X L */
export function inr(lakh: number): string {
  if (lakh >= 100) {
    const cr = lakh / 100;
    return `₹${cr >= 100 ? Math.round(cr) : cr.toFixed(1).replace(/\.0$/, "")} Cr`;
  }
  return `₹${Math.round(lakh)} L`;
}

/** Full Indian-style grouping, e.g. ₹8,40,00,000 */
export function inrFull(lakh: number): string {
  return `₹${Math.round(lakh * 100000).toLocaleString("en-IN")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(isoDate: string): string {
  const d = new Date(isoDate);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

const TODAY = new Date("2026-07-14");

export function timeAgo(isoDate: string): string {
  const days = Math.round((TODAY.getTime() - new Date(isoDate).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.round(days / 30)}mo ago`;
  return `${(days / 365).toFixed(1)}y ago`;
}

/** Distance between two canvas points, expressed in km (canvas 1000 ≈ 34 km) */
export function distanceKm(x1: number, y1: number, x2: number, y2: number): number {
  const d = Math.hypot(x1 - x2, y1 - y2) * 0.034;
  return Math.round(d * 10) / 10;
}
