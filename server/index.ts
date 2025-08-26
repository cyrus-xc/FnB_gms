import express from "express";
import cors from "cors";
import Database from "better-sqlite3";
import { z } from "zod";

const app = express();
app.use(cors());
app.use(express.json());

const db = new Database("./fnb.db");

// Initialize tables
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    dueAt INTEGER NOT NULL,
    assigneeId TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (assigneeId) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    unit TEXT NOT NULL,
    unitCost REAL NOT NULL,
    icon TEXT NOT NULL,
    shelfLifeHours INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS inventory (
    id TEXT PRIMARY KEY,
    ingredientId TEXT NOT NULL,
    quantity REAL NOT NULL,
    addedAt INTEGER NOT NULL,
    expiresAt INTEGER NOT NULL,
    FOREIGN KEY (ingredientId) REFERENCES ingredients(id)
  );
  CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    image TEXT
  );
  CREATE TABLE IF NOT EXISTS menu_item_ingredients (
    menuItemId TEXT NOT NULL,
    ingredientId TEXT NOT NULL,
    amount REAL NOT NULL,
    PRIMARY KEY (menuItemId, ingredientId),
    FOREIGN KEY (menuItemId) REFERENCES menu_items(id),
    FOREIGN KEY (ingredientId) REFERENCES ingredients(id)
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    paymentMethod TEXT NOT NULL,
    status TEXT NOT NULL,
    createdAt INTEGER NOT NULL,
    customerName TEXT,
    customerGender TEXT,
    customerAge INTEGER
  );
  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL,
    menuItemId TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    singlePrice REAL NOT NULL,
    FOREIGN KEY (orderId) REFERENCES orders(id),
    FOREIGN KEY (menuItemId) REFERENCES menu_items(id)
  );
`);

// Seed minimal data if empty
const userCount = db.prepare("SELECT COUNT(*) as c FROM users").get() as any;
if (userCount.c === 0) {
  const insertUser = db.prepare("INSERT INTO users (id, username, password, role) VALUES (?, ?, ?, ?)");
  insertUser.run("u1", "manager", "manager", "manager");
  insertUser.run("u2", "staff", "staff", "staff");
}

// Helpers
const ok = <T,>(data: T) => ({ success: true, data });
const fail = (error: string) => ({ success: false, error });

// Auth
app.post("/api/auth/login", (req, res) => {
  const schema = z.object({ username: z.string(), password: z.string() });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { username, password } = parse.data;
  const row = db.prepare("SELECT id, username, role FROM users WHERE username=? AND password=?").get(username, password) as any;
  if (!row) return res.status(401).json(fail("Invalid credentials"));
  const token = `dev-${row.id}`;
  res.json(ok({ token, user: row }));
});

// Users
app.get("/api/users", (_req, res) => {
  const users = db.prepare("SELECT id, username as name, role FROM users").all();
  res.json(ok(users));
});

// Stock: ingredients
app.get("/api/ingredients", (_req, res) => {
  const rows = db.prepare("SELECT * FROM ingredients").all();
  res.json(ok(rows));
});

app.post("/api/ingredients", (req, res) => {
  const schema = z.object({ id: z.string(), name: z.string(), unit: z.string(), unitCost: z.number(), icon: z.string(), shelfLifeHours: z.number() });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id, name, unit, unitCost, icon, shelfLifeHours } = parse.data;
  try {
    db.prepare("INSERT INTO ingredients (id, name, unit, unitCost, icon, shelfLifeHours) VALUES (?, ?, ?, ?, ?, ?)").run(id, name, unit, unitCost, icon, shelfLifeHours);
    res.json(ok({ id }));
  } catch (e: any) {
    res.status(400).json(fail(e.message));
  }
});

// Inventory
app.get("/api/inventory", (_req, res) => {
  const rows = db.prepare(`SELECT i.*, ing.name, ing.unit FROM inventory i JOIN ingredients ing ON ing.id = i.ingredientId`).all();
  res.json(ok(rows));
});

app.post("/api/inventory", (req, res) => {
  const schema = z.object({ id: z.string(), ingredientId: z.string(), quantity: z.number(), addedAt: z.number(), expiresAt: z.number() });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id, ingredientId, quantity, addedAt, expiresAt } = parse.data;
  try {
    db.prepare("INSERT INTO inventory (id, ingredientId, quantity, addedAt, expiresAt) VALUES (?, ?, ?, ?, ?)").run(id, ingredientId, quantity, addedAt, expiresAt);
    res.json(ok({ id }));
  } catch (e: any) {
    res.status(400).json(fail(e.message));
  }
});

// Menu
app.get("/api/menu", (_req, res) => {
  const items = db.prepare("SELECT * FROM menu_items").all();
  const rels = db.prepare("SELECT * FROM menu_item_ingredients").all();
  res.json(ok({ items, relations: rels }));
});

app.post("/api/menu", (req, res) => {
  const schema = z.object({ id: z.string(), name: z.string(), price: z.number(), image: z.string().nullable().optional(), ingredients: z.array(z.object({ ingredientId: z.string(), amount: z.number() })) });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id, name, price, image, ingredients } = parse.data;
  const tx = db.transaction(() => {
    db.prepare("INSERT INTO menu_items (id, name, price, image) VALUES (?, ?, ?, ?)").run(id, name, price, image ?? null);
    const stmt = db.prepare("INSERT INTO menu_item_ingredients (menuItemId, ingredientId, amount) VALUES (?, ?, ?)");
    for (const rel of ingredients) stmt.run(id, rel.ingredientId, rel.amount);
  });
  try {
    tx();
    res.json(ok({ id }));
  } catch (e: any) {
    res.status(400).json(fail(e.message));
  }
});

// Orders
app.get("/api/orders", (_req, res) => {
  const orders = db.prepare("SELECT * FROM orders ORDER BY createdAt DESC").all();
  const items = db.prepare("SELECT * FROM order_items").all();
  res.json(ok({ orders, items }));
});

app.post("/api/orders", (req, res) => {
  const schema = z.object({ id: z.string(), paymentMethod: z.string(), status: z.string(), createdAt: z.number(), customerName: z.string().optional(), customerGender: z.string().optional(), customerAge: z.number().optional(), items: z.array(z.object({ id: z.string(), menuItemId: z.string(), quantity: z.number().int(), singlePrice: z.number() })) });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id, paymentMethod, status, createdAt, customerName, customerGender, customerAge, items } = parse.data;
  const tx = db.transaction(() => {
    db.prepare("INSERT INTO orders (id, paymentMethod, status, createdAt, customerName, customerGender, customerAge) VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, paymentMethod, status, createdAt, customerName ?? null, customerGender ?? null, customerAge ?? null);
    const stmt = db.prepare("INSERT INTO order_items (id, orderId, menuItemId, quantity, singlePrice) VALUES (?, ?, ?, ?, ?)");
    for (const it of items) stmt.run(it.id, id, it.menuItemId, it.quantity, it.singlePrice);
  });
  try {
    tx();
    res.json(ok({ id }));
  } catch (e: any) {
    res.status(400).json(fail(e.message));
  }
});

app.put("/api/orders/:id/status", (req, res) => {
  const schema = z.object({ status: z.enum(["finish", "canceled", "delayed"]) });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id } = req.params;
  const { status } = parse.data;
  db.prepare("UPDATE orders SET status=? WHERE id=?").run(status, id);
  res.json(ok({ id, status }));
});

// Todos
app.get("/api/todos", (req, res) => {
  const assigneeId = (req.query.assigneeId as string) || null;
  let rows: any[] = [];
  if (assigneeId) {
    rows = db.prepare("SELECT * FROM todos WHERE assigneeId=? ORDER BY dueAt ASC").all(assigneeId) as any[];
  } else {
    rows = db.prepare("SELECT * FROM todos ORDER BY dueAt ASC").all() as any[];
  }
  res.json(ok(rows));
});

app.post("/api/todos", (req, res) => {
  const schema = z.object({ id: z.string(), title: z.string(), dueAt: z.number(), assigneeId: z.string() });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id, title, dueAt, assigneeId } = parse.data;
  try {
    db.prepare("INSERT INTO todos (id, title, dueAt, assigneeId, done) VALUES (?, ?, ?, ?, 0)").run(id, title, dueAt, assigneeId);
    res.json(ok({ id }));
  } catch (e: any) {
    res.status(400).json(fail(e.message));
  }
});

app.put("/api/todos/:id", (req, res) => {
  const schema = z.object({ title: z.string().optional(), dueAt: z.number().optional(), assigneeId: z.string().optional(), done: z.boolean().optional() });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json(fail("Invalid body"));
  const { id } = req.params;
  const updates = parse.data;
  const existing = db.prepare("SELECT * FROM todos WHERE id=?").get(id) as any;
  if (!existing) return res.status(404).json(fail("Not found"));
  const title = updates.title ?? existing.title;
  const dueAt = updates.dueAt ?? existing.dueAt;
  const assigneeId = updates.assigneeId ?? existing.assigneeId;
  const done = typeof updates.done === "boolean" ? (updates.done ? 1 : 0) : existing.done;
  db.prepare("UPDATE todos SET title=?, dueAt=?, assigneeId=?, done=? WHERE id=?").run(title, dueAt, assigneeId, done, id);
  res.json(ok({ id }));
});

// Analysis (basic sums)
app.get("/api/analysis/summary", (_req, res) => {
  const revenue = db.prepare("SELECT IFNULL(SUM(singlePrice * quantity), 0) as total FROM order_items").get() as any;
  res.json(ok({ revenue: revenue.total }));
});

// Analysis daily revenue and cost (derived from menu recipes)
app.get("/api/analysis/daily", (req, res) => {
  const fromParam = (req.query.from as string) || "";
  const toParam = (req.query.to as string) || "";
  const from = fromParam ? Number(fromParam) : 0;
  const to = toParam ? Number(toParam) : Date.now();

  const orders = db.prepare("SELECT * FROM orders WHERE createdAt BETWEEN ? AND ? ORDER BY createdAt ASC").all(from, to) as any[];
  const items = db.prepare("SELECT * FROM order_items").all() as any[];
  const recipes = db.prepare("SELECT * FROM menu_item_ingredients").all() as any[];
  const ingredients = db.prepare("SELECT id, unitCost FROM ingredients").all() as any[];

  const ingredientCostMap = new Map<string, number>();
  for (const ing of ingredients) ingredientCostMap.set(ing.id, ing.unitCost);

  const recipeCostPerMenu = new Map<string, number>();
  for (const r of recipes) {
    const key = r.menuItemId as string;
    const unitCost = ingredientCostMap.get(r.ingredientId) || 0;
    const add = (recipeCostPerMenu.get(key) || 0) + unitCost * (r.amount as number);
    recipeCostPerMenu.set(key, add);
  }

  const byDay = new Map<string, { revenue: number; cost: number; ordersCount: number }>();
  const toDayKey = (ms: number) => new Date(new Date(ms).toDateString()).toISOString().slice(0, 10);

  const itemsByOrder = new Map<string, any[]>();
  for (const it of items) {
    const arr = itemsByOrder.get(it.orderId) || [];
    arr.push(it);
    itemsByOrder.set(it.orderId, arr);
  }

  for (const o of orders) {
    const key = toDayKey(o.createdAt as number);
    const acc = byDay.get(key) || { revenue: 0, cost: 0, ordersCount: 0 };
    const subitems = itemsByOrder.get(o.id) || [];
    for (const si of subitems) {
      const revenue = (si.singlePrice as number) * (si.quantity as number);
      const recipeCost = (recipeCostPerMenu.get(si.menuItemId) || 0) * (si.quantity as number);
      acc.revenue += revenue;
      acc.cost += recipeCost;
    }
    acc.ordersCount += 1;
    byDay.set(key, acc);
  }

  const result = Array.from(byDay.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, v]) => ({ date, ...v }));
  res.json(ok(result));
});

// Stock availability per menu item based on inventory
app.get("/api/stock/availability", (_req, res) => {
  const menuItems = db.prepare("SELECT * FROM menu_items").all() as any[];
  const rels = db.prepare("SELECT * FROM menu_item_ingredients").all() as any[];
  const inventory = db.prepare("SELECT ingredientId, IFNULL(SUM(quantity),0) as qty FROM inventory GROUP BY ingredientId").all() as any[];
  const invMap = new Map<string, number>();
  for (const inv of inventory) invMap.set(inv.ingredientId, Number(inv.qty));

  const relsByMenu = new Map<string, { ingredientId: string; amount: number }[]>();
  for (const r of rels) {
    const arr = relsByMenu.get(r.menuItemId) || [];
    arr.push({ ingredientId: r.ingredientId, amount: Number(r.amount) });
    relsByMenu.set(r.menuItemId, arr);
  }

  const availability = menuItems.map((mi) => {
    const reqs = relsByMenu.get(mi.id) || [];
    if (reqs.length === 0) return { menuItemId: mi.id, name: mi.name, price: mi.price, available: 0 };
    let possible = Infinity;
    for (const req of reqs) {
      const have = invMap.get(req.ingredientId) || 0;
      if (req.amount <= 0) continue;
      possible = Math.min(possible, Math.floor(have / req.amount));
    }
    if (!isFinite(possible)) possible = 0;
    return { menuItemId: mi.id, name: mi.name, price: mi.price, available: possible };
  });

  res.json(ok(availability));
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`FnB server listening on http://localhost:${PORT}`);
});


