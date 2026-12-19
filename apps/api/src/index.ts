/// <reference types="@cloudflare/workers-types" />
import { Hono } from "hono";
import { z } from "zod";
import { auth, type Env } from "./auth";
const app = new Hono<{
  Bindings: Env;
  Variables: { uid: string; admin: boolean };
}>().basePath("/api");
app.use("*", async (c, next) => {
  const origin = c.req.header("origin");
  if (c.req.method !== "GET" && origin !== c.env.ORIGIN)
    return c.json({ error: "Origen inválido" }, 403);
  if (
    !(
      await c.env.LIMIT.limit({
        key: c.req.header("cf-connecting-ip") || "local",
      })
    ).success
  )
    return c.json({ error: "Intenta nuevamente en un minuto" }, 429);
  await next();
});
app.on(["GET", "POST"], "/auth/*", (c) => auth(c.env).handler(c.req.raw));
app.get("/media/:key", async (c) => {
  const key = c.req.param("key");
  if (!/^[\w-]+-[a-f0-9-]{36}$/.test(key)) return c.notFound();
  const owner = key.slice(0, -37);
  const visible = await c.env.DB.prepare(
    `
    SELECT 1 FROM listings l JOIN stores s ON s.id=l.owner
    WHERE l.owner=? AND s.blocked=0 AND l.status='Publicada'
    AND EXISTS(SELECT 1 FROM json_each(l.images) WHERE value=?)
  `,
  )
    .bind(owner, "/api/media/" + key)
    .first();
  if (!visible) {
    const viewer = (
      await auth(c.env).api.getSession({ headers: c.req.raw.headers })
    )?.user;
    if (
      !viewer ||
      !(await c.env.DB.prepare(
        "SELECT 1 FROM stores WHERE id=? AND blocked=0 AND (id=? OR role='admin')",
      )
        .bind(viewer.id, owner)
        .first())
    )
      return c.notFound();
  }
  const file = await c.env.MEDIA.get(key);
  if (!file) return c.notFound();
  return new Response(file.body, {
    headers: {
      "content-type": file.httpMetadata?.contentType || "image/jpeg",
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
});
app.use("/v1/*", async (c, next) => {
  const u = (await auth(c.env).api.getSession({ headers: c.req.raw.headers }))
    ?.user;
  if (u) {
    const row = await c.env.DB.prepare(
      "SELECT role,blocked FROM stores WHERE id=?",
    )
      .bind(u.id)
      .first();
    if (!row)
      await c.env.DB.prepare(
        "INSERT OR IGNORE INTO stores(id,name) VALUES (?,?)",
      )
        .bind(u.id, u.name)
        .run();
    if (!row?.blocked) {
      c.set("uid", u.id);
      c.set("admin", row?.role === "admin");
    }
  }
  if (
    !c.get("uid") &&
    (c.req.method !== "GET" || c.req.path.includes("/private"))
  )
    return c.json({ error: "Inicia sesión" }, 401);
  if (c.req.path.includes("/admin") && !c.get("admin"))
    return c.json({ error: "Sin permisos" }, 403);
  c.header("Cache-Control", "private, no-store");
  await next();
});
const api = app.basePath("/v1");
api.get("/init", async (c) => {
  const { DB, CACHE } = c.env;
  let options = await CACHE.get("options", "json");
  if (!options) {
    options = {
      cities: (
        await DB.prepare("SELECT name FROM cities ORDER BY name").all()
      ).results.map((x) => x.name),
      categories: (
        await DB.prepare("SELECT name FROM categories ORDER BY rowid").all()
      ).results.map((x) => x.name),
    };
    await CACHE.put("options", JSON.stringify(options), {
      expirationTtl: 3600,
    });
  }
  return c.json({
    options,
    me: await DB.prepare("SELECT * FROM stores WHERE id=?")
      .bind(c.get("uid") || "")
      .first(),
    google: !!c.env.GOOGLE_ID,
    mail: !!c.env.RESEND_KEY,
  });
});
api.get("/stores", async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,name,bio,verified FROM stores WHERE blocked=0 AND EXISTS (SELECT 1 FROM listings WHERE owner=stores.id AND status='Publicada') ORDER BY verified DESC,name LIMIT 24 OFFSET ?",
      )
        .bind(Math.max(0, parseInt(c.req.query("offset") || "") || 0))
        .all()
    ).results,
  ),
);
api.get("/stores/:id", async (c) =>
  c.json(
    await c.env.DB.prepare(
      "SELECT id,name,bio,verified FROM stores WHERE id=? AND blocked=0",
    )
      .bind(c.req.param("id"))
      .first(),
  ),
);
api.get("/listings", async (c) => {
  const q = c.req.query(),
    uid = c.get("uid") || "",
    args: any[] = [uid],
    where: string[] = [];
  if (q.mine && uid) {
    where.push("owner=?");
    args.push(uid);
  } else if (!(q.admin && c.get("admin")))
    where.push("status='Publicada' AND blocked=0");
  if (q.saved) where.push("f.uid IS NOT NULL");
  for (const k of ["id", "category", "kind", "owner", "status"])
    if (q[k]) {
      where.push("l." + k + "=?");
      args.push(q[k]);
    }
  const normalize = (field: string) =>
    [..."áéíóúüÁÉÍÓÚÜÑ"].reduce(
      (sql, char, i) => `replace(${sql},'${char}','${"aeiouuaeiouuñ"[i]}')`,
      "lower(" + field + ")",
    );
  function match(field: string, value: string) {
    where.push(normalize(field) + " LIKE ?");
    args.push(
      "%" +
        value
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u0301\u0308]/g, "")
          .normalize("NFC") +
        "%",
    );
  }
  if (q.city) match("city", q.city);
  if (q.q) match("title||' '||description||' '||category||' '||city", q.q);
  if (q.detail) match("detail", q.detail);
  if (q.verified) where.push("verified=1");
  if (q.exclude) where.push("featured=0");
  if (q.min) {
    where.push("price>=?");
    args.push(Number(q.min) || 0);
  }
  if (q.max) {
    where.push("price<=?");
    args.push(Number(q.max) || 0);
  }
  const order =
    q.order === "asc"
      ? "price"
      : q.order === "desc"
        ? "price DESC"
        : q.order === "new"
          ? "created DESC"
          : "featured DESC,created DESC";
  const sql = `SELECT l.*,s.name,s.verified,s.bio,f.uid IS NOT NULL saved FROM listings l JOIN stores s ON s.id=owner LEFT JOIN favorites f ON f.lid=l.id AND f.uid=? WHERE ${where.join(" AND ") || 1} ORDER BY ${order},l.rowid DESC LIMIT 24 OFFSET ?`;
  const rows = await c.env.DB.prepare(sql)
    .bind(...args, Math.max(0, parseInt(q.offset) || 0))
    .all();
  return c.json(
    rows.results.map(({ phone, ...r }) => ({
      ...r,
      phone: r.owner === uid ? phone : undefined,
      images: JSON.parse(String(r.images)),
    })),
  );
});
api.get("/listings/:id/:event", async (c) => {
  const contact = c.req.param("event") === "contact";
  const row = await c.env.DB.prepare(
    "UPDATE listings SET " +
      (contact ? "contacts=contacts+1" : "views=views+1") +
      " WHERE id=? AND status='Publicada' AND owner IN (SELECT id FROM stores WHERE blocked=0) RETURNING phone",
  )
    .bind(c.req.param("id"))
    .first();
  return c.json({ phone: contact ? row?.phone : null });
});
api.post("/uploads", async (c) => {
  const file = (await c.req.parseBody()).file;
  if (!(file instanceof File) || file.size > 5000000)
    return c.json({ error: "Máximo 5 MB" }, 400);
  const buf = await file.arrayBuffer(),
    b = new Uint8Array(buf);
  const mime =
    b[0] === 255 && b[1] === 216 && b[2] === 255
      ? "image/jpeg"
      : b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
        ? "image/png"
        : null;
  if (!mime) return c.json({ error: "Usa JPG o PNG" }, 400);
  const key = c.get("uid") + "-" + crypto.randomUUID();
  await c.env.MEDIA.put(key, buf, { httpMetadata: { contentType: mime } });
  return c.json({ url: "/api/media/" + key });
});
const listing = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(4).max(110),
  description: z.string().trim().min(8).max(3000),
  category: z.string(),
  city: z.string(),
  kind: z.enum(["Producto", "Servicio"]),
  detail: z.string().max(300),
  phone: z.string().regex(/^3\d{9}$/),
  price: z.coerce.number().int().min(0).max(9999999999999),
  images: z.array(z.string()).min(1).max(10),
  status: z.enum(["Borrador", "Publicada", "Pausada", "Vendida", "Finalizada"]),
});
api.post("/listings", async (c) => {
  const uid = c.get("uid"),
    db = c.env.DB,
    data = listing.safeParse(await c.req.json());
  if (!data.success)
    return c.json(
      {
        error:
          "Revisa los datos, incluye fotos y un celular colombiano de 10 dígitos",
      },
      400,
    );
  const { id, images, ...d } = data.data;
  if (
    !(await db
      .prepare(
        "SELECT 1 FROM cities,categories WHERE cities.name=? AND categories.name=?",
      )
      .bind(d.city, d.category)
      .first())
  )
    return c.json({ error: "Selecciona una ciudad y categoría válidas" }, 400);
  if (
    images.some(
      (x) =>
        !x.startsWith("/api/media/" + uid + "-") ||
        !/^[\w-]+$/.test(x.slice(11)),
    )
  )
    return c.json({ error: "Imagen inválida" }, 400);
  if (
    !(
      await Promise.all(images.map((url) => c.env.MEDIA.head(url.slice(11))))
    ).every(Boolean)
  )
    return c.json({ error: "Falta una imagen" }, 400);
  const fields = { ...d, images: JSON.stringify(images) },
    keys = Object.keys(fields),
    values = Object.values(fields);
  const key = id || crypto.randomUUID();
  const result = id
    ? await db
        .prepare(
          "UPDATE listings SET " +
            keys.map((k) => k + "=?").join(",") +
            " WHERE id=? AND owner=? AND status!='Rechazada'",
        )
        .bind(...values, id, uid)
        .run()
    : await db
        .prepare(
          "INSERT INTO listings(id,owner," +
            keys.join(",") +
            ") VALUES (?,?," +
            keys.map(() => "?").join(",") +
            ")",
        )
        .bind(key, uid, ...values)
        .run();
  return result.meta.changes
    ? c.json({ id: key })
    : c.json({ error: "No se puede editar" }, 403);
});
api.delete("/listings/:id", async (c) => {
  const db = c.env.DB,
    id = c.req.param("id"),
    uid = c.get("uid");
  const [deleted] = await db.batch<{ images: string }>([
    db
      .prepare("DELETE FROM listings WHERE id=? AND owner=? RETURNING images")
      .bind(id, uid),
    db
      .prepare(
        "DELETE FROM favorites WHERE lid=? AND NOT EXISTS (SELECT 1 FROM listings WHERE id=?)",
      )
      .bind(id, id),
    db
      .prepare(
        "DELETE FROM reports WHERE lid=? AND NOT EXISTS (SELECT 1 FROM listings WHERE id=?)",
      )
      .bind(id, id),
  ]);
  if (deleted.results.length) {
    for (const image of JSON.parse(String(deleted.results[0].images))) {
      if (
        image.startsWith("/api/media/" + uid + "-") &&
        !(await db
          .prepare("SELECT 1 FROM listings WHERE owner=? AND instr(images,?)>0")
          .bind(uid, image)
          .first())
      )
        await c.env.MEDIA.delete(image.slice(11));
    }
  }
  return c.json({ ok: true });
});
api.post("/favorites/:id", async (c) => {
  const { saved } = await c.req.json();
  await c.env.DB.prepare(
    saved
      ? "INSERT OR IGNORE INTO favorites VALUES (?,?)"
      : "DELETE FROM favorites WHERE uid=? AND lid=?",
  )
    .bind(c.get("uid"), c.req.param("id"))
    .run();
  return c.json({ ok: true });
});
api.post("/reports/:id", async (c) => {
  const { reason } = await c.req.json();
  await c.env.DB.prepare(
    "INSERT OR REPLACE INTO reports(uid,lid,reason) VALUES (?,?,?)",
  )
    .bind(c.get("uid"), c.req.param("id"), String(reason).slice(0, 500))
    .run();
  return c.json({ ok: true });
});
api.post("/store", async (c) => {
  const { name, bio } = await c.req.json();
  if (typeof name !== "string" || !name.trim() || name.length > 80)
    return c.json({ error: "Nombre inválido" }, 400);
  await c.env.DB.prepare(
    "UPDATE stores SET verified=CASE WHEN name=? THEN verified ELSE 0 END,name=?,bio=? WHERE id=?",
  )
    .bind(
      name,
      String(name).slice(0, 80),
      String(bio).slice(0, 600),
      c.get("uid"),
    )
    .run();
  return c.json({ ok: true });
});
api.get("/stats", async (c) => {
  if (!c.get("uid")) return c.json({ error: "Inicia sesión" }, 401);
  const all = c.get("admin") && c.req.query("all");
  const sql =
    "SELECT count(*) total,coalesce(sum(status='Publicada'),0) active,coalesce(sum(views),0) views,coalesce(sum(contacts),0) contacts FROM listings" +
    (all ? "" : " WHERE owner=?");
  const statement = c.env.DB.prepare(sql);
  return c.json(await (all ? statement : statement.bind(c.get("uid"))).first());
});
api.get("/admin", async (c) => {
  const [stores, reports, audit] = await c.env.DB.batch(
    [
      "SELECT * FROM stores",
      "SELECT * FROM reports",
      "SELECT * FROM audit ORDER BY id DESC LIMIT 50",
    ].map((sql) => c.env.DB.prepare(sql)),
  );
  return c.json({
    stores: stores.results,
    reports: reports.results,
    audit: audit.results,
  });
});
api.post("/admin", async (c) => {
  const { key, id, value } = await c.req.json(),
    db = c.env.DB;
  const commands: Record<string, string> = {
    verified: "UPDATE stores SET verified=? WHERE id=?",
    blocked: "UPDATE stores SET blocked=? WHERE id=? AND role!='admin'",
    featured: "UPDATE listings SET featured=? WHERE id=?",
    status: "UPDATE listings SET status=? WHERE id=?",
    resolve: "DELETE FROM reports WHERE id=?",
    category: "INSERT OR IGNORE INTO categories VALUES (?)",
    remove: "DELETE FROM categories WHERE name=?",
  };
  if (
    !Object.hasOwn(commands, key) ||
    (key === "status" && !["Publicada", "Rechazada"].includes(value))
  )
    return c.json({ error: "Acción inválida" }, 400);
  await db.batch([
    db
      .prepare(commands[key])
      .bind(
        ...(["resolve", "category", "remove"].includes(key)
          ? [id]
          : [key === "status" ? value : Number(!!value), id]),
      ),
    db
      .prepare("INSERT INTO audit(actor,action) VALUES (?,?)")
      .bind(c.get("uid"), JSON.stringify({ key, id, value })),
  ]);
  if (["category", "remove"].includes(key)) await c.env.CACHE.delete("options");
  return c.json({ ok: true });
});
export default app;
