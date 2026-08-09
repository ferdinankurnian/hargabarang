import { type Client, createClient } from "@libsql/client";

let client: Client | null = null;

export function getDb(): Client {
  if (client) return client;

  // Prefer Turso if env is set, otherwise local file for offline/dev
  const url =
    process.env.TURSO_DATABASE_URL ?? `file:${process.cwd()}/hargabarang.db`;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  client = createClient({
    url,
    authToken,
  });

  return client;
}

export async function initDb() {
  const db = getDb();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      nama TEXT NOT NULL,
      deskripsi TEXT NOT NULL DEFAULT '',
      kategori TEXT NOT NULL DEFAULT '',
      foto TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS variants (
      id TEXT PRIMARY KEY,
      item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      nama_variant TEXT NOT NULL,
      harga REAL NOT NULL DEFAULT 0
    )
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_variants_item_id ON variants(item_id)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_items_nama ON items(nama)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_items_kategori ON items(kategori)
  `);
}
