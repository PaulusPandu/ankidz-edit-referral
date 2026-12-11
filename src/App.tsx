import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowRight, ArrowUpRight, BadgePercent, Banknote,
  BookOpenCheck, Building2, CalendarClock, Check, CheckCircle2, ChevronDown,
  CircleDollarSign, Clipboard, Clock3, CreditCard, FileCheck2,
  FileText, GraduationCap, LayoutDashboard, LoaderCircle, LogOut, MessageCircle,
  Plus, RefreshCw, Search, Settings2, ShieldCheck, ShoppingBag,
  Smartphone, Sparkles, Sun, Moon, Tag, Users, Wallet, X,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { hasSupabaseConfig, supabase } from "./lib/supabase";
import { idr, normalizeWhatsapp, shortDate, whatsappLink } from "./lib/format";
import type { AppSettings, Customer, Lookup, Order, OrderPayment, OrderStatus, Service } from "./lib/types";
import { InvoiceModal, startInvoiceClipboardTask } from "./InvoiceModal";
import { PaymentModal } from "./PaymentModal";

const statusLabels: Record<OrderStatus, string> = {
  in_progress: "In Progress",
  preview_sent: "Preview Sent",
  paid_and_delivered: "Paid & Delivered",
};
const leadSources = [
  "Repeat Order", "Referral (Teman)", "Ankidz Print Pamulang", "Ankidz Print Pakuan",
  "Ankidz Print Bogor", "Ankidz Print Depok", "Instagram", "TikTok", "Google",
  "Shopee", "Tokopedia", "Lainnya",
];

function Button({ children, variant = "primary", className = "", ...props }: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

type Theme = "dark" | "light";

function ThemeToggle({ theme, onToggle, className = "" }: { theme: Theme; onToggle: () => void; className?: string }) {
  const label = theme === "dark" ? "Mode terang" : "Mode gelap";
  const Icon = theme === "dark" ? Sun : Moon;
  return <button type="button" className={`theme-toggle ${className}`} onClick={onToggle} aria-label={`Aktifkan ${label.toLowerCase()}`} title={label}><Icon size={16} /><span>{label}</span></button>;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState<Theme>(() => window.localStorage.getItem("ankidz-pos-theme") === "light" ? "light" : "dark");
  const [passwordSetup, setPasswordSetup] = useState(() => /(?:^|&)type=(?:invite|recovery)(?:&|$)/.test(window.location.hash.replace(/^#/, "")));
  const toggleTheme = () => setTheme(current => current === "dark" ? "light" : "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101713" : "#f4f6f3");
    window.localStorage.setItem("ankidz-pos-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && /(?:^|&)type=invite(?:&|$)/.test(window.location.hash.replace(/^#/, "")))) {
        setPasswordSetup(true);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (!hasSupabaseConfig || !supabase) return <SetupNotice theme={theme} onToggleTheme={toggleTheme} />;
  if (authLoading) return <div className="center-screen"><LoaderCircle className="spin" size={28} /></div>;
  if (passwordSetup) return <PasswordSetup theme={theme} onToggleTheme={toggleTheme} hasSession={Boolean(session)} onDone={() => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setPasswordSetup(false);
  }} />;
  if (!session) return <SignIn theme={theme} onToggleTheme={toggleTheme} />;
  return <StaffConsole session={session} theme={theme} onToggleTheme={toggleTheme} />;
}

function SetupNotice({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  return <div className="center-screen setup-screen"><ThemeToggle theme={theme} onToggle={onToggleTheme} className="auth-theme-toggle" /><div className="setup-card">
    <div className="brand-mark"><BookOpenCheck size={22} /></div>
    <p className="eyebrow">ANKIDZ EDIT · POS</p><h1>Hubungkan database</h1>
    <p>Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> pada file lokal atau environment Cloudflare Pages, lalu muat ulang aplikasi.</p>
    <div className="setup-note"><ShieldCheck size={16} /> Login hanya tersedia untuk akun staf yang diundang.</div>
  </div></div>;
}

function SignIn({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    const { error: signInError } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) setError("Email atau kata sandi tidak sesuai, atau akun belum diaktifkan.");
    setBusy(false);
  }
  async function requestReset() {
    if (!email.trim()) { setError("Masukkan email akun terlebih dahulu."); return; }
    setBusy(true); setError(""); setNotice("");
    const { error: resetError } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    if (resetError) setError("Tautan pemulihan belum dapat dikirim. Hubungi administrator.");
    else setNotice("Jika akun tersedia, tautan pengaturan kata sandi akan dikirim ke email tersebut.");
    setBusy(false);
  }
  return <div className="auth-screen"><div className="auth-header"><div className="auth-brand">
    <div className="brand-mark"><BookOpenCheck size={22} /></div>
    <div><strong>Ankidz Edit</strong><span>Operations workspace</span></div>
  </div><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div><div className="auth-layout">
    <div className="auth-story"><div className="story-tag"><Sparkles size={14} /> Ruang kerja operasional</div>
      <h1>Semua order,<br /><em>satu alur.</em></h1>
      <p>Kelola pesanan, referral pelanggan, pembayaran, dan revisi dari satu tempat.</p>
      <div className="story-stats"><div><span>01</span><small>Order</small></div><div><span>02</span><small>Referral</small></div><div><span>03</span><small>Cashback</small></div></div>
    </div>
    <form className="auth-card" onSubmit={submit}><div className="auth-card-head"><div className="auth-icon"><ShieldCheck size={20} /></div><h2>Masuk ke akun</h2><p>Gunakan akun staf Ankidz Edit.</p></div>
      <label>Email<input autoComplete="username" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@ankidz.id" required /></label>
      <label>Kata sandi<input autoComplete="current-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Masukkan kata sandi" required /></label>
      {error && <div className="form-error">{error}</div>}
      {notice && <div className="auth-notice">{notice}</div>}
      <Button type="submit" className="auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : "Masuk"}<ArrowRight size={16} /></Button>
      <button type="button" className="auth-recovery" disabled={busy} onClick={() => void requestReset()}>Lupa atau atur kata sandi</button>
      <div className="auth-foot"><LockLabel /> Akun staf dikelola oleh administrator.</div>
    </form>
  </div><div className="auth-bottom">Ankidz Edit <span>·</span> POS & Cashback Referral</div></div>;
}

function PasswordSetup({ hasSession, onDone, theme, onToggleTheme }: { hasSession: boolean; onDone: () => void; theme: Theme; onToggleTheme: () => void }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!hasSession) { setError("Tautan tidak valid atau sudah kedaluwarsa. Minta administrator mengirim tautan baru."); return; }
    if (password.length < 8) { setError("Kata sandi harus terdiri dari minimal 8 karakter."); return; }
    if (password !== confirmPassword) { setError("Konfirmasi kata sandi belum sama."); return; }
    setBusy(true);
    const { error: updateError } = await supabase!.auth.updateUser({ password });
    if (updateError) setError("Kata sandi belum dapat disimpan. Coba lagi atau minta tautan baru.");
    else setSuccess(true);
    setBusy(false);
  }
  return <div className="auth-screen"><div className="auth-header"><div className="auth-brand">
    <div className="brand-mark"><BookOpenCheck size={22} /></div><div><strong>Ankidz Edit</strong><span>Operations workspace</span></div>
  </div><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div><div className="auth-layout auth-layout-single"><form className="auth-card" onSubmit={submit}>
    <div className="auth-card-head"><div className="auth-icon"><ShieldCheck size={20} /></div><h2>{success ? "Kata sandi tersimpan" : "Atur kata sandi"}</h2>
      <p>{success ? "Gunakan kata sandi baru untuk masuk ke POS Ankidz Edit." : "Buat kata sandi pribadi untuk akun staf Anda."}</p></div>
    {!success && <>
      <label>Kata sandi baru<input autoComplete="new-password" type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 8 karakter" required /></label>
      <label>Ulangi kata sandi<input autoComplete="new-password" type="password" minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Masukkan kembali kata sandi" required /></label>
      {error && <div className="form-error">{error}</div>}
      <Button type="submit" className="auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : "Simpan kata sandi"}<ArrowRight size={16} /></Button>
    </>}
    {success && <Button type="button" className="auth-submit" onClick={onDone}>Lanjut masuk<ArrowRight size={16} /></Button>}
    <div className="auth-foot"><LockLabel /> Jangan bagikan tautan atau kata sandi.</div>
  </form></div><div className="auth-bottom">Ankidz Edit <span>·</span> POS & Cashback Referral</div></div>;
}

function LockLabel() { return <><ShieldCheck size={14} /><span>Akses terbatas</span></>; }

type PageKey = "dashboard" | "pos" | "orders" | "cashback" | "analytics" | "settings";
type WorkspaceData = { services: Service[]; settings: AppSettings | null; campuses: Lookup[]; majors: Lookup[]; customers: Customer[]; orders: Order[]; leads: ReferralLead[] };
type ReferralLead = { id: string; prospect_name: string; prospect_whatsapp: string; referral_code: string; status: string; created_at: string; order_id: string | null; referrer_customer_id: string };

function StaffConsole({ session, theme, onToggleTheme }: { session: Session; theme: Theme; onToggleTheme: () => void }) {
  const [page, setPage] = useState<PageKey>("pos");
  const [data, setData] = useState<WorkspaceData>({ services: [], settings: null, campuses: [], majors: [], customers: [], orders: [], leads: [] });
  const [staffRole, setStaffRole] = useState("staff");
  const [staffName, setStaffName] = useState(session.user.email || "Staf");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [invoiceFor, setInvoiceFor] = useState<Order | null>(null);
  const [invoiceClipboardTask, setInvoiceClipboardTask] = useState<ReturnType<typeof startInvoiceClipboardTask> | null>(null);
  const [paymentFor, setPaymentFor] = useState<Order | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    setLoadError("");
    const profile = await supabase.from("staff_members").select("display_name, role, is_active").eq("user_id", session.user.id).maybeSingle();
    if (profile.error || !profile.data?.is_active) {
      setLoadError("Akun ini belum terdaftar sebagai staf aktif. Minta owner mengaktifkan akses Anda.");
      await supabase.auth.signOut(); setLoading(false); return;
    }
    const [services, settings, campuses, majors, customers, orderRows, leads, paymentRows] = await Promise.all([
      supabase.from("services").select("id,name,unit_price,unit_label,is_active,sort_order").order("sort_order"),
      supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("campuses").select("id,name").order("name"),
      supabase.from("majors").select("id,name").order("name"),
      supabase.from("customers").select("id,name,whatsapp,gopay_number,campus_id,major_id,referral_code,campus:campuses(id,name),major:majors(id,name)").order("created_at", { ascending: false }).limit(1000),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(1000),
      profile.data.role === "owner"
        ? supabase.from("referral_leads").select("id,prospect_name,prospect_whatsapp,referral_code,status,created_at,order_id,referrer_customer_id").order("created_at", { ascending: false }).limit(1000)
        : Promise.resolve({ data: [], error: null }),
      supabase.from("order_payments").select("id,order_id,amount_received,amount_applied,change_amount,created_at").order("created_at"),
    ]);
    const tenderRows = paymentRows.data?.length ? await supabase.from("order_payment_tenders").select("id,payment_id,method,amount_received,amount_applied,bank_name").in("payment_id", paymentRows.data.map(p => p.id)) : { data: [], error: null };
    const errors = [services.error, settings.error, campuses.error, majors.error, customers.error, orderRows.error, leads.error, paymentRows.error, tenderRows.error].filter(Boolean);
    if (errors.length) setLoadError(errors[0]?.message || "Gagal memuat data.");
    setStaffRole(profile.data.role);
    setStaffName(profile.data.display_name || session.user.email || "Staf");
    const rawCustomers = (customers.data || []) as unknown as Customer[];
    const customerMap = new Map(rawCustomers.map(c => [c.id, c]));
    const paymentsByOrder = new Map<string, OrderPayment[]>();
    for (const row of paymentRows.data || []) {
      const payment = { ...row, tenders: (tenderRows.data || []).filter(t => t.payment_id === row.id) } as unknown as OrderPayment;
      paymentsByOrder.set(row.order_id, [...(paymentsByOrder.get(row.order_id) || []), payment]);
    }
    const orders = ((orderRows.data || []) as unknown as Order[]).map(order => ({
      ...order, customer: customerMap.get(order.customer_id), referrer: order.referrer_customer_id ? customerMap.get(order.referrer_customer_id) : undefined, payments: paymentsByOrder.get(order.id) || [],
    }));
    setData({
      services: (services.data || []) as Service[], settings: settings.data as AppSettings | null,
      campuses: (campuses.data || []) as Lookup[], majors: (majors.data || []) as Lookup[], customers: rawCustomers,
      orders, leads: (leads.data || []) as ReferralLead[],
    });
    setLoading(false);
  }, [session.user.email, session.user.id]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 3300); return () => clearTimeout(timer); }, [toast]);

  const staffAdmin = staffRole === "owner";
  const nav = [
    { key: "pos" as const, label: "Order baru", icon: ShoppingBag, group: "Workspace" },
    { key: "orders" as const, label: "Order", icon: FileText, count: data.orders.filter(o => o.status !== "paid_and_delivered").length, group: "Workspace" },
    ...(staffAdmin ? [
      { key: "dashboard" as const, label: "Ringkasan", icon: LayoutDashboard, group: "Keuangan" },
      { key: "cashback" as const, label: "Cashback", icon: Wallet, count: data.orders.filter(o => o.cashback_status === "ready_for_payout").length, group: "Keuangan" },
      { key: "analytics" as const, label: "Analitik", icon: BadgePercent, group: "Keuangan" },
      { key: "settings" as const, label: "Pengaturan", icon: Settings2, group: "Sistem" },
    ] : []),
  ];
  const pageTitle = nav.find(n => n.key === page)?.label || "Order baru";

  useEffect(() => {
    if (!staffAdmin && page !== "pos" && page !== "orders") setPage("pos");
  }, [staffAdmin, page]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && !event.ctrlKey && !event.metaKey && /^[1-6]$/.test(event.key)) {
        const target = nav[Number(event.key) - 1];
        if (target) { event.preventDefault(); setPage(target.key); setMobileMenu(false); }
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "F1") {
        event.preventDefault();
        setPage("orders");
        window.setTimeout(() => document.getElementById("order-search")?.focus(), 0);
      } else if (event.key === "F2") {
        event.preventDefault();
        setPage("pos");
        window.setTimeout(() => document.getElementById("service-search")?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [nav]);

  if (loading) return <div className="center-screen"><LoaderCircle className="spin" size={28} /></div>;
  if (loadError) return <div className="center-screen"><div className="setup-card"><ShieldCheck size={28} /><h1>Akses staf belum aktif</h1><p>{loadError}</p><Button variant="secondary" onClick={() => void supabase?.auth.signOut()}>Keluar</Button></div></div>;

  async function markPreview(order: Order) {
    const { error } = await supabase!.rpc("mark_order_preview_sent", { p_order_id: order.id });
    if (error) { setToast(error.message); return; }
    const settings = data.settings;
    const itemLines = order.items.map(item => `• ${item.name} × ${item.qty} ${item.unit_label} — ${idr(item.line_total)}`).join("\n");
    const message = `Halo ${order.customer?.name || "Kak"}, ini invoice Ankidz Edit ${order.order_code}.\n\n${itemLines}\n\nSubtotal: ${idr(order.subtotal)}${order.discount_amount ? `\nDiskon referral: -${idr(order.discount_amount)}` : ""}\nTotal: ${idr(order.total_amount)}\n\nPembayaran melalui QRIS: ${settings?.qris_note || "Silakan scan QRIS yang kami kirim."}\nSetelah pembayaran terkonfirmasi, file final akan kami kirim. Garansi revisi 10 hari maksimal 2 kali sejak file final dikirim.`;
    window.open(whatsappLink(order.customer?.whatsapp || "", message), "_blank", "noopener,noreferrer");
    setToast("Order ditandai Preview Sent."); await refresh();
  }

  async function saveOrderPayment(order: Order, tenders: { method: string; amount: string; bank: string }[]) {
    const clipboardTask = startInvoiceClipboardTask();
    const { data: paymentId, error } = await supabase!.rpc("record_order_payment", {
      p_order_id: order.id,
      p_tenders: tenders.map(tender => ({ method: tender.method, amount: tender.amount, bank_name: tender.bank || null })),
    });
    if (error) { clipboardTask.rejectImage(error); setToast(error.message); return false; }
    const { data: paymentRow, error: paymentError } = await supabase!.from("order_payments").select("id,order_id,amount_received,amount_applied,change_amount,created_at").eq("id", paymentId).single();
    const { data: tenderRows, error: tenderError } = await supabase!.from("order_payment_tenders").select("id,payment_id,method,amount_received,amount_applied,bank_name").eq("payment_id", paymentId);
    if (paymentError || tenderError || !paymentRow) {
      clipboardTask.rejectImage(paymentError || tenderError || new Error("Pembayaran tersimpan, tetapi struk tidak dapat dimuat."));
      setToast("Pembayaran tersimpan, tetapi data struk gagal dimuat. Muat ulang halaman untuk mencoba lagi."); await refresh(); return true;
    }
    const payment = { ...paymentRow, tenders: tenderRows || [] } as unknown as OrderPayment;
    const updatedOrder = { ...order, payments: [...(order.payments || []), payment] };
    setInvoiceClipboardTask(clipboardTask); setInvoiceFor(updatedOrder); setPaymentFor(null);
    setToast("Pembayaran tercatat. Pratinjau struk dibuka dan gambar disalin.");
    await refresh(); return true;
  }

  async function markDelivered(order: Order) {
    const paid = (order.payments || []).reduce((sum, payment) => sum + Number(payment.amount_applied), 0);
    if (paid < Number(order.total_amount)) { setToast(`Pembayaran belum lunas. Sisa ${idr(Number(order.total_amount) - paid)} harus dicatat terlebih dahulu.`); return; }
    if (!window.confirm(`Pastikan pembayaran ${idr(order.total_amount)} sudah diterima penuh dan file final sudah dikirim.`)) return;
    const { error } = await supabase!.rpc("mark_order_paid_and_delivered", { p_order_id: order.id });
    if (error) { setToast(error.message); return; }
    const { data: updatedCustomer, error: customerError } = await supabase!.from("customers").select("referral_code").eq("id", order.customer_id).single();
    if (customerError) { setToast(`Order selesai, tetapi kode referral gagal dimuat: ${customerError.message}`); await refresh(); return; }
    const referralCode = updatedCustomer.referral_code || "kode referral Anda";
    const friendDiscount = idr(data.settings?.friend_discount ?? 5000);
    const minimumOrder = idr(data.settings?.mov_amount ?? 40000);
    const referrerCashback = idr(data.settings?.referrer_cashback ?? 10000);
    const msg = `Halo ${order.customer?.name || "Kak"}, pembayaran order ${order.order_code} sudah kami terima. File final sudah dikirim. Garansi revisi berlaku 10 hari, maksimal 2 kali, sejak hari ini.\n\nKode referral Anda: ${referralCode}. Bagikan ke teman untuk diskon ${friendDiscount} pada pesanan pertama dengan minimum order ${minimumOrder}. Anda mendapat cashback GoPay ${referrerCashback} setelah pesanan teman lunas dan file final dikirim.`;
    window.open(whatsappLink(order.customer?.whatsapp || "", msg), "_blank", "noopener,noreferrer");
    let referralCopied = true;
    try { await navigator.clipboard.writeText(`Butuh bantuan format skripsi atau jurnal? Chat Ankidz Edit di ${whatsappLink(settingsNumber(data.settings), "").split("?")[0]}. Sebutkan kode ${referralCode} untuk diskon ${friendDiscount} pada pesanan pertama, minimum order ${minimumOrder}. Teman yang membagikan kode ini mendapat cashback GoPay ${referrerCashback} setelah pesananmu lunas dan file final dikirim.`); }
    catch { referralCopied = false; }
    await refresh();
    setToast(referralCopied ? "Pesanan selesai. Pesan referral dibuka dan teks promo disalin." : "Pesanan selesai dan WhatsApp dibuka. Salin teks referral secara manual jika diperlukan.");
  }

  async function recordRevision(order: Order) {
    const { error } = await supabase!.rpc("record_order_revision", { p_order_id: order.id });
    if (error) setToast(error.message); else { setToast("Revisi dicatat."); await refresh(); }
  }

  async function payReferrer(referrerId: string, name: string, total: number) {
    if (!window.confirm(`Sudah mengirim ${idr(total)} melalui GoPay kepada ${name}? Hanya konfirmasi setelah transfer eksternal selesai.`)) return;
    const { error } = await supabase!.rpc("mark_cashback_paid_for_referrer", { p_referrer_customer_id: referrerId });
    if (error) { setToast(error.message); return; }
    const customer = data.customers.find(c => c.id === referrerId);
    const message = `Halo ${name}, cashback referral Ankidz Edit sebesar ${idr(total)} sudah kami kirim via GoPay. Terima kasih sudah merekomendasikan Ankidz Edit!`;
    window.open(whatsappLink(customer?.whatsapp || "", message), "_blank", "noopener,noreferrer");
    setToast("Pembayaran cashback ditandai selesai."); await refresh();
  }

  async function createOrder(payload: { customer: Record<string, unknown>; items: { service_id: string; qty: number }[]; leadSource: string; referralCode: string; notes: string }, clipboardTask: ReturnType<typeof startInvoiceClipboardTask>) {
    const { data: result, error } = await supabase!.rpc("create_order", {
      p_customer: payload.customer, p_items: payload.items, p_lead_source: payload.leadSource,
      p_referral_code: payload.referralCode || null, p_notes: payload.notes || null,
    });
    if (error) { clipboardTask.rejectImage(error); throw error; }
    const { data: saved, error: readError } = await supabase!.from("orders").select("*").eq("order_code", String(result)).single();
    if (readError || !saved) { clipboardTask.rejectImage(readError); throw readError || new Error("Order tersimpan, tetapi invoice tidak dapat dibaca."); }
    const rawCustomer = await supabase!.from("customers").select("id,name,whatsapp,gopay_number,campus_id,major_id,referral_code,campus:campuses(id,name),major:majors(id,name)").eq("id", saved.customer_id).single();
    if (rawCustomer.error) { clipboardTask.rejectImage(rawCustomer.error); throw rawCustomer.error; }
    const order = { ...saved, customer: rawCustomer.data, payments: [] } as unknown as Order;
    await refresh(); setInvoiceClipboardTask(clipboardTask); setInvoiceFor(order); setToast(`Order berhasil disimpan: ${String(result)}`);
    return order;
  }

  async function createReferralLead(payload: { name: string; whatsapp: string; code: string; campusId: string | null; majorId: string | null }) {
    const { error } = await supabase!.rpc("record_referral_lead", {
      p_prospect_name: payload.name, p_prospect_whatsapp: normalizeWhatsapp(payload.whatsapp), p_referral_code: payload.code,
      p_campus_id: payload.campusId, p_major_id: payload.majorId,
    });
    if (error) throw error;
    await refresh(); setToast("Prospek referral dicatat.");
  }

  async function addLookup(table: "campuses" | "majors", name: string) {
    const { error } = await supabase!.from(table).insert({ name: name.trim() });
    if (error) throw error;
    await refresh();
  }

  async function saveSettings(settings: AppSettings) {
    const { error } = await supabase!.from("app_settings").update({
      mov_amount: settings.mov_amount, friend_discount: settings.friend_discount,
      referrer_cashback: settings.referrer_cashback, cs_whatsapp: normalizeWhatsapp(settings.cs_whatsapp), qris_note: settings.qris_note,
    }).eq("id", 1);
    if (error) throw error; await refresh(); setToast("Pengaturan disimpan.");
  }

  async function saveService(service: Service) {
    const { error } = await supabase!.from("services").update({ unit_price: service.unit_price, is_active: service.is_active }).eq("id", service.id);
    if (error) throw error; await refresh(); setToast("Harga layanan diperbarui.");
  }

  return <div className="shell">
    <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
      <div className="side-brand"><div className="brand-mark"><BookOpenCheck size={20} /></div><div><strong>Ankidz Edit</strong><span>POS · Cashback</span></div><button className="mobile-close" onClick={() => setMobileMenu(false)}><X size={18} /></button></div>
      <div className="workspace-pill"><div className="workspace-dot" /><span>Workspace utama</span><ChevronDown size={14} /></div>
      <nav className="side-nav">{nav.map((item, index) => <div key={item.key}>{item.group !== nav[index - 1]?.group && <div className="nav-label">{item.group}</div>}<button className={`nav-item ${page === item.key ? "active" : ""}`} onClick={() => { setPage(item.key); setMobileMenu(false); }}><item.icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{item.count ? <b>{item.count}</b> : null}<kbd className="nav-shortcut">Alt+{index + 1}</kbd></button></div>)}</nav>
      <div className="side-bottom"><div className="online-status"><span /> Database tersambung</div><div className="user-chip"><div className="avatar">{staffName.split(" ").map(x => x[0]).slice(0, 2).join("").toUpperCase()}</div><div className="user-meta"><strong>{staffName}</strong><span>{staffRole}</span></div><button title="Keluar" onClick={() => void supabase!.auth.signOut()}><LogOut size={16} /></button></div></div>
    </aside>
    {mobileMenu && <button className="mobile-scrim" onClick={() => setMobileMenu(false)} aria-label="Tutup menu" />}
    <main className="main-area"><header className="topbar"><button className="mobile-toggle" onClick={() => setMobileMenu(true)}><Clipboard size={18} /></button><div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>{pageTitle}</strong></div><div className="topbar-right"><ThemeToggle theme={theme} onToggle={onToggleTheme} /><div className="date-chip"><CalendarClock size={15} />{new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "2-digit", month: "long" }).format(new Date())}</div><button className="refresh-btn" onClick={() => void refresh()} title="Muat ulang"><RefreshCw size={16} /></button><div className="avatar avatar-small">{staffName.slice(0, 1).toUpperCase()}</div></div></header>
      {loadError && <div className="inline-error"><X size={15} />{loadError}<button onClick={() => void refresh()}>Coba lagi</button></div>}
      <div className="page-content">
        {page === "dashboard" && staffAdmin && <Dashboard data={data} onNewOrder={() => setPage("pos")} onOpenOrders={() => setPage("orders")} onOpenCashback={() => setPage("cashback")} />}
        {page === "pos" && <NewOrder data={data} onSave={createOrder} onCreateLead={createReferralLead} onAddLookup={addLookup} toast={setToast} />}
        {page === "orders" && <Orders data={data} onPreview={markPreview} onDeliver={markDelivered} onRevision={recordRevision} onPayment={setPaymentFor} onReceipt={setInvoiceFor} />}
        {page === "cashback" && staffAdmin && <CashbackQueue data={data} onPay={payReferrer} canMarkPayout={staffAdmin} />}
        {page === "analytics" && staffAdmin && <Analytics data={data} />}
        {page === "settings" && staffAdmin && <Settings data={data} onSaveSettings={saveSettings} onSaveService={saveService} onAddLookup={addLookup} />}
      </div>
    </main>
    {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    {invoiceFor && <InvoiceModal order={invoiceFor} settings={data.settings} clipboardTask={invoiceClipboardTask} onClose={() => { setInvoiceFor(null); setInvoiceClipboardTask(null); window.setTimeout(() => document.getElementById("service-search")?.focus(), 0); }} />}
    {paymentFor && <PaymentModal order={paymentFor} onClose={() => setPaymentFor(null)} onSave={tenders => saveOrderPayment(paymentFor, tenders)} />}
  </div>;
}

function Dashboard({ data, onNewOrder, onOpenOrders, onOpenCashback }: { data: WorkspaceData; onNewOrder: () => void; onOpenOrders: () => void; onOpenCashback: () => void }) {
  const orders = data.orders;
  const jakartaDate = (value: string | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
  const today = jakartaDate(new Date());
  const todaysOrders = orders.filter(order => jakartaDate(order.created_at) === today);
  const gross = orders.reduce((sum, order) => sum + Number(order.subtotal), 0);
  const net = orders.reduce((sum, order) => sum + Number(order.total_amount), 0);
  const discounts = orders.reduce((sum, order) => sum + Number(order.discount_amount), 0);
  const paidCashback = orders.filter(o => o.cashback_status === "paid").reduce((sum, o) => sum + Number(o.cashback_amount), 0);
  const queued = orders.filter(o => o.cashback_status === "ready_for_payout").reduce((sum, o) => sum + Number(o.cashback_amount), 0);
  const delivered = todaysOrders.filter(o => o.status === "paid_and_delivered").length;
  const repeat = todaysOrders.filter(o => o.lead_source === "Repeat Order").length;
  const convertedLeads = data.leads.filter(l => l.status === "converted").length;
  const referralConversion = data.leads.length ? Math.round((convertedLeads / data.leads.length) * 100) : 0;
  const recent = orders.slice(0, 6);
  const avgOrder = orders.length ? net / orders.length : 0;
  return <>
    <div className="page-heading"><div><p className="eyebrow">DASHBOARD OPERASIONAL</p><h1>Ringkasan operasional</h1><p className="subheading">Pantau order, pendapatan, dan referral Ankidz Edit.</p></div><Button onClick={onNewOrder}><Plus size={17} /> Order baru</Button></div>
    <div className="metric-grid">
      <Metric title="Pendapatan bersih" value={idr(net)} helper={`${idr(gross)} subtotal`} icon={CircleDollarSign} tone="green" />
      <Metric title="Total diskon" value={idr(discounts)} helper="Diskon pelanggan baru" icon={BadgePercent} tone="blue" />
      <Metric title="Cashback GoPay" value={idr(paidCashback)} helper={`${idr(queued)} menunggu payout`} icon={Wallet} tone="amber" action={onOpenCashback} />
      <Metric title="Rata-rata order" value={idr(avgOrder)} helper={`${orders.length} order tercatat`} icon={ShoppingBag} tone="violet" />
    </div>
    <div className="dashboard-grid">
      <section className="panel recent-panel"><div className="panel-head"><div><h2>Order terbaru</h2><p>Aktivitas pesanan terbaru</p></div><button className="link-button" onClick={onOpenOrders}>Lihat semua <ArrowRight size={15} /></button></div>
        <OrderTable orders={recent} compact />
      </section>
      <div className="dashboard-side">
        <section className="panel funnel-panel"><div className="panel-head"><div><h2>Referral</h2><p>Performa kode teman</p></div><div className="small-icon green"><Users size={17} /></div></div>
          <div className="funnel-number">{referralConversion}<span>%</span></div><div className="funnel-caption">Konversi prospek menjadi order</div>
          <div className="funnel-track"><div style={{ width: `${Math.min(100, referralConversion)}%` }} /></div>
          <div className="funnel-foot"><span>{convertedLeads} order selesai</span><span>{data.leads.length} prospek</span></div>
        </section>
        <section className="panel mini-stats"><div className="panel-head"><div><h2>Ringkasan order</h2><p>Order masuk hari ini (WIB)</p></div><div className="small-icon blue"><FileCheck2 size={17} /></div></div>
          <div className="mini-row"><span><i className="status-dot gray" />Dalam proses</span><strong>{todaysOrders.filter(o => o.status === "in_progress").length}</strong></div>
          <div className="mini-row"><span><i className="status-dot blue" />Preview terkirim</span><strong>{todaysOrders.filter(o => o.status === "preview_sent").length}</strong></div>
          <div className="mini-row"><span><i className="status-dot green" />Selesai</span><strong>{delivered}</strong></div>
          <div className="mini-row"><span><i className="status-dot amber" />Repeat order</span><strong>{todaysOrders.length ? Math.round(repeat / todaysOrders.length * 100) : 0}%</strong></div>
        </section>
      </div>
    </div>
  </>;
}

function Metric({ title, value, helper, icon: Icon, tone, action }: { title: string; value: string; helper: string; icon: typeof CircleDollarSign; tone: string; action?: () => void }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19} /></div><p>{title}</p><strong>{value}</strong><div className="metric-helper">{helper}{action && <button onClick={action}><ArrowUpRight size={14} /></button>}</div></div>;
}

function NewOrder({ data, onSave, onCreateLead, onAddLookup, toast }: {
  data: WorkspaceData;
  onSave: (payload: { customer: Record<string, unknown>; items: { service_id: string; qty: number }[]; leadSource: string; referralCode: string; notes: string }, clipboardTask: ReturnType<typeof startInvoiceClipboardTask>) => Promise<Order>;
  onCreateLead: (payload: { name: string; whatsapp: string; code: string; campusId: string | null; majorId: string | null }) => Promise<void>;
  onAddLookup: (table: "campuses" | "majors", name: string) => Promise<void>;
  toast: (message: string) => void;
}) {
  const [whatsapp, setWhatsapp] = useState("");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [name, setName] = useState("");
  const [campusId, setCampusId] = useState("");
  const [majorId, setMajorId] = useState("");
  const [gopay, setGopay] = useState("");
  const [leadSource, setLeadSource] = useState("Lainnya");
  const [referralCode, setReferralCode] = useState("");
  const [referralOpen, setReferralOpen] = useState(false);
  const [referralResult, setReferralResult] = useState<Record<string, unknown> | null>(null);
  const [referralBusy, setReferralBusy] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [selectedServiceIndex, setSelectedServiceIndex] = useState(0);
  const [addingLookup, setAddingLookup] = useState<"campuses" | "majors" | null>(null);
  const [lookupName, setLookupName] = useState("");
  const [error, setError] = useState("");
  const whatsappRef = useRef<HTMLInputElement | null>(null);
  const serviceSearchRef = useRef<HTMLInputElement | null>(null);
  const referralCodeRef = useRef<HTMLInputElement | null>(null);
  const quantityRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const normalizedWa = normalizeWhatsapp(whatsapp);
  const activeServices = data.services.filter(s => s.is_active);
  const subtotal = activeServices.reduce((sum, service) => sum + service.unit_price * (cart[service.id] || 0), 0);
  const referralCheckKey = `${referralCode.trim().toUpperCase()}|${normalizedWa}|${subtotal}`;
  const [validatedReferralKey, setValidatedReferralKey] = useState("");
  const discountEligible = Boolean(referralResult?.discount_eligible) && validatedReferralKey === referralCheckKey;
  const cashbackAmount = Number(data.settings?.referrer_cashback ?? 10000);
  const discountAmount = discountEligible ? Number(data.settings?.friend_discount ?? 5000) : 0;
  const total = Math.max(0, subtotal - discountAmount);

  useEffect(() => {
    if (customer) return;
    if (normalizedWa.length < 10 || !normalizedWa.startsWith("62")) { setLookupBusy(false); return; }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLookupBusy(true);
      const { data: found } = await supabase!.from("customers").select("id,name,whatsapp,gopay_number,campus_id,major_id,referral_code").eq("whatsapp", normalizedWa).maybeSingle();
      if (cancelled) return;
      if (found) {
        const c = found as Customer; setCustomer(c); setName(c.name); setCampusId(c.campus_id || ""); setMajorId(c.major_id || ""); setGopay(c.gopay_number || c.whatsapp); setLeadSource("Repeat Order"); setReferralCode(""); setReferralResult(null);
      } else { setCustomer(null); setName(""); setCampusId(""); setMajorId(""); setGopay(""); setReferralCode(""); setReferralResult(null); setValidatedReferralKey(""); setLeadSource("Lainnya"); }
      setLookupBusy(false);
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [normalizedWa, customer]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F3" && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); whatsappRef.current?.focus(); whatsappRef.current?.select(); }
      else if (event.key === "F4" && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); setReferralOpen(true); window.setTimeout(() => { referralCodeRef.current?.focus(); referralCodeRef.current?.select(); }, 0); }
      else if (event.key === "F2" && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); serviceSearchRef.current?.focus(); serviceSearchRef.current?.select(); setCatalogOpen(true); }
      else if (event.key === "Enter" && event.ctrlKey && !event.altKey && !event.metaKey) { event.preventDefault(); void saveOrder(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  async function validateReferral() {
    setReferralBusy(true); setError(""); setReferralResult(null);
    setValidatedReferralKey("");
    const { data: result, error: rpcError } = await supabase!.rpc("validate_referral_code", {
      p_referral_code: referralCode.trim().toUpperCase(), p_customer_whatsapp: normalizedWa, p_subtotal: subtotal,
    });
    if (rpcError) setError(rpcError.message); else { setReferralResult(result as Record<string, unknown>); setValidatedReferralKey(referralCheckKey); }
    setReferralBusy(false);
  }

  async function recordLead() {
    try { await onCreateLead({ name, whatsapp, code: referralCode, campusId: campusId || null, majorId: majorId || null }); }
    catch (e) { setError((e as Error).message); }
  }

  async function saveOrder() {
    setBusy(true); setError("");
    let clipboardTask: ReturnType<typeof startInvoiceClipboardTask> | null = null;
    try {
      if (!name.trim()) throw new Error("Isi nama pelanggan.");
      if (!normalizedWa.startsWith("628") || normalizedWa.length < 10) throw new Error("Nomor WhatsApp harus valid dengan awalan 628.");
      if (!Object.values(cart).some(qty => qty > 0)) throw new Error("Tambahkan minimal satu layanan.");
      if (leadSource === "Referral (Teman)" && !referralCode.trim()) throw new Error("Masukkan kode referral teman.");
      if (referralCode.trim() && validatedReferralKey !== referralCheckKey) throw new Error("Periksa kembali kode referral setelah mengubah WhatsApp atau layanan.");
      clipboardTask = startInvoiceClipboardTask();
      await onSave({
        customer: { name: name.trim(), whatsapp: normalizedWa, gopay_number: normalizeWhatsapp(gopay) || normalizedWa, campus_id: campusId || null, major_id: majorId || null },
        items: Object.entries(cart).filter(([, qty]) => qty > 0).map(([service_id, qty]) => ({ service_id, qty })),
        leadSource, referralCode: referralCode.trim().toUpperCase(), notes,
      }, clipboardTask);
      setCart({}); setNotes(""); setReferralCode(""); setReferralResult(null); setCustomer(null); setWhatsapp(""); setName(""); setCampusId(""); setMajorId(""); setGopay(""); setLeadSource("Lainnya"); setValidatedReferralKey(""); setReferralOpen(false);
    } catch (e) { clipboardTask?.rejectImage(e); setError((e as Error).message); }
    setBusy(false);
  }

  async function submitLookup() {
    if (!addingLookup || !lookupName.trim()) return;
    try { await onAddLookup(addingLookup, lookupName); setLookupName(""); setAddingLookup(null); toast("Data pilihan ditambahkan."); }
    catch (e) { setError((e as Error).message); }
  }

  const filteredServices = activeServices.filter(service => service.name.toLowerCase().includes(search.trim().toLowerCase()));

  function addService(service: Service) {
    setCart(previous => ({ ...previous, [service.id]: (previous[service.id] || 0) + 1 }));
    setSearch(""); setCatalogOpen(false); setSelectedServiceIndex(0);
    window.setTimeout(() => { quantityRefs.current[service.id]?.focus(); quantityRefs.current[service.id]?.select(); }, 0);
  }

  return <>
    <section className="panel order-sheet">
      <div className="sheet-customer-grid">
        <label><span className="field-label-row">WhatsApp <kbd>F3</kbd></span><div className="input-icon-wrap"><Smartphone size={16} /><input ref={whatsappRef} autoFocus value={whatsapp} onChange={e => { setWhatsapp(e.target.value); setCustomer(null); setName(""); setCampusId(""); setMajorId(""); setGopay(""); setReferralResult(null); setValidatedReferralKey(""); }} placeholder="08xx atau 628xx" inputMode="tel" /><span className="input-suffix">{lookupBusy ? "Mencari…" : customer ? "Pelanggan lama" : normalizedWa.length >= 10 ? "Pelanggan baru" : ""}</span></div></label>
        <label>Nama pelanggan<input value={name} onChange={e => setName(e.target.value)} placeholder="Nama lengkap" /></label>
        <div className="lookup-field sheet-lookup"><label>Institusi / kampus<select value={campusId} onChange={e => setCampusId(e.target.value)}><option value="">Pilih kampus</option>{data.campuses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button title="Tambah kampus" onClick={() => { setAddingLookup("campuses"); setLookupName(""); }}>+ Tambah</button></div>
        <div className="lookup-field sheet-lookup"><label>Jurusan<select value={majorId} onChange={e => setMajorId(e.target.value)}><option value="">Pilih jurusan</option>{data.majors.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label><button title="Tambah jurusan" onClick={() => { setAddingLookup("majors"); setLookupName(""); }}>+ Tambah</button></div>
        <label>Lead<select value={leadSource} onChange={e => { setLeadSource(e.target.value); if (e.target.value === "Referral (Teman)") setReferralOpen(true); }}>{leadSources.map(source => <option key={source}>{source}</option>)}</select></label>
      </div>
      {customer && <div className="known-customer sheet-known"><CheckCircle2 size={15} /><span>Pelanggan terdaftar</span><b>{customer.referral_code || "Kode referral dibuat setelah order selesai"}</b></div>}
      {addingLookup && <div className="inline-add sheet-inline-add"><input autoFocus value={lookupName} onChange={e => setLookupName(e.target.value)} placeholder={addingLookup === "campuses" ? "Nama kampus baru" : "Nama jurusan baru"} onKeyDown={e => { if (e.key === "Enter") void submitLookup(); }} /><Button variant="secondary" onClick={() => void submitLookup()}>Simpan</Button><Button variant="ghost" onClick={() => setAddingLookup(null)}><X size={15} /></Button></div>}

      <div className="sheet-service-toolbar"><div><h2>Daftar layanan</h2></div><div className="service-search"><Search size={15} /><input id="service-search" ref={serviceSearchRef} value={search} onFocus={() => { if (search.trim()) setCatalogOpen(true); }} onBlur={() => window.setTimeout(() => setCatalogOpen(false), 140)} onChange={e => { setSearch(e.target.value); setSelectedServiceIndex(0); setCatalogOpen(Boolean(e.target.value.trim())); }} onKeyDown={e => {
          if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setSearch(""); setCatalogOpen(false); }
          else if (e.key === "ArrowDown" && filteredServices.length) { e.preventDefault(); setCatalogOpen(true); setSelectedServiceIndex(index => Math.min(index + 1, filteredServices.length - 1)); }
          else if (e.key === "ArrowUp" && filteredServices.length) { e.preventDefault(); setCatalogOpen(true); setSelectedServiceIndex(index => Math.max(index - 1, 0)); }
          else if (e.key === "Enter" && filteredServices.length) { e.preventDefault(); addService(filteredServices[selectedServiceIndex] || filteredServices[0]); }
        }} placeholder="Cari layanan · Enter untuk tambah" autoComplete="off" /><kbd>F2</kbd>
          {catalogOpen && search.trim() && <div className="service-dropdown" role="listbox" aria-label="Hasil pencarian layanan">{filteredServices.length ? filteredServices.map((service, index) => <button type="button" role="option" aria-selected={index === selectedServiceIndex} className={index === selectedServiceIndex ? "selected" : ""} key={service.id} onMouseEnter={() => setSelectedServiceIndex(index)} onMouseDown={event => event.preventDefault()} onClick={() => addService(service)}><span>{service.name}</span><small>{idr(service.unit_price)} / {service.unit_label}</small></button>) : <div className="service-dropdown-empty">Layanan tidak ditemukan.</div>}</div>}
        </div></div>
      <div className="sheet-table-wrap"><table className="sheet-table"><thead><tr><th>Layanan</th><th>Jumlah</th><th>Harga satuan</th><th>Subtotal</th><th aria-label="Hapus" /></tr></thead><tbody>
        {activeServices.filter(service => (cart[service.id] || 0) > 0).map(service => <tr key={service.id}><td><strong>{service.name}</strong><small>Per {service.unit_label}</small></td><td><input ref={el => { quantityRefs.current[service.id] = el; }} className="sheet-qty" type="number" min="0" step="any" aria-label={`Jumlah ${service.name}`} value={cart[service.id]} onChange={e => { const qty = Math.max(0, Number(e.target.value) || 0); setCart(prev => ({ ...prev, [service.id]: qty })); }} onFocus={e => e.currentTarget.select()} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); serviceSearchRef.current?.focus(); serviceSearchRef.current?.select(); } }} /></td><td>{idr(service.unit_price)}</td><td className="sheet-line-total">{idr(service.unit_price * cart[service.id])}</td><td><button className="sheet-remove" title={`Hapus ${service.name}`} aria-label={`Hapus ${service.name}`} onClick={() => setCart(prev => ({ ...prev, [service.id]: 0 }))}><X size={16} /></button></td></tr>)}
        {!Object.values(cart).some(qty => qty > 0) && <tr className="sheet-empty-row"><td colSpan={5}>Cari nama layanan di atas, lalu tekan Enter untuk menambahkan.</td></tr>}
      </tbody></table></div>

      <details className="sheet-extra"><summary>Detail tambahan <span>Nomor GoPay dan catatan editor</span></summary><div className="sheet-extra-fields"><label>Nomor GoPay<input value={gopay} onChange={e => setGopay(e.target.value)} placeholder="Kosongkan jika sama dengan WhatsApp" /></label><label>Catatan<textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Catatan untuk editor atau CS" rows={2} /></label></div></details>

      <details className="sheet-extra sheet-referral" open={referralOpen || leadSource === "Referral (Teman)"} onToggle={e => setReferralOpen(e.currentTarget.open)}><summary><span>Kode referral teman <kbd>F4</kbd></span><span>Opsional · diskon pelanggan baru {idr(data.settings?.friend_discount ?? 5000)}</span></summary><div className="sheet-referral-body"><div className="referral-input-row"><input id="referral-code" ref={referralCodeRef} value={referralCode} onChange={e => { setReferralCode(e.target.value.toUpperCase()); setReferralResult(null); setValidatedReferralKey(""); }} placeholder="Masukkan kode referral" disabled={Boolean(customer)} /><Button variant="secondary" onClick={() => void validateReferral()} disabled={referralBusy || !referralCode.trim() || Boolean(customer)}>{referralBusy ? <LoaderCircle className="spin" size={15} /> : "Cek kode"}</Button></div>{customer && <div className="tiny-warning">Pelanggan lama tidak memenuhi diskon order pertama.</div>}{referralResult && <div className={`ref-check ${discountEligible ? "valid" : "invalid"}`}>{discountEligible ? <CheckCircle2 size={14} /> : <X size={14} />}<span>{String(referralResult.message || (discountEligible ? "Kode valid. Diskon dan cashback akan dihitung." : "Kode tidak memenuhi syarat."))}</span></div>}{referralResult && !discountEligible && validatedReferralKey !== referralCheckKey && <div className="tiny-warning">WhatsApp atau layanan berubah. Periksa ulang kode referral.</div>}<small>Minimum order {idr(data.settings?.mov_amount ?? 40000)} · Cashback referrer {idr(cashbackAmount)} setelah order selesai.</small></div></details>

      {error && <div className="form-error">{error}</div>}
      {referralCode && referralResult && !customer && <Button variant="secondary" className="lead-save" onClick={() => void recordLead()} disabled={!referralResult.code_valid || !name || !normalizedWa}><Users size={15} /> Catat prospek referral</Button>}
      <div className="sheet-total-row"><div><span>Subtotal</span><strong>{idr(subtotal)}</strong>{discountAmount > 0 && <small>Diskon referral −{idr(discountAmount)}</small>}</div><div className="sheet-total"><span>Total</span><strong>{idr(total)}</strong></div><Button className="sheet-save" onClick={() => void saveOrder()} disabled={busy || subtotal === 0} title="Simpan order · Ctrl+Enter">{busy ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />} Hitung &amp; simpan <kbd>Ctrl+Enter</kbd></Button></div>
    </section>
  </>;
}

function Orders({ data, onPreview, onDeliver, onRevision, onPayment, onReceipt }: { data: WorkspaceData; onPreview: (o: Order) => Promise<void>; onDeliver: (o: Order) => Promise<void>; onRevision: (o: Order) => Promise<void>; onPayment: (o: Order) => void; onReceipt: (o: Order) => void }) {
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const filtered = data.orders.filter(order => {
    const matchesStatus = filter === "all" || order.status === filter;
    const haystack = [order.order_code, order.customer?.name, order.customer?.whatsapp, order.customer?.campus?.name].join(" ").toLowerCase();
    return matchesStatus && haystack.includes(search.toLowerCase());
  });
  return <><div className="page-heading"><div><p className="eyebrow">ORDER MANAGEMENT</p><h1>Pipeline order</h1><p className="subheading">Pantau progress, pembayaran, dan masa garansi revisi.</p></div><div className="heading-tags"><span><Clock3 size={14} />{filtered.length} order</span></div></div>
    <div className="panel order-panel"><div className="order-toolbar"><div className="filter-tabs"><button className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}>Semua <b>{data.orders.length}</b></button>{(["in_progress", "preview_sent", "paid_and_delivered"] as OrderStatus[]).map(status => <button key={status} className={filter === status ? "selected" : ""} onClick={() => setFilter(status)}>{statusLabels[status]} <b>{data.orders.filter(o => o.status === status).length}</b></button>)}</div><div className="table-search"><Search size={15} /><input id="order-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari order, WA, kampus" /></div></div>
      <OrderTable orders={filtered} onPreview={onPreview} onDeliver={onDeliver} onRevision={onRevision} onPayment={onPayment} onReceipt={onReceipt} />
      {!filtered.length && <div className="empty-state">Belum ada order yang cocok dengan filter ini.</div>}
    </div></>;
}

function OrderTable({ orders, compact = false, onPreview, onDeliver, onRevision, onPayment, onReceipt }: { orders: Order[]; compact?: boolean; onPreview?: (o: Order) => Promise<void>; onDeliver?: (o: Order) => Promise<void>; onRevision?: (o: Order) => Promise<void>; onPayment?: (o: Order) => void; onReceipt?: (o: Order) => void }) {
  return <div className="table-scroll"><table className={`data-table ${compact ? "compact" : ""}`}><thead><tr><th>Order</th><th>Pelanggan</th>{!compact && <th>Sumber</th>}<th>Jumlah</th>{!compact && <th>Pembayaran</th>}<th>Status</th>{!compact && <th>Garansi</th>}{!compact && <th>Aksi</th>}</tr></thead><tbody>{orders.map(order => { const paid = (order.payments || []).reduce((sum, payment) => sum + Number(payment.amount_applied), 0); const due = Math.max(0, Number(order.total_amount) - paid); return <tr key={order.id}><td><div className="order-code">{order.order_code}</div><small>{shortDate(order.created_at)}</small></td><td><div className="customer-table-name">{order.customer?.name || "Pelanggan"}</div><small>{order.customer?.whatsapp || "—"}</small></td>{!compact && <td>{order.referred_by_code ? <span className="source-pill referral"><Tag size={12} /> Referral</span> : <span className="source-pill">{order.lead_source}</span>}</td>}<td><strong>{idr(order.total_amount)}</strong>{order.discount_amount > 0 && <small className="discount-hint">Diskon {idr(order.discount_amount)}</small>}</td>{!compact && <td><strong>{due === 0 ? "Lunas" : paid ? `Sisa ${idr(due)}` : "Belum bayar"}</strong><small>{paid ? `Dibayar ${idr(paid)}` : ""}</small></td>}<td><StatusPill status={order.status} /></td>{!compact && <td>{order.status === "paid_and_delivered" ? <Warranty order={order} /> : <span className="muted-text">—</span>}</td>}{!compact && <td><div className="row-actions">{onReceipt && <Button variant="secondary" className="small-btn" onClick={() => onReceipt(order)}><FileText size={14} /> Struk</Button>}{order.status === "in_progress" && onPreview && <Button variant="secondary" className="small-btn" onClick={() => void onPreview(order)}><MessageCircle size={14} /> Preview</Button>}{order.status === "preview_sent" && due > 0 && onPayment && <Button variant="secondary" className="small-btn" onClick={() => onPayment(order)}><Banknote size={14} /> Catat bayar</Button>}{order.status === "preview_sent" && due === 0 && onDeliver && <Button className="small-btn" onClick={() => void onDeliver(order)}><FileCheck2 size={14} /> Lunas & kirim</Button>}{order.status === "paid_and_delivered" && order.revision_count < 2 && onRevision && <Button variant="secondary" className="small-btn" onClick={() => void onRevision(order)}><RefreshCw size={14} /> Catat revisi</Button>}</div></td>}</tr>; })}</tbody></table></div>;
}

function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`status-pill ${status}`}>{status === "in_progress" ? <Clock3 size={12} /> : status === "preview_sent" ? <ArrowUpRight size={12} /> : <CheckCircle2 size={12} />}{statusLabels[status]}</span>;
}

function Warranty({ order }: { order: Order }) {
  const deliveredAt = order.delivered_at ? new Date(order.delivered_at) : new Date(order.created_at);
  const deadline = new Date(deliveredAt.getTime() + 10 * 24 * 60 * 60 * 1000);
  const remaining = Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / 86400000));
  const active = remaining > 0 && order.revision_count < 2;
  return <div className={`warranty ${active ? "active" : "expired"}`}><span className="revision-count">{order.revision_count}/2</span><span>{active ? `${remaining} hari` : "Selesai"}</span></div>;
}

function CashbackQueue({ data, onPay, canMarkPayout }: { data: WorkspaceData; onPay: (referrerId: string, name: string, total: number) => Promise<void>; canMarkPayout: boolean }) {
  const ready = data.orders.filter(order => order.cashback_status === "ready_for_payout" && order.referrer_customer_id);
  const grouped = new Map<string, { customer: Customer | undefined; orders: Order[]; total: number }>();
  ready.forEach(order => {
    const id = order.referrer_customer_id!; const group = grouped.get(id) || { customer: order.referrer, orders: [], total: 0 };
    group.orders.push(order); group.total += Number(order.cashback_amount); grouped.set(id, group);
  });
  const paidTotal = data.orders.filter(o => o.cashback_status === "paid").reduce((sum, o) => sum + Number(o.cashback_amount), 0);
  const queueTotal = ready.reduce((sum, o) => sum + Number(o.cashback_amount), 0);
  return <><div className="page-heading"><div><p className="eyebrow">PAYOUT · SETIAP SABTU</p><h1>Cashback GoPay</h1><p className="subheading">Bayar di GoPay Merchant, lalu konfirmasi payout di sini.</p></div><div className="heading-tags"><span><CalendarClock size={14} />Payout Sabtu</span></div></div>
    <div className="payout-summary"><div className="payout-summary-icon"><Wallet size={21} /></div><div><span>Total menunggu payout</span><strong>{idr(queueTotal)}</strong><small>{ready.length} referral memenuhi syarat</small></div><div className="payout-summary-divider" /><div><span>Total sudah dibayar</span><strong>{idr(paidTotal)}</strong><small>Riwayat payout tercatat</small></div></div>
    <div className="payout-groups">{Array.from(grouped.entries()).map(([id, group]) => <section className="panel payout-card" key={id}><div className="payout-referrer"><div className="avatar avatar-referrer">{group.customer?.name?.slice(0, 1) || "?"}</div><div><strong>{group.customer?.name || "Referrer"}</strong><span><Smartphone size={13} /> {group.customer?.gopay_number || group.customer?.whatsapp || "Nomor belum tersedia"}</span></div><div className="payout-total"><small>Total cashback</small><strong>{idr(group.total)}</strong></div></div><div className="payout-order-list"><div className="payout-list-head"><span>Order referral</span><span>Cashback</span></div>{group.orders.map(order => <div className="payout-order" key={order.id}><div><strong>{order.order_code}</strong><span>{order.customer?.name || "Pelanggan"} · {shortDate(order.delivered_at)}</span></div><strong>{idr(order.cashback_amount)}</strong></div>)}</div><div className="payout-actions"><span><CheckCircle2 size={14} />Siap dibayar via GoPay Merchant</span>{canMarkPayout && <Button onClick={() => void onPay(id, group.customer?.name || "Referrer", group.total)}><Check size={16} /> Tandai sudah dibayar</Button>}</div></section>)}
      {!grouped.size && <div className="panel empty-panel"><div className="empty-illustration"><Wallet size={26} /></div><h2>Belum ada payout</h2><p>Cashback akan muncul setelah pesanan referral lunas dan file final dikirim.</p></div>}
    </div>
    <section className="panel payout-note"><div className="note-icon"><ShieldCheck size={17} /></div><div><strong>{canMarkPayout ? "Konfirmasi setelah transfer" : "Informasi payout"}</strong><p>{canMarkPayout ? "Tombol payout hanya mencatat GoPay yang sudah dikirim. Lakukan transfer terlebih dahulu dari GoPay Merchant." : "Payout dikonfirmasi oleh Owner setelah transfer GoPay dilakukan."}</p></div></section>
  </>;
}

function Analytics({ data }: { data: WorkspaceData }) {
  const orders = data.orders;
  const topCampus = new Map<string, number>(); const topMajor = new Map<string, number>();
  orders.forEach(order => {
    const campus = order.customer?.campus?.name || "Belum diisi"; const major = order.customer?.major?.name || "Belum diisi";
    topCampus.set(campus, (topCampus.get(campus) || 0) + 1); topMajor.set(major, (topMajor.get(major) || 0) + 1);
  });
  const sortMap = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const totalDiscount = orders.reduce((s, o) => s + Number(o.discount_amount), 0);
  const cashPaid = orders.filter(o => o.cashback_status === "paid").reduce((s, o) => s + Number(o.cashback_amount), 0);
  const cashQueue = orders.filter(o => o.cashback_status === "ready_for_payout").reduce((s, o) => s + Number(o.cashback_amount), 0);
  return <><div className="page-heading"><div><p className="eyebrow">DATA & PERFORMA</p><h1>Analitik</h1><p className="subheading">Ringkasan performa order, pelanggan, dan cashback.</p></div></div>
    <div className="metric-grid analytics-metrics"><Metric title="Gross revenue" value={idr(orders.reduce((s, o) => s + Number(o.subtotal), 0))} helper="Subtotal sebelum diskon" icon={ArrowUpRight} tone="green" /><Metric title="Net revenue" value={idr(orders.reduce((s, o) => s + Number(o.total_amount), 0))} helper="Nilai invoice setelah diskon" icon={Banknote} tone="blue" /><Metric title="Cashback paid / queued" value={idr(cashPaid + cashQueue)} helper={`${idr(cashPaid)} dibayar · ${idr(cashQueue)} antre`} icon={Wallet} tone="amber" /><Metric title="Referral conversion" value={`${data.leads.length ? Math.round(data.leads.filter(l => l.status === "converted").length / data.leads.length * 100) : 0}%`} helper={`${data.leads.filter(l => l.status === "converted").length} menjadi order dari ${data.leads.length} prospek`} icon={BadgePercent} tone="violet" /></div>
    <div className="analytics-grid"><Ranking title="Kampus teratas" icon={Building2} rows={sortMap(topCampus)} /><Ranking title="Jurusan teratas" icon={GraduationCap} rows={sortMap(topMajor)} /></div>
    <div className="panel analytics-breakdown"><div className="panel-head"><div><h2>Rincian insentif</h2><p>Biaya promosi dan cashback</p></div></div><div className="breakdown-row"><div><span>Diskon pelanggan baru</span><small>{orders.filter(o => o.discount_amount > 0).length} order</small></div><strong>{idr(totalDiscount)}</strong></div><div className="breakdown-row"><div><span>Cashback sudah dibayar</span><small>GoPay Merchant</small></div><strong>{idr(cashPaid)}</strong></div><div className="breakdown-row"><div><span>Cashback dalam antrean</span><small>Order Paid & Delivered</small></div><strong>{idr(cashQueue)}</strong></div></div>
  </>;
}

function Ranking({ title, icon: Icon, rows }: { title: string; icon: typeof Building2; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(row => row[1]));
  return <section className="panel ranking-panel"><div className="panel-head"><div><h2>{title}</h2><p>Berdasarkan jumlah order</p></div><div className="small-icon blue"><Icon size={17} /></div></div>{rows.length ? rows.map(([name, count], i) => <div className="ranking-row" key={name}><span className="ranking-index">{String(i + 1).padStart(2, "0")}</span><div className="ranking-content"><div><strong>{name}</strong><small>{count} order</small></div><div className="ranking-bar"><i style={{ width: `${count / max * 100}%` }} /></div></div></div>) : <div className="empty-state">Data belum tersedia.</div>}</section>;
}

function Settings({ data, onSaveSettings, onSaveService, onAddLookup }: { data: WorkspaceData; onSaveSettings: (s: AppSettings) => Promise<void>; onSaveService: (s: Service) => Promise<void>; onAddLookup: (t: "campuses" | "majors", n: string) => Promise<void> }) {
  const [settings, setSettings] = useState<AppSettings | null>(data.settings);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [lookupTab, setLookupTab] = useState<"campuses" | "majors">("campuses");
  const [newLookup, setNewLookup] = useState("");
  useEffect(() => { setSettings(data.settings); setPrices(Object.fromEntries(data.services.map(s => [s.id, s.unit_price]))); }, [data.settings, data.services]);
  async function save() {
    if (!settings) return; setSaving(true); setError("");
    try { await onSaveSettings(settings); for (const service of data.services) if (prices[service.id] !== service.unit_price) await onSaveService({ ...service, unit_price: Number(prices[service.id]) }); }
    catch (e) { setError((e as Error).message); } setSaving(false);
  }
  async function add() { if (!newLookup.trim()) return; try { await onAddLookup(lookupTab, newLookup); setNewLookup(""); } catch (e) { setError((e as Error).message); } }
  if (!settings) return <div className="panel empty-state">Pengaturan belum tersedia.</div>;
  return <><div className="page-heading"><div><p className="eyebrow">KONFIGURASI WORKSPACE</p><h1>Pengaturan</h1><p className="subheading">Kelola harga, aturan referral, dan preferensi operasional.</p></div><Button onClick={() => void save()} disabled={saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Simpan perubahan</Button></div>
    {error && <div className="form-error settings-error">{error}</div>}
    <div className="settings-grid"><section className="panel settings-panel"><div className="panel-head"><div><h2>Aturan referral</h2><p>Nilai diterapkan pada order baru</p></div><div className="small-icon green"><Tag size={17} /></div></div><div className="settings-fields"><label>Minimum order (Rp)<input type="number" min="0" value={settings.mov_amount} onChange={e => setSettings({ ...settings, mov_amount: Number(e.target.value) })} /></label><label>Diskon pelanggan baru (Rp)<input type="number" min="0" value={settings.friend_discount} onChange={e => setSettings({ ...settings, friend_discount: Number(e.target.value) })} /></label><label>Cashback referrer (Rp)<input type="number" min="0" value={settings.referrer_cashback} onChange={e => setSettings({ ...settings, referrer_cashback: Number(e.target.value) })} /></label></div><div className="settings-footnote"><ShieldCheck size={14} /> Hanya Owner yang dapat mengubah aturan.</div></section>
      <section className="panel settings-panel"><div className="panel-head"><div><h2>Kontak & pembayaran</h2><p>Dipakai pada pesan WhatsApp invoice</p></div><div className="small-icon blue"><CreditCard size={17} /></div></div><div className="settings-fields"><label>WhatsApp Ankidz Edit<input value={settings.cs_whatsapp} onChange={e => setSettings({ ...settings, cs_whatsapp: e.target.value })} placeholder="628..." /></label><label>Instruksi QRIS<textarea rows={3} value={settings.qris_note} onChange={e => setSettings({ ...settings, qris_note: e.target.value })} placeholder="Scan QRIS ini dan kirim bukti pembayaran" /></label></div></section>
      <section className="panel settings-panel settings-services"><div className="panel-head"><div><h2>Daftar layanan</h2><p>Harga dalam Rupiah, edit lalu simpan</p></div><div className="small-icon amber"><FileText size={17} /></div></div><div className="service-settings-list">{data.services.map(service => <div className="service-setting-row" key={service.id}><div><strong>{service.name}</strong><span>per {service.unit_label}</span></div><div className="service-setting-price"><span>Rp</span><input type="number" min="0" value={prices[service.id] ?? service.unit_price} onChange={e => setPrices({ ...prices, [service.id]: Number(e.target.value) })} /></div><label className="toggle-row"><input type="checkbox" checked={service.is_active} onChange={e => void onSaveService({ ...service, is_active: e.target.checked })} /><span className="toggle-track" /></label></div>)}</div></section>
      <section className="panel settings-panel"><div className="panel-head"><div><h2>Data pilihan</h2><p>Kampus dan jurusan pelanggan</p></div><div className="small-icon violet"><GraduationCap size={17} /></div></div><div className="filter-tabs lookup-tabs"><button className={lookupTab === "campuses" ? "selected" : ""} onClick={() => setLookupTab("campuses")}>Kampus</button><button className={lookupTab === "majors" ? "selected" : ""} onClick={() => setLookupTab("majors")}>Jurusan</button></div><div className="inline-add settings-add"><input value={newLookup} onChange={e => setNewLookup(e.target.value)} placeholder={lookupTab === "campuses" ? "Nama kampus baru" : "Nama jurusan baru"} onKeyDown={e => { if (e.key === "Enter") void add(); }} /><Button variant="secondary" onClick={() => void add()}><Plus size={15} /> Tambah</Button></div><div className="lookup-chip-list">{(lookupTab === "campuses" ? data.campuses : data.majors).map(item => <span key={item.id}>{item.name}</span>)}</div></section>
    </div>
  </>;
}

function settingsNumber(settings: AppSettings | null) { return settings?.cs_whatsapp || ""; }
