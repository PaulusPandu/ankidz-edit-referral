import { useEffect, useRef, useState } from "react";
import { Banknote, Check, Plus, X } from "lucide-react";
import type { Order } from "./lib/types";
import { idr } from "./lib/format";
type Tender = { id: string; method: "" | "Cash" | "Transfer Bank" | "QRIS"; amount: string; bank: string };
const emptyTender = (): Tender => ({ id: crypto.randomUUID(), method: "", amount: "", bank: "" });
export function PaymentModal({ order, onClose, onSave }: { order: Order; onClose: () => void; onSave: (tenders: Omit<Tender, "id">[]) => Promise<boolean> }) {
  const [tenders, setTenders] = useState<Tender[]>([emptyTender()]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const methodRef = useRef<HTMLSelectElement>(null);
  const due = Math.max(0, Number(order.total_amount) - (order.payments || []).reduce((sum, payment) => sum + Number(payment.amount_applied), 0));
  const received = tenders.reduce((sum, tender) => sum + (Number(tender.amount.replace(/\D/g, "")) || 0), 0);
  useEffect(() => { methodRef.current?.focus(); }, []);
  function save() {
    if (busy) return;
    const valid = tenders.every(t => t.method && Number(t.amount.replace(/\D/g, "")) > 0 && (t.method !== "Transfer Bank" || t.bank));
    const nonCash = tenders.filter(t => t.method !== "Cash").reduce((sum, t) => sum + (Number(t.amount.replace(/\D/g, "")) || 0), 0);
    if (!valid) { setError("Lengkapi metode, nominal, dan nama bank transfer."); return; }
    if (nonCash > due) { setError("Nominal QRIS dan Transfer tidak boleh melebihi sisa tagihan."); return; }
    setError(""); setBusy(true);
    void onSave(tenders.map(({ method, amount, bank }) => ({ method, amount: amount.replace(/\D/g, ""), bank }))).then(ok => { if (!ok) setBusy(false); }).catch(e => { setError(e instanceof Error ? e.message : "Pembayaran gagal dicatat."); setBusy(false); });
  }
  return <div className="modal-backdrop"><section className="payment-modal" role="dialog" aria-modal="true" aria-label="Catat pembayaran" onKeyDown={e => { if (e.key === "Escape" && !busy) onClose(); if (e.key === "Enter" && e.ctrlKey) { e.preventDefault(); save(); } }}>
    <div className="modal-header"><div className="modal-icon"><Banknote size={20} /></div><button className="icon-btn" onClick={onClose} disabled={busy} aria-label="Tutup"><X size={18} /></button></div>
    <div className="modal-title"><h2>Catat pembayaran</h2><p>{order.order_code} · {order.customer?.name}</p></div>
    <div className="payment-balance"><span>Sisa tagihan</span><strong>{idr(due)}</strong></div>
    {(order.payments || []).length > 0 && <div className="payment-history"><strong>Pembayaran sebelumnya</strong>{order.payments!.map(payment => <div key={payment.id}><span>{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(payment.created_at))} · {payment.tenders.map(tender => tender.method === "Transfer Bank" ? `Transfer ${tender.bank_name || ""}` : tender.method).join(" + ")}</span><b>{idr(payment.amount_applied)}</b></div>)}</div>}
    <div className="edit-tender-list">{tenders.map((tender, index) => <div className="edit-tender-row" key={tender.id}>
      <select ref={index === 0 ? methodRef : undefined} aria-label={`Metode pembayaran ${index + 1}`} value={tender.method} disabled={busy} onChange={e => { const method = e.target.value as Tender["method"]; setTenders(rows => rows.map(r => r.id === tender.id ? { ...r, method, bank: "" } : r)); }}><option value="">Metode pembayaran</option><option>Cash</option><option>Transfer Bank</option><option>QRIS</option></select>
      <input aria-label={`Nominal pembayaran ${index + 1}`} inputMode="numeric" placeholder="Nominal Rp" value={tender.amount} disabled={busy} onChange={e => { const digits = e.target.value.replace(/\D/g, ""); setTenders(rows => rows.map(r => r.id === tender.id ? { ...r, amount: digits ? new Intl.NumberFormat("id-ID").format(Number(digits)) : "" } : r)); }} />
      {tender.method === "Transfer Bank" && <select aria-label="Nama bank" value={tender.bank} disabled={busy} onChange={e => setTenders(rows => rows.map(r => r.id === tender.id ? { ...r, bank: e.target.value } : r))}><option value="">Pilih bank</option>{["BCA","Mandiri","BNI","BRI","Bank lainnya"].map(bank => <option key={bank}>{bank}</option>)}</select>}
      {tenders.length > 1 && <button className="icon-btn" disabled={busy} onClick={() => setTenders(rows => rows.filter(r => r.id !== tender.id))} aria-label="Hapus metode"><X size={16} /></button>}
    </div>)}</div>
    <button className="add-tender-link" disabled={busy || tenders.length >= 5} onClick={() => setTenders(rows => [...rows, emptyTender()])}><Plus size={16} /> Tambah metode pembayaran</button>
    <div className="tender-total"><span>Total diterima</span><strong>{idr(received)}</strong></div>
    {received > due && <div className="change-box"><span>Kembalian <small>dikembalikan tunai</small></span><strong>{idr(received - due)}</strong></div>}
    {error && <div className="form-error">{error}</div>}
    <div className="modal-actions"><button className="button button-secondary" onClick={onClose} disabled={busy}>Batal</button><button className="button button-primary" onClick={save} disabled={busy}>{busy ? "Menyimpan…" : <><Check size={17} /> Simpan pembayaran <kbd>Ctrl+Enter</kbd></>}</button></div>
  </section></div>;
}
