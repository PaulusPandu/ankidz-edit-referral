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

const rp = (n: number) => "Rp" + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Math.round(n)) + ",-";
const dateTime = (value: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value)) + " WIB";

async function renderReceipt(order: Order, settings: AppSettings | null) {
  const width = 1000;
  const cardWidth = 590;
  const cardHeight = Math.round(cardWidth * 1480 / 1050);
  const items = order.items || [];
  const payments = order.payments || [];
  const paid = payments.reduce((sum, payment) => sum + Number(payment.amount_applied), 0);
  const due = Math.max(0, Number(order.total_amount) - paid);
  const ledgerRows = 3 + payments.reduce((sum, payment) => sum + 1 + (payment.tenders?.length || 0), 0) + 2;
  const estimatedContentHeight = 520 + 6 * 48 + 95 + 90 + items.length * 58 + 70 + ledgerRows * 43 + 45 + cardHeight + 240;
  const height = Math.max(1800, estimatedContentHeight);
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Gambar struk tidak dapat dibuat.");

  // Print POS uses a 1000 px receipt canvas with a minimum 1800 px run length.
  ctx.fillStyle = "#fff9e9"; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.translate(width / 2, height / 2); ctx.rotate(-Math.PI / 7); ctx.globalAlpha = .045; ctx.fillStyle = "#7157cf"; ctx.font = "bold 42px Arial";
  for (let y = -height; y < height; y += 150) for (let x = -width; x < width; x += 300) ctx.fillText("ankidz edit", x, y);
  ctx.restore();
  ctx.fillStyle = "#ffcf5c"; ctx.fillRect(0, 0, width, 18);
  try { const logo = new Image(); logo.src = "/ankidz-logo.png"; await logo.decode(); ctx.drawImage(logo, 72, 34, 290, 100); } catch { ctx.fillStyle = "#173b2c"; ctx.font = "bold 60px Arial"; ctx.fillText("ankidz", 72, 100); }
  const cs = settings?.cs_whatsapp?.trim() || "0851-1714-5673";
  ctx.textAlign = "left"; ctx.fillStyle = "#59616c"; ctx.font = "20px Arial"; ctx.fillText("WhatsApp: Ankidz Edit · " + cs, 72, 166);
  ctx.textAlign = "right"; ctx.fillStyle = due === 0 ? "#14866d" : "#d64d67"; ctx.font = "bold 24px Arial"; ctx.fillText(due === 0 ? "LUNAS" : paid > 0 ? "BELUM LUNAS" : "MENUNGGU PEMBAYARAN", 928, 70);
  ctx.fillStyle = "#59616c"; ctx.font = "19px Arial"; ctx.fillText(dateTime(order.created_at), 928, 108);
  ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(72, 194); ctx.lineTo(928, 194); ctx.strokeStyle = "#d6cbea"; ctx.stroke(); ctx.setLineDash([]);

  ctx.textAlign = "center"; ctx.fillStyle = "#293452"; ctx.font = "bold 82px Arial"; ctx.fillText(order.order_code, 500, 304, 850);
  ctx.fillStyle = "#704fe0"; ctx.font = "bold 64px Arial"; ctx.fillText(rp(order.total_amount), 500, 405);
  let y = 495;
  const metadata: [string, string][] = [
    ["Tanggal & waktu", dateTime(order.created_at)], ["Pelanggan", order.customer?.name || "—"],
    ["WhatsApp pelanggan", order.customer?.whatsapp || "—"], ["Institusi / kampus", order.customer?.campus?.name || "—"],
    ["Jurusan", order.customer?.major?.name || "—"], ["Lead", order.lead_source || "—"], ["Kode referensi", order.ref_code || "—"],
  ];
  for (const [label, value] of metadata) {
    ctx.textAlign = "left"; ctx.fillStyle = "#74758a"; ctx.font = "20px Arial"; ctx.fillText(label, 78, y);
    ctx.textAlign = "right"; ctx.fillStyle = "#293452"; ctx.font = "bold 20px Arial"; ctx.fillText(value, 922, y, 650); y += 45;
  }
  const divider = () => { ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(78, y); ctx.lineTo(922, y); ctx.strokeStyle = "#c8c2d7"; ctx.stroke(); ctx.setLineDash([]); };
  divider(); y += 40;

  // Item rows preserve the Sheet's service, quantity and unit-price fields.
  ctx.textAlign = "left"; ctx.fillStyle = "#704fe0"; ctx.font = "bold 20px Arial"; ctx.fillText("LAYANAN", 78, y);
  ctx.textAlign = "center"; ctx.fillText("JUMLAH", 620, y);
  ctx.textAlign = "right"; ctx.fillText("HARGA SATUAN", 922, y); y += 43;
  for (const item of items) {
    ctx.textAlign = "left"; ctx.fillStyle = "#293452"; ctx.font = "bold 20px Arial"; ctx.fillText(item.name, 78, y, 460);
    ctx.textAlign = "center"; ctx.font = "20px Arial"; ctx.fillText(`${item.qty} ${item.unit_label || ""}`.trim(), 620, y);
    ctx.textAlign = "right"; ctx.fillText(rp(item.unit_price), 922, y); y += 25;
    ctx.textAlign = "right"; ctx.fillStyle = "#8b5bc6"; ctx.font = "bold 19px Arial"; ctx.fillText("Subtotal " + rp(item.line_total), 922, y); y += 34;
  }
  divider(); y += 38;
  const row = (label: string, amount: number, emphasis = false) => {
    ctx.textAlign = "left"; ctx.fillStyle = emphasis ? "#293452" : "#42445b"; ctx.font = `${emphasis ? "bold " : ""}20px monospace`; ctx.fillText(label, 78, y);
    ctx.textAlign = "right"; ctx.fillText(rp(amount), 922, y); y += 40;
  };
  row("SUBTOTAL", Number(order.subtotal));
  row("DISKON", Number(order.discount_amount));
  row("TOTAL TAGIHAN", Number(order.total_amount), true);
  for (const [index, payment] of payments.entries()) {
    ctx.textAlign = "left"; ctx.fillStyle = "#704fe0"; ctx.font = "bold 17px Arial"; ctx.fillText(`PEMBAYARAN ${index + 1} · ${dateTime(payment.created_at)}`, 78, y); y += 30;
    for (const tender of payment.tenders || []) row(`${tender.method.toUpperCase()} · DITERIMA`, Number(tender.amount_received));
  }
  row("SUDAH DIBAYAR", paid);
  row("SISA TAGIHAN", due, true);

  y += 20;
  ctx.textAlign = "center"; ctx.fillStyle = "#704fe0"; ctx.font = "bold 24px Arial"; ctx.fillText("PEMBAYARAN VIA QRIS ANKIDZ EDIT", 500, y); y += 20;
  try { const qris = new Image(); qris.src = "/ankidz-qris.png"; await qris.decode(); ctx.drawImage(qris, (width - cardWidth) / 2, y, cardWidth, cardHeight); y += cardHeight + 34; }
  catch { ctx.fillStyle = "#293452"; ctx.font = "19px Arial"; ctx.fillText(settings?.qris_note || "Silakan scan QRIS yang kami kirim.", 500, y + 28); y += 55; }

  ctx.textAlign = "center"; ctx.fillStyle = "#53566c"; ctx.font = "18px Arial";
  ctx.fillText("Edit format dokumen, bukan isi, parafrase, atau argumen.", 500, y); y += 32;
  ctx.fillText("Garansi perbaikan hasil edit 2x dari file yang kami kirim dalam 10 hari,", 500, y); y += 27;
  ctx.fillText("sesuai layanan yang dibayar.", 500, y); y += 32;
  ctx.fillText("File hasil akan terhapus otomatis; harap segera disimpan.", 500, y); y += 32;
  ctx.fillText("Bisa selesai sekarang, format dokumen via WA, bayar setelah jadi.", 500, y); y += 32;
  ctx.fillStyle = "#d64d67"; ctx.font = "bold 20px Arial"; ctx.fillText("CS: " + cs, 500, y); y += 30;
  ctx.fillStyle = "#704fe0"; ctx.font = "bold 20px Arial"; ctx.fillText("ANKIDZ EDIT · LAYANAN FORMAT DOKUMEN", 500, y);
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
