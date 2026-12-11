import { useEffect, useRef, useState } from "react";
import { Copy, Printer, X } from "lucide-react";
import type { Order, AppSettings } from "./lib/types";

type ClipboardTask = ReturnType<typeof startInvoiceClipboardTask>;
export function startInvoiceClipboardTask() {
  let provideImage!: (blob: Blob) => void;
  let rejectImage!: (error: unknown) => void;
  const image = new Promise<Blob>((resolve, reject) => { provideImage = resolve; rejectImage = reject; });
  let promise: Promise<void>;
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("Browser belum mengizinkan salin gambar. Tekan tombol salin struk.");
    promise = navigator.clipboard.write([new ClipboardItem({ "image/png": image })]);
  } catch (error) { rejectImage(error); promise = Promise.reject(error); }
  void promise.catch(() => {});
  return { promise, provideImage, rejectImage };
}

async function renderReceipt(order: Order, settings: AppSettings | null) {
  const width = 1000;
  const payment = order.payments?.at(-1);
  const lines = 5 + order.items.length + (payment ? 3 : 0);
  const height = Math.max(1360, 780 + lines * 42);
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Gambar struk tidak dapat dibuat.");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.translate(width / 2, height / 2); ctx.rotate(-Math.PI / 7); ctx.globalAlpha = .06; ctx.fillStyle = "#176344"; ctx.font = "bold 42px Arial";
  for (let y = -height; y < height; y += 150) for (let x = -width; x < width; x += 300) ctx.fillText("ankidz edit", x, y);
  ctx.restore();
  try { const logo = new Image(); logo.src = "/ankidz-logo.png"; await logo.decode(); ctx.drawImage(logo, 72, 30, 290, 100); } catch { ctx.fillStyle = "#173b2c"; ctx.font = "bold 60px Arial"; ctx.fillText("ankidz", 72, 100); }
  const paid = order.payments?.reduce((sum, p) => sum + Number(p.amount_applied), 0) || 0;
  const due = Math.max(0, Number(order.total_amount) - paid);
  ctx.textAlign = "right"; ctx.fillStyle = due === 0 ? "#10966f" : "#c94343"; ctx.font = "bold 22px Arial"; ctx.fillText(due === 0 ? "LUNAS" : paid > 0 ? "BELUM LUNAS" : "MENUNGGU PEMBAYARAN", 928, 72);
  ctx.fillStyle = "#626976"; ctx.font = "18px Arial"; ctx.fillText(new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(payment?.created_at || order.created_at)) + " WIB", 928, 104);
  ctx.textAlign = "left"; ctx.fillStyle = "#59616c"; ctx.font = "16px Arial"; ctx.fillText("WhatsApp: " + (settings?.cs_whatsapp || "Ankidz Edit"), 72, 166);
  ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(72, 194); ctx.lineTo(928, 194); ctx.strokeStyle = "#cfd3d9"; ctx.stroke(); ctx.setLineDash([]);
  const rp = (n: number) => "Rp" + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Math.round(n)) + ",-";
  ctx.textAlign = "center"; ctx.fillStyle = "#101418"; ctx.font = "bold 88px Arial"; ctx.fillText(order.order_code, 500, 315);
  ctx.fillStyle = due === 0 ? "#10966f" : "#c94343"; ctx.font = "bold 62px Arial"; ctx.fillText(rp(order.total_amount), 500, 410);
  let y = 500;
  const metadata: [string, string][] = [["Pelanggan", order.customer?.name || "—"], ["WhatsApp", order.customer?.whatsapp || "—"], ["Institusi", order.customer?.campus?.name || "—"], ["Jurusan", order.customer?.major?.name || "—"], ["Kode referensi", order.ref_code || "—"]];
  for (const [label, value] of metadata) { ctx.textAlign = "left"; ctx.fillStyle = "#727782"; ctx.font = "19px Arial"; ctx.fillText(label, 78, y); ctx.textAlign = "right"; ctx.fillStyle = "#303646"; ctx.font = "bold 19px Arial"; ctx.fillText(value, 922, y); y += 45; }
  ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(78, y); ctx.lineTo(922, y); ctx.strokeStyle = "#9a9ca4"; ctx.stroke(); ctx.setLineDash([]); y += 40;
  for (const item of order.items) { ctx.textAlign = "left"; ctx.fillStyle = "#30333d"; ctx.font = "19px monospace"; ctx.fillText(`${item.name.toUpperCase()} (${item.qty}x) (${rp(item.unit_price)})`, 78, y, 640); ctx.textAlign = "right"; ctx.fillText(rp(item.line_total), 922, y); y += 40; }
  ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(78, y); ctx.lineTo(922, y); ctx.strokeStyle = "#9a9ca4"; ctx.stroke(); ctx.setLineDash([]); y += 38;
  const ledger: [string, number][] = [["SUBTOTAL", Number(order.subtotal)], ["DISKON", Number(order.discount_amount)], ["TOTAL TAGIHAN", Number(order.total_amount)]];
  if (payment) ledger.push(["BAYAR (" + [...new Set(payment.tenders.map(t => t.method.toUpperCase()))].join(" + ") + ")", Number(payment.amount_received)], ["MASUK TAGIHAN", Number(payment.amount_applied)], ["KEMBALI", Number(payment.change_amount)]);
  ledger.push(["SUDAH DIBAYAR", paid], ["SISA TAGIHAN", due]);
  for (const [label, amount] of ledger) { ctx.textAlign = "left"; ctx.fillStyle = "#333642"; ctx.font = label === "TOTAL TAGIHAN" ? "bold 21px monospace" : "19px monospace"; ctx.fillText(label, 78, y); ctx.textAlign = "right"; ctx.fillText(rp(amount), 922, y); y += 36; }
  y += 35; ctx.textAlign = "center"; ctx.fillStyle = "#59616c"; ctx.font = "17px Arial";
  ctx.fillText("Edit format dokumen, bukan isi, parafrase, atau argumen.", 500, y); y += 30;
  ctx.fillText("Garansi perbaikan 2 kali dalam 10 hari sejak file final dikirim.", 500, y); y += 30;
  ctx.fillText("Simpan file hasil segera setelah diterima. Terima kasih!", 500, y); y += 34;
  ctx.fillStyle = "#a54646"; ctx.font = "bold 18px Arial"; ctx.fillText("Ankidz Edit · " + (settings?.cs_whatsapp || "Layanan format dokumen"), 500, y);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Gambar struk gagal dibuat.")), "image/png"));
}

export function InvoiceModal({ order, settings, onClose, clipboardTask }: { order: Order; settings: AppSettings | null; onClose: () => void; clipboardTask?: ClipboardTask | null }) {
  const [status, setStatus] = useState("Menyiapkan struk…");
  const [preview, setPreview] = useState("");
  const copiedOnce = useRef(false);
  async function copyReceipt() {
    try { const blob = await renderReceipt(order, settings); await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); setStatus("Struk tersalin. Tekan Ctrl+V di WhatsApp."); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Struk gagal disalin."); }
  }
  useEffect(() => {
    let cancelled = false;
    void renderReceipt(order, settings).then(blob => {
      if (cancelled) return;
      setPreview(URL.createObjectURL(blob));
      if (!clipboardTask) { setStatus("Struk siap."); return; }
      clipboardTask.provideImage(blob);
      void clipboardTask.promise.then(() => { if (!cancelled) setStatus("Struk tersalin. Tekan Ctrl+V di WhatsApp."); }).catch(() => { if (!cancelled) setStatus("Pilih Salin struk untuk menyalin gambar."); });
    }).catch(error => { clipboardTask?.rejectImage(error); if (!cancelled) setStatus(error instanceof Error ? error.message : "Struk gagal dibuat."); });
    return () => { cancelled = true; };
  }, [order.id, order.payments?.length, clipboardTask]);
  useEffect(() => { if (!preview || copiedOnce.current) return; copiedOnce.current = true; return () => URL.revokeObjectURL(preview); }, [preview]);
  return <div className="modal-backdrop invoice-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="invoice-modal receipt-modal" role="dialog" aria-modal="true" aria-label={`Struk ${order.order_code}`} onKeyDown={e => { if (e.key === "Escape") onClose(); }}>
    <header><div><p className="eyebrow">STRUK ORDER</p><h2>{order.order_code}</h2></div><button className="invoice-close" onClick={onClose} aria-label="Tutup"><X size={18} /></button></header>
    <div className="thermal-preview">{preview ? <img src={preview} alt={`Pratinjau struk ${order.order_code}`} /> : <p>Membuat pratinjau…</p>}</div>
    <p className="invoice-copy-status" role="status">{status}</p><footer><button className="button button-secondary" onClick={() => void copyReceipt()}><Copy size={16} /> Salin struk</button><button className="button button-secondary" onClick={() => window.print()}><Printer size={16} /> Cetak</button><button className="button button-primary" onClick={onClose}>Selesai</button></footer>
  </section></div>;
}
