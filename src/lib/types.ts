export type OrderStatus = "in_progress" | "preview_sent" | "paid_and_delivered";
export type CashbackStatus = "not_eligible" | "pending_delivery" | "ready_for_payout" | "paid";

export type Service = {
  id: string;
  name: string;
  unit_price: number;
  unit_label: string;
  is_active: boolean;
  sort_order: number;
};

export type Customer = {
  id: string;
  name: string;
  whatsapp: string;
  gopay_number: string | null;
  campus_id: string | null;
  major_id: string | null;
  referral_code: string | null;
  campus?: { id: string; name: string } | null;
  major?: { id: string; name: string } | null;
};

export type OrderItem = {
  service_id: string;
  name: string;
  qty: number;
  unit_price: number;
  unit_label: string;
  line_total: number;
};

export type PaymentTender = { id: string; method: "Cash" | "Transfer Bank" | "QRIS"; amount_received: number; amount_applied: number; bank_name: string | null };
export type OrderPayment = { id: string; order_id: string; amount_received: number; amount_applied: number; change_amount: number; created_at: string; tenders: PaymentTender[] };

export type Order = {
  id: string;
  order_code: string;
  ref_code: string;
  customer_id: string;
  lead_source: string;
  referred_by_code: string | null;
  referrer_customer_id: string | null;
  items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  cashback_amount: number;
  cashback_status: CashbackStatus;
  cashback_paid_at: string | null;
  status: OrderStatus;
  revision_count: number;
  delivered_at: string | null;
  notes: string | null;
  created_at: string;
  customer?: Customer;
  referrer?: Customer;
  payments?: OrderPayment[];
};

export type AppSettings = {
  id: number;
  mov_amount: number;
  friend_discount: number;
  referrer_cashback: number;
  cs_whatsapp: string;
  qris_note: string;
};

export type Lookup = { id: string; name: string };
