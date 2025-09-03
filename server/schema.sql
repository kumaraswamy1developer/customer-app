
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  account_type TEXT CHECK(account_type IN ('regular','premium','business')) DEFAULT 'regular',
  only_one_address INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  country TEXT DEFAULT 'India',
  type TEXT CHECK(type IN ('shipping','billing','other')) DEFAULT 'shipping',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);
CREATE TRIGGER IF NOT EXISTS trg_customers_updated_at
AFTER UPDATE ON customers
FOR EACH ROW BEGIN
  UPDATE customers SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;
CREATE TRIGGER IF NOT EXISTS trg_addresses_updated_at
AFTER UPDATE ON addresses
FOR EACH ROW BEGIN
  UPDATE addresses SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;
CREATE TRIGGER IF NOT EXISTS trg_addresses_after_insert
AFTER INSERT ON addresses
FOR EACH ROW BEGIN
  UPDATE customers
  SET only_one_address = (
    SELECT CASE WHEN COUNT(*) = 1 THEN 1 ELSE 0 END
    FROM addresses WHERE customer_id = NEW.customer_id
  )
  WHERE id = NEW.customer_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_addresses_after_delete
AFTER DELETE ON addresses
FOR EACH ROW BEGIN
  UPDATE customers
  SET only_one_address = (
    SELECT CASE WHEN COUNT(*) = 1 THEN 1 ELSE 0 END
    FROM addresses WHERE customer_id = OLD.customer_id
  )
  WHERE id = OLD.customer_id;
END;
