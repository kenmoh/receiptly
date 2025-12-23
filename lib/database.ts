import * as SQLite from 'expo-sqlite';

const DB_NAME = 'invoice_pro.db';

let db: SQLite.SQLiteDatabase | null = null;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  if (dbPromise) return dbPromise;

  dbPromise = (async () => {
    const database = await SQLite.openDatabaseAsync(DB_NAME, { useNewConnection: true });
    await initializeDatabase(database);
    db = database;
    return database;
  })();

  return dbPromise;
}

async function initializeDatabase(database: SQLite.SQLiteDatabase) {
  // Enable foreign keys
  await database.execAsync('PRAGMA foreign_keys = ON;');

  // Create tables
  await database.execAsync(`
    -- Migration: Add total_sold to items if it doesn't exist
    -- SQLite doesn't support IF NOT EXISTS for ADD COLUMN, so we use a separate exec
  `);

  try {
    await database.execAsync('ALTER TABLE items ADD COLUMN total_sold INTEGER NOT NULL DEFAULT 0;');
  } catch (e) {
    // Column might already exist
  }

  await database.execAsync(`
    -- Profile table (single row for the business)
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      business_name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      address TEXT,
      tax_id TEXT,
      currency TEXT DEFAULT 'USD',
      timezone TEXT DEFAULT 'UTC',
      logo_path TEXT,
      tax_rate REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Items table
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT,
      description TEXT,
      price REAL NOT NULL CHECK (price >= 0),
      cost_price REAL CHECK (cost_price >= 0),
      category TEXT,
      image_path TEXT,
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      total_sold INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER DEFAULT 5,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Documents table (invoices/receipts)
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_email TEXT,
      customer_phone TEXT,
      doc_number TEXT NOT NULL UNIQUE,
      type TEXT CHECK (type IN ('invoice', 'receipt')) DEFAULT 'invoice',
      status TEXT CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')) DEFAULT 'draft',
      issue_date TEXT NOT NULL,
      due_date TEXT,
      subtotal REAL NOT NULL DEFAULT 0,
      tax_rate REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      discount_type TEXT CHECK (discount_type IN ('fixed', 'percent')),
      discount_value REAL DEFAULT 0,
      shipping REAL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      notes TEXT,
      pdf_path TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Line items table
    CREATE TABLE IF NOT EXISTS line_items (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL,
      item_id TEXT,
      item_name TEXT NOT NULL,
      item_sku TEXT,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL,
      total REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
      FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_items_stock ON items(stock);
    CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
    CREATE INDEX IF NOT EXISTS idx_documents_date ON documents(issue_date);
    CREATE INDEX IF NOT EXISTS idx_line_items_document ON line_items(document_id);

    -- Triggers for updated_at
    CREATE TRIGGER IF NOT EXISTS update_profile_timestamp 
    AFTER UPDATE ON profile
    BEGIN
      UPDATE profile SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

    CREATE TRIGGER IF NOT EXISTS update_items_timestamp 
    AFTER UPDATE ON items
    BEGIN
      UPDATE items SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

    CREATE TRIGGER IF NOT EXISTS update_documents_timestamp 
    AFTER UPDATE ON documents
    BEGIN
      UPDATE documents SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

    -- Trigger to decrement stock when document is marked as paid (on update)
    CREATE TRIGGER IF NOT EXISTS decrement_stock_on_payment_update
    AFTER UPDATE OF status ON documents
    WHEN NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid')
    BEGIN
      UPDATE items
      SET 
        stock = stock - (
          SELECT quantity 
          FROM line_items 
          WHERE line_items.document_id = NEW.id 
          AND line_items.item_id = items.id
        ),
        total_sold = total_sold + (
          SELECT quantity 
          FROM line_items 
          WHERE line_items.document_id = NEW.id 
          AND line_items.item_id = items.id
        )
      WHERE id IN (
        SELECT item_id 
        FROM line_items 
        WHERE document_id = NEW.id 
        AND item_id IS NOT NULL
      );
    END;

    -- Trigger to decrement stock when document is created as paid (on insert)
    CREATE TRIGGER IF NOT EXISTS decrement_stock_on_payment_insert
    AFTER INSERT ON documents
    WHEN NEW.status = 'paid'
    BEGIN
      UPDATE items
      SET 
        stock = stock - (
          SELECT quantity 
          FROM line_items 
          WHERE line_items.document_id = NEW.id 
          AND line_items.item_id = items.id
        ),
        total_sold = total_sold + (
          SELECT quantity 
          FROM line_items 
          WHERE line_items.document_id = NEW.id 
          AND line_items.item_id = items.id
        )
      WHERE id IN (
        SELECT item_id 
        FROM line_items 
        WHERE document_id = NEW.id 
        AND item_id IS NOT NULL
      );
    END;

    -- Insert default profile if not exists
    INSERT OR IGNORE INTO profile (id, business_name) VALUES (1, 'My Business');
  `);

  console.log('Database initialized successfully');
}

// Helper function to generate UUIDs
export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Helper function to get next document number
export async function getNextDocNumber(type: 'invoice' | 'receipt'): Promise<string> {
  const db = await getDatabase();
  const prefix = type === 'invoice' ? 'INV' : 'RCP';
  const year = new Date().getFullYear();

  const result = await db.getFirstAsync<{ max_num: number }>(
    `SELECT COALESCE(MAX(CAST(SUBSTR(doc_number, -4) AS INTEGER)), 0) as max_num 
     FROM documents 
     WHERE doc_number LIKE ?`,
    [`${prefix}-${year}-%`]
  );

  const nextNum = (result?.max_num || 0) + 1;
  return `${prefix}-${year}-${String(nextNum).padStart(4, '0')}`;
}

export { db };
