import type { ClassLog, Invoice, Profile, Studio } from "./data";
import { formatMoney } from "./data";

function esc(s: string | null | undefined) {
  return (s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
}
const d = (iso: string) => new Date(iso).toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric" });
const dt = (iso: string) => new Date(iso).toLocaleString("en-IE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Simple, legally-sufficient invoice for an IE/UK sole trader.
 * Shows a VAT line ONLY when the profile says VAT-registered.
 */
export function invoiceHtml(inv: Invoice, studio: Studio, logs: ClassLog[], me: Profile) {
  const rows = logs
    .slice()
    .sort((a, b) => (a.scheduled_at ?? a.taught_at).localeCompare(b.scheduled_at ?? b.taught_at))
    .map((l) => {
      const when = esc(dt(l.scheduled_at ?? l.taught_at));
      const name = l.title ? `${esc(l.title)} · ` : "";
      if (l.status === "cancelled") return `<tr><td>${when}</td><td>${name}Cancellation fee</td><td class="r">${formatMoney(l.cancellation_fee_cents, l.currency)}</td></tr>`;
      return `<tr><td>${when}</td><td>${name}Pilates class · ${l.length_min} min${l.headcount ? ` · ${l.headcount} people` : ""}</td><td class="r">${formatMoney(l.pay_cents, l.currency)}</td></tr>`;
    })
    .join("");
  const total = formatMoney(inv.total_cents, inv.currency);
  const from = [me.trading_name || me.full_name, me.trading_name && me.full_name ? `t/a ${me.full_name}` : null, me.address].filter(Boolean);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 18mm; }
    body { font: 11pt -apple-system, Helvetica, Arial, sans-serif; color: #111; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; }
    h1 { font-size: 26pt; margin: 0 0 4pt; letter-spacing: -0.5pt; }
    .muted { color: #666; }
    .grid { display: flex; gap: 40pt; margin: 24pt 0; }
    .grid div { flex: 1; } .grid h3 { font-size: 8.5pt; letter-spacing: 1pt; text-transform: uppercase; color: #888; margin: 0 0 4pt; }
    table { width: 100%; border-collapse: collapse; margin-top: 8pt; }
    th { text-align: left; font-size: 8.5pt; letter-spacing: 1pt; text-transform: uppercase; color: #888; padding: 6pt 4pt; border-bottom: 1pt solid #111; }
    td { padding: 7pt 4pt; border-bottom: 0.5pt solid #ddd; vertical-align: top; }
    .r { text-align: right; white-space: nowrap; }
    .total td { border: 0; padding-top: 12pt; font-weight: 600; font-size: 13pt; }
    .pay { margin-top: 28pt; padding: 12pt; background: #f5f5f7; border-radius: 6pt; }
    .foot { margin-top: 28pt; color: #888; font-size: 9pt; }
  </style></head><body>
    <div class="top">
      <div><h1>Invoice</h1><div class="muted">${esc(inv.number)}</div></div>
      <div class="r"><div><strong>Issued</strong> ${esc(d(inv.issued_at))}</div>${inv.due_at ? `<div><strong>Due</strong> ${esc(d(inv.due_at))}</div>` : ""}</div>
    </div>
    <div class="grid">
      <div><h3>From</h3>${from.map((l) => `<div>${esc(l)}</div>`).join("")}${me.vat_registered && me.vat_number ? `<div>VAT ${esc(me.vat_number)}</div>` : ""}</div>
      <div><h3>To</h3><div>${esc(studio.name)}</div></div>
      <div><h3>Period</h3><div>${esc(d(inv.period_start))} – ${esc(d(inv.period_end))}</div></div>
    </div>
    <table>
      <thead><tr><th>Date</th><th>Description</th><th class="r">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr class="total"><td></td><td class="r">Total due</td><td class="r">${total}</td></tr></tfoot>
    </table>
    <div class="pay">
      <strong>Pay by bank transfer</strong><br>
      ${me.iban ? `IBAN ${esc(me.iban)}` : "IBAN —"}${me.bic ? ` · BIC ${esc(me.bic)}` : ""}<br>
      <span class="muted">Reference: ${esc(inv.number)}</span>
    </div>
    <div class="foot">${me.vat_registered ? "" : "Not registered for VAT. "}${logs.length} classes. Generated with Spring Notes.</div>
  </body></html>`;
}
