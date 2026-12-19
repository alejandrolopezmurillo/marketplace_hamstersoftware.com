import Market from "../market";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string>>;
};
const get = cache(async (route: string) => {
  const cookie = (await cookies())
    .getAll()
    .filter((x) => x.name.includes("better-auth"))
    .map((x) => x.name + "=" + x.value)
    .join("; ");
  const res = await fetch(
    (process.env.API_URL || "http://127.0.0.1:8787") + "/api/v1/" + route,
    { headers: { cookie }, cache: "no-store" },
  );
  if (!res.ok) throw Error("API " + res.status);
  return res.json() as Promise<any>;
});
export async function generateMetadata({ params }: Props) {
  const [page, id] = (await params).path || [];
  const item =
    page === "anuncio"
      ? (await get("listings?id=" + encodeURIComponent(id)))[0]
      : page === "tienda"
        ? await get("stores/" + encodeURIComponent(id))
        : null;
  return {
    title:
      (item?.title || item?.name || "Compra y vende en Colombia") +
      " | Hamster Marketplace",
    description:
      item?.description ||
      item?.bio ||
      "Descubre productos y servicios de vendedores en Colombia.",
    robots: [
      "dashboard",
      "admin",
      "publicar",
      "guardados",
      "ingresar",
    ].includes(page)
      ? { index: false }
      : undefined,
  };
}
export default async function Page({ params, searchParams }: Props) {
  const [page = "", id = "", extra] = (await params).path || [],
    query = await searchParams;
  if (
    extra ||
    ![
      "",
      "buscar",
      "anuncio",
      "tienda",
      "publicar",
      "dashboard",
      "admin",
      "guardados",
      "ingresar",
      "restablecer",
      "tiendas",
      "ayuda",
    ].includes(page)
  )
    notFound();
  const { me, options, google, mail } = await get("init");
  const view =
    !me && ["publicar", "guardados", "dashboard", "admin"].includes(page)
      ? "ingresar"
      : page;
  if (view === "admin" && me.role !== "admin") notFound();
  const filters = new URLSearchParams();
  for (const k of [
    "q",
    "category",
    "city",
    "kind",
    "order",
    "min",
    "max",
    "offset",
    "verified",
    "detail",
  ])
    if (query[k]) filters.set(k, query[k]);
  if (view === "anuncio") filters.set("id", id);
  if (view === "tienda") filters.set("owner", id);
  if (view === "guardados") filters.set("saved", "1");
  if (view === "dashboard" || view === "publicar") filters.set("mine", "1");
  if (view === "publicar" && id) filters.set("id", id);
  if (view === "admin") filters.set("admin", "1");
  const rows =
    view === "tiendas"
      ? await get("stores?" + filters)
      : await get("listings?" + filters);
  const recent = !view ? await get("listings?exclude=1&order=new") : [];
  const store =
    view === "tienda" ? await get("stores/" + encodeURIComponent(id)) : null;
  if (
    ((view === "anuncio" || (view === "publicar" && id)) && !rows.length) ||
    (view === "tienda" && !store)
  )
    notFound();
  const stats = ["dashboard", "admin"].includes(view)
    ? await get(view === "admin" ? "stats?all=1" : "stats")
    : null;
  return (
    <Market
      {...{
        page: view,
        stats,
        recent,
        query,
        me,
        options,
        rows,
        store,
        google,
        mail,
      }}
      edit={view === "publicar" && id ? rows[0] : null}
      admin={view === "admin" ? await get("admin") : null}
      related={
        view === "anuncio"
          ? (
              await get(
                "listings?category=" + encodeURIComponent(rows[0].category),
              )
            )
              .filter((x: any) => x.id !== id)
              .slice(0, 4)
          : []
      }
    />
  );
}
