import { useEffect, useRef, useState } from "react";
import { Copy, Printer, X } from "lucide-react";
import type { Order, AppSettings } from "./lib/types";
import { idr, whatsappLink } from "./lib/format";

type Props = { order: Order; settings: AppSettings | null; onClose: () => void };

export function startInvoiceClipboardTask() {
  let provideImage!: (blob: Blob) => void;
  let rejectImage!: (error: unknown) => void;
  const image = new Promise<Blob>((resolve, reject) => { provideImage = resolve; rejectImage = reject; });
  let promise: Promise<void>;
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("Browser belum mengizinkan salin gambar. Coba tombol salin invoice.");
    promise = navigator.clipboard.write([new ClipboardItem({ "image/png": image })]);
  } catch (error) { rejectImage(error); promise = Promise.reject(error); }
  void promise.catch(() => {});
  return { promise, provideImage, rejectImage };
}

async function renderInvoiceImage(order: Order, settings: AppSettings | null) {
  const canvas = invoiceCanvas(order, settings);
  const logo = new Image(); logo.src = "/ankidz-logo.png";
  try { await logo.decode(); canvas.getContext("2d")?.drawImage(logo, 56, 24, 238, 84); } catch { /* keep the text brand if logo is unavailable */ }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Gambar invoice gagal dibuat.")), "image/png"));
}

function invoiceCanvas(order: Order, settings: AppSettings | null) {
  const width = 960;
  const height = 700 + order.items.length * 64;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Gambar invoice tidak dapat dibuat.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#176344";
  ctx.fillRect(0, 0, width, 12);
  ctx.fillStyle = "#173b2c";
  ctx.font = "700 42px Arial";
  ctx.fillText("ankidz", 56, 78);
  ctx.textAlign = "right";
  ctx.fillStyle = "#64746b";
  ctx.font = "bold 25px Arial";
  ctx.fillText("INVOICE ORDER", 904, 54);
  ctx.font = "20px Arial";
  ctx.fillText(order.order_code, 904, 86);
  ctx.textAlign = "left";
  ctx.fillStyle = "#64746b";
  ctx.font = "19px Arial";
  ctx.fillText(`Tanggal: ${new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(order.created_at))} WIB`, 56, 130);
  ctx.fillText(`Pelanggan: ${order.customer?.name || "—"}`, 56, 169);
  ctx.fillText(`WhatsApp: ${order.customer?.whatsapp || "—"}`, 56, 205);
  ctx.fillText(`Institusi: ${order.customer?.campus?.name || "—"}`, 56, 241);
  ctx.fillText(`Jurusan: ${order.customer?.major?.name || "—"}`, 500, 241);
  ctx.fillText(`Referensi: ${order.ref_code || "—"}`, 500, 205);
  ctx.strokeStyle = "#dce5de";
  ctx.beginPath(); ctx.moveTo(56, 272); ctx.lineTo(904, 272); ctx.stroke();
  ctx.fillStyle = "#738178";
  ctx.font = "bold 16px Arial";
  ctx.fillText("LAYANAN", 56, 307);
  ctx.fillText("JUMLAH", 605, 307);
  ctx.textAlign = "right"; ctx.fillText("TOTAL", 904, 307); ctx.textAlign = "left";
  let y = 353;
  for (const item of order.items) {
    ctx.fillStyle = "#263a2e"; ctx.font = "bold 19px Arial";
    ctx.fillText(item.name, 56, y);
    ctx.fillStyle = "#65736b"; ctx.font = "16px Arial";
    ctx.fillText(`${idr(item.unit_price)} / ${item.unit_label}`, 56, y + 25);
    ctx.textAlign = "center"; ctx.fillStyle = "#263a2e"; ctx.font = "19px Arial";
    ctx.fillText(`${item.qty} ${item.unit_label}`, 670, y + 5); ctx.textAlign = "right";
    ctx.fillText(idr(item.line_total), 904, y + 5); ctx.textAlign = "left";
    y += 64;
  }
  y += 10;
  ctx.strokeStyle = "#aebdb3"; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(56, y); ctx.lineTo(904, y); ctx.stroke(); ctx.setLineDash([]);
  y += 44;
  const amount = (label: string, value: number, strong = false) => {
    ctx.fillStyle = strong ? "#173b2c" : "#58665e"; ctx.font = `${strong ? "bold" : "normal"} ${strong ? 25 : 19}px Arial`;
    ctx.textAlign = "left"; ctx.fillText(label, 56, y); ctx.textAlign = "right"; ctx.fillText(idr(value), 904, y); y += strong ? 46 : 35;
  };
  amount("Subtotal", Number(order.subtotal));
  if (Number(order.discount_amount) > 0) amount("Diskon referral", -Number(order.discount_amount));
  amount("TOTAL TAGIHAN", Number(order.total_amount), true);
  ctx.textAlign = "left"; ctx.fillStyle = "#58665e"; ctx.font = "18px Arial";
  ctx.fillText(`Pembayaran: ${settings?.qris_note || "Silakan scan QRIS yang kami kirim."}`, 56, y + 8, 840);
  ctx.fillStyle = "#77847b"; ctx.font = "16px Arial";
  ctx.fillText("Layanan ini mencakup pemformatan dokumen, bukan penulisan atau parafrase isi.", 56, y + 51, 840);
  ctx.fillText("Garansi perbaikan hasil edit 2 kali dalam 10 hari sejak file final dikirim.", 56, y + 80, 840);
  ctx.fillText("Simpan file hasil segera setelah diterima. Terima kasih telah menggunakan Ankidz Edit.", 56, y + 109, 840);
  return canvas;
}

export function InvoiceModal({ order, settings, onClose, clipboardTask }: Props & { clipboardTask?: ReturnType<typeof startInvoiceClipboardTask> | null }) {
  const [status, setStatus] = useState("Menyiapkan invoice…");
  const copiedOnce = useRef(false);
  async function copyInvoice() {
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("Browser belum mengizinkan salin gambar. Gunakan tombol Salin invoice.");
      const blob = await renderInvoiceImage(order, settings);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setStatus("Gambar invoice tersalin. Tekan Ctrl+V di WhatsApp Web.");
    } catch (e) { setStatus(e instanceof Error ? e.message : "Invoice gagal disalin."); }
  }
  useEffect(() => {
    if (copiedOnce.current) return;
    copiedOnce.current = true;
    if (!clipboardTask) { void copyInvoice(); return; }
    let cancelled = false;
    void renderInvoiceImage(order, settings).then(clipboardTask.provideImage, clipboardTask.rejectImage);
    void clipboardTask.promise.then(() => { if (!cancelled) setStatus("Gambar invoice tersalin. Tekan Ctrl+V di WhatsApp Web."); }).catch(() => { if (!cancelled) void copyInvoice(); });
    return () => { cancelled = true; };
  }, [order.id, clipboardTask]);
  const message = `Halo ${order.customer?.name || "Kak"}, ini invoice Ankidz Edit ${order.order_code}.\n\n${order.items.map(i => `• ${i.name} × ${i.qty} ${i.unit_label} — ${idr(i.line_total)}`).join("\n")}\n\nSubtotal: ${idr(order.subtotal)}${order.discount_amount ? `\nDiskon referral: -${idr(order.discount_amount)}` : ""}\nTotal: ${idr(order.total_amount)}\n\n${settings?.qris_note || "Silakan scan QRIS yang kami kirim."}\n\nEdit format bukan isi. Garansi perbaikan 2 kali dalam 10 hari sejak file final dikirim.`;
  return <div className="modal-backdrop invoice-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-title" onKeyDown={e => { if (e.key === "Escape") onClose(); }}>
    <header><div><p className="eyebrow">ORDER TERSIMPAN</p><h2 id="invoice-title">Invoice {order.order_code}</h2><span>Invoice siap dikirim melalui WhatsApp.</span></div><button className="invoice-close" onClick={onClose} aria-label="Tutup"><X size={18} /></button></header>
    <div className="invoice-paper"><div className="invoice-brand"><img src="/ankidz-logo.png" alt="Ankidz" /><span>INVOICE ORDER<br />{order.order_code}</span></div><div className="invoice-meta"><span>Tanggal<strong>{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(order.created_at))} WIB</strong></span><span>Kode referensi<strong>{order.ref_code || "—"}</strong></span><span>Pelanggan<strong>{order.customer?.name}</strong></span><span>WhatsApp<strong>{order.customer?.whatsapp}</strong></span><span>Institusi<strong>{order.customer?.campus?.name || "—"}</strong></span><span>Jurusan<strong>{order.customer?.major?.name || "—"}</strong></span></div>
      <div className="invoice-lines"><div className="invoice-table-head"><b>Layanan</b><b>Jumlah</b><b>Total</b></div>{order.items.map((item, i) => <div className="invoice-line" key={`${item.service_id}-${i}`}><span><strong>{item.name}</strong><small>{idr(item.unit_price)} / {item.unit_label}</small></span><span>{item.qty} {item.unit_label}</span><strong>{idr(item.line_total)}</strong></div>)}</div>
      <div className="invoice-totals"><span>Subtotal<strong>{idr(order.subtotal)}</strong></span>{order.discount_amount > 0 && <span>Diskon referral<strong>−{idr(order.discount_amount)}</strong></span>}<span className="invoice-grand-total">Total tagihan<strong>{idr(order.total_amount)}</strong></span></div>
      <div className="invoice-note"><p>{settings?.qris_note || "Silakan scan QRIS yang kami kirim."}</p><p>Edit format bukan isi, parafrase atau argumen. Garansi perbaikan hasil edit 2 kali dari file yang kami kirim dalam 10 hari.</p><small>File hasil harap segera disimpan. · CS: {settings?.cs_whatsapp || "WhatsApp Ankidz Edit"}</small></div></div>
    <p className="invoice-copy-status" role="status">{status}</p><footer><button className="button button-secondary" onClick={() => void copyInvoice()}><Copy size={15} /> Salin invoice</button><button className="button button-secondary" onClick={() => window.print()}><Printer size={15} /> Cetak</button><a className="button button-primary" href={whatsappLink(order.customer?.whatsapp || "", message)} target="_blank" rel="noreferrer">Buka WhatsApp</a></footer>
  </section></div>;
}
