import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const origin = "http://localhost:3000";
async function call(
  route,
  body,
  cookie = "",
  method = body ? "POST" : "GET",
  expected = 200,
) {
  const form = body instanceof FormData;
  const r = await fetch(origin + "/api/" + route, {
    method,
    headers: {
      origin,
      cookie,
      ...(form ? {} : { "content-type": "application/json" }),
    },
    body: form ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  assert.equal(r.status, expected, route + " " + text.slice(0, 180));
  return {
    data: JSON.parse(text),
    cookie: r.headers
      .getSetCookie()
      .map((x) => x.split(";")[0])
      .join("; "),
  };
}
test("publicación, aislamiento, guardados y eliminación", async () => {
  const account = async () =>
    (
      await call("auth/sign-up/email", {
        email: crypto.randomUUID() + "@example.com",
        name: "Prueba local",
        password: crypto.randomUUID(),
      })
    ).cookie;
  const a = await account(),
    b = await account();
  const fd = new FormData();
  fd.append(
    "file",
    new File(
      [readFileSync("apps/web/public/1517336714731-489689fd1ca8.jpg")],
      "photo.jpg",
      { type: "image/jpeg" },
    ),
  );
  const { url } = (await call("v1/uploads", fd, a)).data;
  async function photo(cookie, status) {
    const response = await fetch(origin + url, { headers: { cookie } });
    assert.equal(response.status, status);
    if (status === 200)
      assert.match(response.headers.get("cache-control"), /no-store/);
    await response.body?.cancel();
  }
  await photo("", 404);
  await photo(a, 200);
  await photo(b, 404);
  const item = {
    title: "Prueba temporal",
    description: "Descripción de prueba",
    category: "Tecnología",
    city: "Medellín, Antioquia",
    price: 10000,
    kind: "Producto",
    detail: "Nuevo",
    status: "Publicada",
    images: [url],
    phone: "3000000000",
  };
  const { id } = (await call("v1/listings", { ...item, status: "Borrador" }, a))
    .data;
  await photo("", 404);
  await call("v1/listings", { ...item, id }, a);
  await photo("", 200);
  assert.equal((await call("v1/listings?id=" + id)).data.length, 1);
  await call(
    "v1/listings",
    { ...item, id, images: [(await call("v1/uploads", fd, b)).data.url] },
    b,
    "POST",
    403,
  );
  await call("v1/admin", null, b, "GET", 403);
  assert.equal((await call("v1/stats", null, a)).data.active, 1);
  const dashboard = await fetch(origin + "/dashboard", {
    headers: { cookie: a },
  });
  assert.match(await dashboard.text(), /Mis publicaciones/);
  await call("v1/listings", { ...item, id, status: "Pausada" }, a);
  assert.equal((await call("v1/listings?id=" + id)).data.length, 0);
  await photo("", 404);
  await photo(a, 200);
  await call("v1/listings", { ...item, id }, a);
  await call("v1/reports/" + id, { reason: "Prueba" }, b);
  await call("v1/favorites/" + id, { saved: true }, b);
  assert.equal((await call("v1/listings?saved=1", null, b)).data[0].id, id);
  await call("v1/listings/" + id, null, a, "DELETE");
  await photo(a, 404);
  assert.equal((await call("v1/listings?id=" + id)).data.length, 0);
});
