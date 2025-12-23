-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'paid', 'overdue', 'cancelled');
CREATE TYPE discount_type AS ENUM ('fixed', 'percent');

-- 1. Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  business_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  tax_id TEXT,
  currency TEXT DEFAULT 'USD',
  timezone TEXT DEFAULT 'UTC',
  logo_url TEXT,
  tax_rate NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Items (Inventory)
CREATE TABLE public.items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  seller_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  sku TEXT,
  description TEXT,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  cost_price NUMERIC(10,2) CHECK (cost_price >= 0),
  category TEXT,
  image_path TEXT,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_stock_threshold INTEGER DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Documents (Invoices/Receipts unified)
CREATE TABLE public.documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  seller_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  doc_number TEXT NOT NULL,
  type TEXT CHECK (type IN ('invoice', 'receipt')) DEFAULT 'invoice',
  status invoice_status DEFAULT 'draft',
  issue_date DATE NOT NULL DEFAULT NOW()::DATE,
  due_date DATE,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax_rate NUMERIC(5,2) DEFAULT 0,
  tax_amount NUMERIC(10,2) DEFAULT 0,
  discount_type discount_type,
  discount_value NUMERIC(10,2) DEFAULT 0,
  shipping NUMERIC(10,2) DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  pdf_path TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Line Items
CREATE TABLE public.line_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  item_sku TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL,
  total NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_items_seller ON items(seller_id);
CREATE INDEX idx_items_low_stock ON items(seller_id, stock) WHERE stock <= low_stock_threshold;
CREATE INDEX idx_documents_seller ON documents(seller_id);
CREATE INDEX idx_documents_status ON documents(seller_id, status);
CREATE INDEX idx_line_items_document ON line_items(document_id);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Profiles
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Items
CREATE POLICY "Sellers can manage own items" ON items
  FOR ALL USING (seller_id = auth.uid());

-- Documents
CREATE POLICY "Sellers can manage own documents" ON documents
  FOR ALL USING (seller_id = auth.uid());

-- Line Items
CREATE POLICY "Line items follow document ownership" ON line_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = line_items.document_id
      AND documents.seller_id = auth.uid()
    )
  );

-- Triggers

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, business_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'business_name', 'My Business')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to decrement stock when document is marked as paid
CREATE OR REPLACE FUNCTION decrement_stock_on_payment()
RETURNS TRIGGER AS $$
BEGIN
  -- Only decrement if status changed to 'paid' from something else
  IF NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid') THEN
    -- Decrement stock for all line items
    UPDATE items
    SET stock = stock - line_items.quantity
    FROM line_items
    WHERE line_items.document_id = NEW.id
    AND items.id = line_items.item_id
    AND line_items.item_id IS NOT NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_decrement_stock
  AFTER UPDATE ON documents
  FOR EACH ROW
  EXECUTE FUNCTION decrement_stock_on_payment();

-- Function to auto-generate document number
CREATE OR REPLACE FUNCTION generate_doc_number()
RETURNS TRIGGER AS $$
DECLARE
  next_number INTEGER;
  prefix TEXT;
BEGIN
  IF NEW.doc_number IS NULL OR NEW.doc_number = '' THEN
    -- Get the next number for this seller and type
    SELECT COALESCE(MAX(CAST(SUBSTRING(doc_number FROM '[0-9]+$') AS INTEGER)), 0) + 1
    INTO next_number
    FROM documents
    WHERE seller_id = NEW.seller_id
    AND type = NEW.type
    AND doc_number ~ (CASE WHEN NEW.type = 'invoice' THEN '^INV-' ELSE '^RCP-' END);
    
    prefix := CASE WHEN NEW.type = 'invoice' THEN 'INV' ELSE 'RCP' END;
    NEW.doc_number := prefix || '-' || TO_CHAR(EXTRACT(YEAR FROM NOW()), 'FM0000') || '-' || LPAD(next_number::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_doc_number
  BEFORE INSERT ON documents
  FOR EACH ROW
  EXECUTE FUNCTION generate_doc_number();

-- RPC Functions for dashboard stats
CREATE OR REPLACE FUNCTION get_dashboard_stats(seller_uuid UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_sales_month', (
      SELECT COALESCE(SUM(total), 0)
      FROM documents
      WHERE seller_id = seller_uuid
      AND status = 'paid'
      AND EXTRACT(MONTH FROM issue_date) = EXTRACT(MONTH FROM NOW())
      AND EXTRACT(YEAR FROM issue_date) = EXTRACT(YEAR FROM NOW())
    ),
    'pending_invoices', (
      SELECT COUNT(*)
      FROM documents
      WHERE seller_id = seller_uuid
      AND status IN ('sent', 'overdue')
    ),
    'low_stock_items', (
      SELECT COUNT(*)
      FROM items
      WHERE seller_id = seller_uuid
      AND stock <= low_stock_threshold
    ),
    'total_items', (
      SELECT COUNT(*)
      FROM items
      WHERE seller_id = seller_uuid
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Storage RLS Policies
-- First, insert the buckets if they don't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('logos', 'logos', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[])
ON CONFLICT DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('items', 'items', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[])
ON CONFLICT DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('receipts', 'receipts', false, 52428800, ARRAY['application/pdf']::text[])
ON CONFLICT DO NOTHING;

-- Enable storage RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Storage RLS Policies for 'logos' bucket
CREATE POLICY "logos: Allow authenticated users to read logos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'logos' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "logos: Allow authenticated users to upload logos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'logos' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "logos: Allow users to update logos"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'logos' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "logos: Allow users to delete logos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'logos' AND
    auth.role() = 'authenticated'
  );

-- Storage RLS Policies for 'items' bucket
CREATE POLICY "items: Allow authenticated users to read items"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'items' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "items: Allow authenticated users to upload items"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'items' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "items: Allow users to update items"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'items' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "items: Allow users to delete items"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'items' AND
    auth.role() = 'authenticated'
  );

-- Storage RLS Policies for 'receipts' bucket (PDFs)
CREATE POLICY "receipts: Allow authenticated users to read receipts"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'receipts' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "receipts: Allow authenticated users to upload receipts"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'receipts' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "receipts: Allow users to delete receipts"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'receipts' AND
    auth.role() = 'authenticated'
  );