import { v4 as uuidv4 } from "uuid";
import { getDb, initDb } from "./db";
import type { Item, ItemWithVariants, Variant } from "./types";

let initialized = false;

async function ensureInit() {
  if (!initialized) {
    await initDb();
    initialized = true;
  }
}

export async function getAllItems(
  search?: string,
  kategori?: string,
): Promise<ItemWithVariants[]> {
  await ensureInit();
  const db = getDb();

  let sql = `SELECT * FROM items WHERE 1=1`;
  const args: (string | number)[] = [];

  if (search?.trim()) {
    sql += ` AND nama LIKE ?`;
    args.push(`%${search.trim()}%`);
  }
  if (kategori?.trim()) {
    sql += ` AND kategori = ?`;
    args.push(kategori.trim());
  }

  sql += ` ORDER BY nama COLLATE NOCASE`;

  const result = await db.execute({ sql, args });
  const items = result.rows as unknown as Item[];

  if (items.length === 0) return [];

  const ids = items.map((i) => i.id);
  const placeholders = ids.map(() => "?").join(",");
  const variantsResult = await db.execute({
    sql: `SELECT * FROM variants WHERE item_id IN (${placeholders}) ORDER BY nama_variant COLLATE NOCASE`,
    args: ids,
  });

  const variantsByItem = new Map<string, Variant[]>();
  for (const row of variantsResult.rows as unknown as Variant[]) {
    const list = variantsByItem.get(row.item_id) ?? [];
    list.push(row);
    variantsByItem.set(row.item_id, list);
  }

  return items.map((item) => ({
    ...item,
    variants: variantsByItem.get(item.id) ?? [],
  }));
}

export async function getItemById(
  id: string,
): Promise<ItemWithVariants | null> {
  await ensureInit();
  const db = getDb();

  const itemResult = await db.execute({
    sql: `SELECT * FROM items WHERE id = ?`,
    args: [id],
  });

  if (itemResult.rows.length === 0) return null;

  const item = itemResult.rows[0] as unknown as Item;

  const variantsResult = await db.execute({
    sql: `SELECT * FROM variants WHERE item_id = ? ORDER BY nama_variant COLLATE NOCASE`,
    args: [id],
  });

  return {
    ...item,
    variants: variantsResult.rows as unknown as Variant[],
  };
}

export async function getCategories(): Promise<string[]> {
  await ensureInit();
  const db = getDb();

  const result = await db.execute(`
    SELECT DISTINCT kategori FROM items
    WHERE kategori IS NOT NULL AND kategori != ''
    ORDER BY kategori COLLATE NOCASE
  `);

  return (result.rows as unknown as { kategori: string }[]).map(
    (r) => r.kategori,
  );
}

export type DbStats = {
  itemCount: number;
  variantCount: number;
  kategoriCount: number;
  withFotoCount: number;
  connected: boolean;
  usingTurso: boolean;
};

export async function getStats(): Promise<DbStats> {
  await ensureInit();
  const db = getDb();

  const [itemsRes, variantsRes, kategoriRes, fotoRes] = await Promise.all([
    db.execute(`SELECT COUNT(*) AS c FROM items`),
    db.execute(`SELECT COUNT(*) AS c FROM variants`),
    db.execute(
      `SELECT COUNT(DISTINCT kategori) AS c FROM items WHERE kategori IS NOT NULL AND kategori != ''`,
    ),
    db.execute(
      `SELECT COUNT(*) AS c FROM items WHERE foto IS NOT NULL AND foto != ''`,
    ),
  ]);

  const num = (rows: unknown) =>
    Number((rows as { c: number | string | bigint }[])[0]?.c ?? 0);

  return {
    itemCount: num(itemsRes.rows),
    variantCount: num(variantsRes.rows),
    kategoriCount: num(kategoriRes.rows),
    withFotoCount: num(fotoRes.rows),
    connected: true,
    usingTurso: Boolean(process.env.TURSO_DATABASE_URL),
  };
}

export type UpsertItemInput = {
  id?: string;
  nama: string;
  deskripsi?: string;
  kategori?: string;
  foto?: string | null;
  variants: { id?: string; nama_variant: string; harga: number }[];
};

export async function upsertItem(input: UpsertItemInput): Promise<string> {
  await ensureInit();
  const db = getDb();

  const itemId = input.id ?? uuidv4();
  const now = new Date().toISOString();

  if (input.id) {
    await db.execute({
      sql: `UPDATE items SET nama = ?, deskripsi = ?, kategori = ?, foto = ?, updated_at = ? WHERE id = ?`,
      args: [
        input.nama,
        input.deskripsi ?? "",
        input.kategori ?? "",
        input.foto ?? null,
        now,
        itemId,
      ],
    });

    // Delete existing variants then re-insert (simple approach)
    await db.execute({
      sql: `DELETE FROM variants WHERE item_id = ?`,
      args: [itemId],
    });
  } else {
    await db.execute({
      sql: `INSERT INTO items (id, nama, deskripsi, kategori, foto, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        itemId,
        input.nama,
        input.deskripsi ?? "",
        input.kategori ?? "",
        input.foto ?? null,
        now,
        now,
      ],
    });
  }

  // Ensure at least one variant
  const variants =
    input.variants.length > 0
      ? input.variants
      : [{ nama_variant: "Default", harga: 0 }];

  for (const v of variants) {
    await db.execute({
      sql: `INSERT INTO variants (id, item_id, nama_variant, harga) VALUES (?, ?, ?, ?)`,
      args: [v.id ?? uuidv4(), itemId, v.nama_variant, v.harga],
    });
  }

  return itemId;
}

export async function deleteItem(id: string): Promise<void> {
  await ensureInit();
  const db = getDb();

  await db.execute({
    sql: `DELETE FROM variants WHERE item_id = ?`,
    args: [id],
  });
  await db.execute({
    sql: `DELETE FROM items WHERE id = ?`,
    args: [id],
  });
}
