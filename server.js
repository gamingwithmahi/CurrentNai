"use strict";

const crypto = require("node:crypto");
const path = require("node:path");
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { Pool } = require("pg");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = path.join(__dirname, "public");
const DATABASE_URL = process.env.DATABASE_URL;
const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : undefined
    })
  : null;

app.disable("x-powered-by");
app.set("trust proxy", 1);

const allowedOrigins = new Set(
  [process.env.APP_ORIGIN, "https://currentnai-store.onrender.com"]
    .filter(Boolean)
    .map((value) => value.replace(/\/$/, ""))
);

app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  const started = Date.now();
  res.on("finish", () => {
    // Deliberately omit query strings, request bodies, names, addresses and phone numbers.
    console.log(JSON.stringify({
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - started
    }));
  });
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https://images.unsplash.com", "https:"],
      connectSrc: ["'self'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" }
}));

app.use(express.json({ limit: "24kb", strict: true }));
app.use(express.urlencoded({ extended: false, limit: "8kb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 180,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." }
});
const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Order attempts temporarily limited. Please try again later." }
});

app.get(["/health", "/api/health"], async (req, res) => {
  if (!pool) {
    return res.status(200).json({
      ok: true,
      service: "currentnai-store",
      status: "preview",
      database: "not_configured"
    });
  }
  try {
    await pool.query("SELECT 1");
    return res.status(200).json({
      ok: true,
      service: "currentnai-store",
      status: "operational",
      database: "connected"
    });
  } catch {
    return res.status(503).json({
      ok: false,
      service: "currentnai-store",
      status: "degraded",
      database: "unavailable"
    });
  }
});

app.use("/api", apiLimiter);

app.get("/api/products", async (req, res, next) => {
  if (!pool) {
    return res.status(503).json({ error: "Product catalogue is not connected yet." });
  }
  try {
    const result = await pool.query(
      `SELECT id, sku, slug, name, description, category, price_bdt,
              compare_at_price_bdt, image_url, stock_quantity
         FROM products
        WHERE is_published = TRUE AND is_active = TRUE
        ORDER BY sort_order ASC, id DESC
        LIMIT 100`
    );
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json({ products: result.rows });
  } catch (error) {
    next(error);
  }
});

function normalizeBdPhone(value) {
  const compact = String(value || "").replace(/[\s()-]/g, "");
  const digits = compact.replace(/^\+/, "");
  const local = digits.startsWith("88") ? digits.slice(2) : digits;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

function safeText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isAllowedBrowserOrigin(req) {
  const origin = req.get("origin");
  if (!origin) return true;
  try {
    return allowedOrigins.has(new URL(origin).origin);
  } catch {
    return false;
  }
}

app.post("/api/orders", orderLimiter, async (req, res, next) => {
  if (process.env.CHECKOUT_ENABLED !== "true") {
    return res.status(503).json({
      error: "Online order submission is not enabled yet. Please contact CurrentNai support."
    });
  }
  if (!/^\d+$/.test(process.env.DELIVERY_FEE_BDT || "")) {
    return res.status(503).json({ error: "Delivery pricing has not been configured." });
  }
  if (!pool) {
    return res.status(503).json({ error: "Order service is temporarily unavailable." });
  }
  if (!isAllowedBrowserOrigin(req) || req.get("sec-fetch-site") === "cross-site") {
    return res.status(403).json({ error: "Request origin could not be verified." });
  }

  const body = req.body || {};
  if (safeText(body.website, 120)) {
    return res.status(400).json({ error: "Invalid order request." });
  }

  const customerName = safeText(body.name, 100);
  const phone = normalizeBdPhone(body.phone);
  const address = safeText(body.address, 500);
  const district = safeText(body.district, 80);
  const idempotencyKey = safeText(req.get("idempotency-key") || body.idempotencyKey, 120);
  const items = Array.isArray(body.items) ? body.items : [];

  if (!customerName || customerName.length < 2 || !phone || address.length < 8 || !district ||
      !/^[a-zA-Z0-9._:-]{16,120}$/.test(idempotencyKey) ||
      items.length < 1 || items.length > 20) {
    return res.status(400).json({ error: "Please provide valid delivery details and cart items." });
  }

  const quantities = new Map();
  for (const item of items) {
    const productId = Number(item && item.productId);
    const quantity = Number(item && item.quantity);
    if (!Number.isSafeInteger(productId) || productId < 1 ||
        !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ error: "One or more cart items are invalid." });
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }
  if ([...quantities.values()].some((quantity) => quantity > 10)) {
    return res.status(400).json({ error: "Maximum quantity per product is 10." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const previous = await client.query(
      "SELECT order_number, status, total_bdt FROM orders WHERE idempotency_key = $1",
      [idempotencyKey]
    );
    if (previous.rowCount) {
      await client.query("COMMIT");
      return res.status(200).json({ order: previous.rows[0], duplicate: true });
    }

    const productIds = [...quantities.keys()];
    const products = await client.query(
      `SELECT id, name, price_bdt, stock_quantity
         FROM products
        WHERE id = ANY($1::bigint[]) AND is_published = TRUE AND is_active = TRUE
        FOR UPDATE`,
      [productIds]
    );
    if (products.rowCount !== productIds.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "A product is unavailable. Please refresh your cart." });
    }

    const byId = new Map(products.rows.map((product) => [Number(product.id), product]));
    let subtotal = 0;
    await client.query(
      `INSERT INTO order_status_events (order_id, from_status, to_status, actor_type)
       SELECT id, NULL, 'pending_review', 'system' FROM orders WHERE order_number = $1`,
      [orderNumber]
    );

    for (const [productId, quantity] of quantities) {
      const product = byId.get(productId);
      if (Number(product.stock_quantity) < quantity) {
        await client.query("ROLLBACK");
        return res.status(409).json({ error: "Requested quantity is not currently available." });
      }
      subtotal += Number(product.price_bdt) * quantity;
    }
    if (!Number.isSafeInteger(subtotal) || subtotal < 1) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Cart total is invalid." });
    }

    const deliveryFee = Number.isSafeInteger(Number(process.env.DELIVERY_FEE_BDT))
      ? Math.max(0, Number(process.env.DELIVERY_FEE_BDT))
      : 0;
    const total = subtotal + deliveryFee;
    const orderNumber = "CN-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") +
      "-" + crypto.randomBytes(3).toString("hex").toUpperCase();

    const inserted = await client.query(
      `INSERT INTO orders
        (order_number, idempotency_key, customer_name, phone, delivery_address,
         district, payment_method, payment_status, status, subtotal_bdt,
         delivery_fee_bdt, total_bdt)
       VALUES ($1,$2,$3,$4,$5,$6,'cod','unpaid','pending_review',$7,$8,$9)
       RETURNING order_number, status, total_bdt`,
      [orderNumber, idempotencyKey, customerName, phone, address, district, subtotal, deliveryFee, total]
    );

    for (const [productId, quantity] of quantities) {
      const product = byId.get(productId);
      await client.query(
        "UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = NOW() WHERE id = $2",
        [quantity, productId]
      );
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price_bdt, quantity)
         VALUES ((SELECT id FROM orders WHERE order_number = $1), $2, $3, $4, $5)`,
        [orderNumber, productId, product.name, product.price_bdt, quantity]
      );
    }

    await client.query("COMMIT");
    return res.status(201).json({ order: inserted.rows[0], duplicate: false });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error.code === "23505" && error.constraint === "orders_idempotency_key_key") {
      const existing = await pool.query(
        "SELECT order_number, status, total_bdt FROM orders WHERE idempotency_key = $1",
        [idempotencyKey]
      );
      if (existing.rowCount) return res.status(200).json({ order: existing.rows[0], duplicate: true });
    }
    next(error);
  } finally {
    client.release();
  }
});


function adminAuthorized(req) {
  const configured = process.env.ADMIN_API_KEY || "";
  const supplied = req.get("x-admin-key") || "";
  if (configured.length < 32 || supplied.length !== configured.length) return false;
  return crypto.timingSafeEqual(Buffer.from(configured), Buffer.from(supplied));
}

function requireAdmin(req, res, next) {
  if (!process.env.ADMIN_API_KEY || process.env.ADMIN_API_KEY.length < 32) {
    return res.status(503).json({ error: "Admin access is not configured." });
  }
  if (!adminAuthorized(req)) return res.status(401).json({ error: "Admin authentication required." });
  next();
}

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Admin request limit reached. Try again later." }
});

app.post("/api/orders/track", orderLimiter, async (req, res, next) => {
  if (!pool) return res.status(503).json({ error: "Tracking is temporarily unavailable." });
  const orderNumber = safeText(req.body && req.body.orderNumber, 40).toUpperCase();
  const phone = normalizeBdPhone(req.body && req.body.phone);
  if (!/^CN-\d{8}-[A-F0-9]{6}$/.test(orderNumber) || !phone) {
    return res.status(400).json({ error: "Enter a valid order reference and phone number." });
  }
  try {
    const result = await pool.query(
      `SELECT order_number, status, payment_status, created_at, updated_at
         FROM orders WHERE order_number = $1 AND phone = $2`,
      [orderNumber, phone]
    );
    if (!result.rowCount) return res.status(404).json({ error: "We could not verify that order. Check your details." });
    const events = await pool.query(
      `SELECT to_status, created_at FROM order_status_events
        WHERE order_id = (SELECT id FROM orders WHERE order_number = $1)
        ORDER BY created_at ASC`,
      [orderNumber]
    );
    return res.json({ order: result.rows[0], events: events.rows });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/orders", adminLimiter, requireAdmin, async (req, res, next) => {
  if (!pool) return res.status(503).json({ error: "Order database is unavailable." });
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
  const status = safeText(req.query.status, 30);
  if (status && !["pending_review", "confirmed", "processing", "shipped", "delivered", "cancelled"].includes(status)) {
    return res.status(400).json({ error: "Invalid order status filter." });
  }
  try {
    const result = await pool.query(
      `SELECT o.id, o.order_number, o.customer_name, o.phone, o.delivery_address,
              o.district, o.payment_method, o.payment_status, o.status,
              o.subtotal_bdt, o.delivery_fee_bdt, o.total_bdt, o.created_at,
              COALESCE(json_agg(json_build_object(
                'product_name', oi.product_name,
                'unit_price_bdt', oi.unit_price_bdt,
                'quantity', oi.quantity
              )) FILTER (WHERE oi.id IS NOT NULL), '[]'::json) AS items
         FROM orders o
         LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE ($1 = '' OR o.status = $1)
        GROUP BY o.id
        ORDER BY o.created_at DESC
        LIMIT $2`,
      [status, limit]
    );
    res.setHeader("Cache-Control", "no-store");
    return res.json({ orders: result.rows });
  } catch (error) {
    return next(error);
  }
});

app.patch("/api/admin/orders/:orderNumber/status", adminLimiter, requireAdmin, async (req, res, next) => {
  if (!pool) return res.status(503).json({ error: "Order database is unavailable." });
  const orderNumber = safeText(req.params.orderNumber, 40).toUpperCase();
  const nextStatus = safeText(req.body && req.body.status, 30);
  const transitions = {
    pending_review: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: []
  };
  if (!/^CN-\d{8}-[A-F0-9]{6}$/.test(orderNumber) || !Object.hasOwn(transitions, nextStatus)) {
    return res.status(400).json({ error: "Invalid order status update." });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT id, status FROM orders WHERE order_number = $1 FOR UPDATE",
      [orderNumber]
    );
    if (!found.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Order not found." });
    }
    const currentStatus = found.rows[0].status;
    if (!transitions[currentStatus] || !transitions[currentStatus].includes(nextStatus)) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "That order status transition is not allowed." });
    }
    if (nextStatus === "cancelled") {
      await client.query(
        `UPDATE products p
            SET stock_quantity = p.stock_quantity + oi.quantity,
                updated_at = NOW()
           FROM order_items oi
          WHERE oi.order_id = $1 AND p.id = oi.product_id`,
        [found.rows[0].id]
      );
    }
    const updated = await client.query(
      `UPDATE orders SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING order_number, status, payment_status, total_bdt, updated_at`,
      [nextStatus, found.rows[0].id]
    );
    await client.query(
      "INSERT INTO order_status_events (order_id, from_status, to_status, actor_type) VALUES ($1, $2, $3, 'admin')",
      [found.rows[0].id, currentStatus, nextStatus]
    );
    await client.query("COMMIT");
    return res.json({ order: updated.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    return next(error);
  } finally {
    client.release();
  }
});

app.use(express.static(ROOT, {
  index: "index.html",
  etag: true,
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
  setHeaders(res, filePath) {
    if (path.basename(filePath) === "index.html") {
      res.setHeader("Cache-Control", "no-cache");
    }
  }
}));

app.use("/api", (req, res) => res.status(404).json({ error: "API route not found." }));
app.use((req, res) => res.status(404).send("Page not found."));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
  if (status === 500) {
    console.error(JSON.stringify({ requestId: req.requestId, error: "request_failed", code: error.code || "unknown", name: error.name || "Error" }));
  }
  res.status(status).json({
    error: status === 500 ? "An unexpected error occurred." :
      status === 413 ? "Request is too large." : "Invalid request."
  });
});

if (require.main === module) {
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log("CurrentNai application listening on port " + PORT);
    if (pool) {
      pool.query("SELECT 1")
        .then(() => console.log("CurrentNai database connection ready."))
        .catch((error) => console.error(JSON.stringify({ event: "database_connection_check_failed", code: error.code || "unknown", name: error.name || "Error" })));
    }
  });

  async function shutdown(signal) {
    console.log("Received " + signal + "; shutting down CurrentNai.");
    server.close(async () => {
      if (pool) await pool.end().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

module.exports = { app, normalizeBdPhone };
