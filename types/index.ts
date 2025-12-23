export interface Profile {
  id: string;
  business_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  tax_id: string | null;
  currency: string;
  timezone: string;
  logo_url: string | null;
  tax_rate: number;
  created_at: string;
  updated_at: string;
  logo_path?: string;
}

export interface Item {
  id: string;

  name: string;
  sku: string | null;
  description: string | null;
  price: number;
  cost_price: number | null;
  category: string | null;
  image_path: string | null;
  stock: number;
  total_sold?: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "cancelled";
export type DocumentType = "invoice" | "receipt";
export type DiscountType = "fixed" | "percent";

export interface Document {
  id: string;

  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  doc_number: string;
  type: DocumentType;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_type: DiscountType | null;
  discount_value: number;
  shipping: number;
  total: number;
  notes: string | null;
  pdf_path: string | null;
  created_at: string;
  updated_at: string;
  line_items?: LineItem[];
}

export interface LineItem {
  id: string;
  document_id: string;
  item_id: string | null;
  item_name: string;
  item_sku: string | null;
  quantity: number;
  unit_price: number;
  total: number;
  created_at: string;
}

export interface DashboardStats {
  total_sales_month: number;
  pending_invoices: number;
  low_stock_items: number;
  total_items: number;
}
