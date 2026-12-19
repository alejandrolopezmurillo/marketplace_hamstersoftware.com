"use client";
import { useEffect, useState } from "react";
import {
  Heart,
  UserRound,
  Plus,
  Search,
  MapPin,
  ChevronDown,
  ArrowRight,
  MonitorSmartphone,
  House,
  CarFront,
  Armchair,
  Shirt,
  Wrench,
  BriefcaseBusiness,
  GraduationCap,
  Grid2X2,
  BadgeCheck,
  Star,
  Menu,
  X,
  Share2,
  MessageCircle,
  Flag,
  SunMoon,
  Store,
  ArrowLeft,
  Trash2,
} from "lucide-react";
type Item = {
  id: string;
  title: string;
  description: string;
  images: string[];
  category: string;
  kind: string;
  city: string;
  phone: string;
  detail: string;
  owner: string;
  name: string;
  verified: number;
  saved: number;
  featured: number;
  price: number;
  status: string;
  views: number;
  contacts: number;
  bio: string;
};
type Seller = {
  id: string;
  name: string;
  bio: string;
  verified: number;
  blocked: number;
  role: string;
};
type Props = {
  stats: Record<string, number>;
  recent: Item[];
  page: string;
  query: Record<string, string>;
  me: Seller;
  options: { cities: string[]; categories: string[] };
  rows: Item[];
  edit: Item | null;
  store: Seller;
  admin: any;
  google: boolean;
  mail: boolean;
  related: Item[];
};
const icons = [
  MonitorSmartphone,
  House,
  CarFront,
  Armchair,
  Shirt,
  Wrench,
  BriefcaseBusiness,
  GraduationCap,
];
const money = (x: Item) =>
  (x.detail.startsWith("Desde") ? "Desde " : "") +
  (x.price ? "$" + x.price.toLocaleString("es-CO") : "A convenir");
function go(url: string) {
  window.location.assign(url);
}
async function request(
  path: string,
  body?: any,
  method = body ? "POST" : "GET",
) {
  const form = body instanceof FormData;
  const r = await fetch(
    "/api/" + (path.startsWith("auth/") ? "" : "v1/") + path,
    {
      method,
      headers: form ? {} : { "Content-Type": "application/json" },
      body: form ? body : JSON.stringify(body),
    },
  );
  const data: any = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Error(
      data.error ||
        "No se pudo completar la solicitud. Revisa los datos e intenta de nuevo.",
    );
  return data;
}
async function run(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e: any) {
    alert(e.message);
  }
}
function Logo() {
  return (
    <a href="/" className="logo">
      <svg width="43" height="43" viewBox="0 0 50 50" aria-hidden>
        <g fill="#ffa531" stroke="#14274a" strokeWidth="2.6">
          <circle cx="11" cy="13" r="8" />
          <circle cx="39" cy="13" r="8" />
          <path d="M5 23Q8 7 25 8Q42 7 45 23C54 44 32 46 25 46S-4 44 5 23Z" />
        </g>
        <path
          fill="white"
          d="M6 29Q8 23 16 28Q25 19 34 28Q42 23 44 29Q46 43 25 44Q5 43 6 29"
        />
        <g fill="#14274a">
          <circle cx="16" cy="22" r="2.6" />
          <circle cx="34" cy="22" r="2.6" />
          <path d="M21 28Q25 26 29 28L25 32Z" />
        </g>
        <path
          d="M19 33Q22 37 25 32Q28 37 31 33"
          fill="none"
          stroke="#14274a"
          strokeWidth="2"
        />
      </svg>
      Hamster
    </a>
  );
}
export default function Market({
  stats,
  recent,
  page,
  query: q,
  me,
  options: { cities, categories },
  rows,
  edit,
  store,
  admin,
  google,
  mail,
  related,
}: Props) {
  const [more, setMore] = useState(false),
    [menu, setMenu] = useState(false),
    [photo, setPhoto] = useState(0),
    [mode, setMode] = useState(
      page === "restablecer" ? "Cambiar contraseña" : "Ingresar",
    ),
    [dark, setDark] = useState(false);
  const home = !page,
    x = rows[0],
    offset = Number(q.offset) || 0;
  useEffect(() => {
    setDark(localStorage.theme === "dark");
    if (page === "anuncio")
      request("listings/" + x.id + "/view").catch(() => {});
  }, []);
  function mutate(path: string, body: any, method?: string) {
    run(async () => {
      await request(path, body, method);
      location.reload();
    });
  }
  const moderate = (key: string, id: any, value?: any) =>
    mutate("admin", { key, id, value });
  function cityList() {
    return (
      <datalist id="cities">
        {cities.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    );
  }
  function search() {
    return (
      <form className="search" action="/buscar">
        {q.kind && <input type="hidden" name="kind" value={q.kind} />}
        <Search size={21} />
        <input
          name="q"
          defaultValue={q.q}
          placeholder="¿Qué estás buscando?"
          aria-label="Buscar"
        />
        <label>
          <MapPin size={19} />
          <input
            list="cities"
            name="city"
            defaultValue={q.city}
            placeholder="Toda Colombia"
            aria-label="Ubicación"
          />
          <ChevronDown size={15} />
        </label>
        <button>Buscar</button>
      </form>
    );
  }
  function Card({ item: i }: { item: Item }) {
    const [saved, set] = useState(!!i.saved);
    return (
      <article>
        <a href={"/anuncio/" + i.id}>
          <div className="picture">
            <img src={i.images[0]} alt={i.title} />
            {!!i.featured && (
              <small className="tag">
                <Star size={12} fill="currentColor" /> Destacado
              </small>
            )}
          </div>
          <div className="info">
            <small>
              {i.kind} · {i.category}
            </small>
            <h3>{i.title}</h3>
            <strong>{money(i)}</strong>
            <p>
              <MapPin size={15} />
              {i.city.split(",")[0]}
            </p>
          </div>
        </a>
        <button
          className="heart"
          aria-label="Guardar"
          aria-pressed={saved}
          onClick={() =>
            me
              ? run(async () => {
                  await request("favorites/" + i.id, { saved: !saved });
                  page === "guardados" ? location.reload() : set(!saved);
                })
              : go("/ingresar")
          }
        >
          <Heart size={19} fill={saved ? "#f43f5e" : "none"} />
        </button>
      </article>
    );
  }
  const grid = (list: Item[]) => (
    <div className="grid">
      {list.map((i) => (
        <Card item={i} key={i.id} />
      ))}
      {!list.length && <p>No hay publicaciones aquí todavía.</p>}
    </div>
  );
  const group = (title: string, list: Item[], link: string) => (
    <section>
      <div className="line">
        <h2>{title}</h2>
        <a className="link" href={link}>
          Ver todo <ArrowRight size={17} />
        </a>
      </div>
      {grid(list)}
    </section>
  );
  const auth = mode === "Ingresar",
    signup = mode === "Crear cuenta",
    reset = mode === "Cambiar contraseña";
  return (
    <div className={dark ? "dark site" : "site"}>
      <header>
        <div className="wrap top">
          <Logo />
          <nav className={menu ? "open" : ""}>
            <a className={home ? "active" : ""} href="/">
              Inicio
            </a>
            <a href="/buscar?kind=Producto">Productos</a>
            <a href="/buscar?kind=Servicio">Servicios</a>
            <a href="/tiendas">Tiendas</a>
          </nav>
          <div className="actions">
            <button
              className="plain theme"
              aria-label="Tema"
              onClick={() => {
                localStorage.theme = dark ? "light" : "dark";
                setDark(!dark);
              }}
            >
              <SunMoon size={20} />
            </button>
            <a className="fav" href="/guardados" aria-label="Guardados">
              <Heart size={22} />
            </a>
            <a className="login" href={me ? "/dashboard" : "/ingresar"}>
              <UserRound size={20} />
              {me ? "Mi cuenta" : "Ingresar"}
            </a>
            <a className="btn" href="/publicar">
              <Plus size={20} /> Publicar
            </a>
            <button
              className="plain mobile"
              onClick={() => setMenu(!menu)}
              aria-label="Menú"
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {cityList()}
        {home && (
          <>
            <div className="hero">
              <div className="country">
                <i /> MARKETPLACE COLOMBIANO
              </div>
              <h1>
                Compra y vende
                <br />
                <em>cerca de ti.</em>
              </h1>
              <p>Descubre productos y servicios en toda Colombia.</p>
              {search()}
            </div>
            <section>
              <div className="line">
                <h2>Explora por categorías</h2>
                <button className="link" onClick={() => setMore(!more)}>
                  {more ? "Ver menos" : "Ver todas"} <ArrowRight size={17} />
                </button>
              </div>
              <div className="cats">
                {categories.slice(0, more ? undefined : 8).map((c, i) => {
                  const Icon = icons[i] || Grid2X2;
                  return (
                    <a
                      key={c}
                      href={"/buscar?category=" + encodeURIComponent(c)}
                    >
                      <span>
                        <Icon size={26} strokeWidth={1.8} />
                      </span>
                      {c}
                    </a>
                  );
                })}
              </div>
            </section>
            {rows.some((i) => i.featured) &&
              group(
                "Publicaciones destacadas",
                rows.filter((i) => i.featured).slice(0, 4),
                "/buscar",
              )}
            {group(
              "Recién publicados",
              recent.slice(0, 8),
              "/buscar?order=new",
            )}
            <div className="line panel">
              <h2>¿Tienes algo para ofrecer?</h2>
              <a href="/publicar" className="btn">
                Publicar gratis
              </a>
            </div>
          </>
        )}
        {page === "buscar" && (
          <>
            <h2>{q.kind ? q.kind + "s" : "Explorar el marketplace"}</h2>
            {search()}
            <form className="filters">
              {["q", "city", "kind"].map((k) => (
                <input key={k} type="hidden" name={k} value={q[k] || ""} />
              ))}
              <select name="category" defaultValue={q.category}>
                <option value="">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select name="detail" defaultValue={q.detail}>
                <option value="">Estado o modalidad</option>
                {[
                  "Nuevo",
                  "Usado",
                  "Reacondicionado",
                  "Presencial",
                  "Remoto",
                  "Híbrido",
                ].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <input
                type="number"
                name="min"
                placeholder="Precio mínimo"
                defaultValue={q.min}
              />
              <input
                type="number"
                name="max"
                placeholder="Precio máximo"
                defaultValue={q.max}
              />
              <select name="order" defaultValue={q.order}>
                <option value="">Relevancia</option>
                <option value="new">Más recientes</option>
                <option value="asc">Menor precio</option>
                <option value="desc">Mayor precio</option>
              </select>
              <label>
                <input
                  type="checkbox"
                  name="verified"
                  value="1"
                  defaultChecked={!!q.verified}
                />{" "}
                Verificados
              </label>
              <button>Filtrar</button>
              <a href="/buscar">Limpiar</a>
            </form>
            {grid(rows)}
          </>
        )}
        {page === "guardados" && (
          <>
            <h2>Mis guardados</h2>
            {grid(rows)}
          </>
        )}
        {page === "tienda" && (
          <>
            <div className="panel">
              <h2>
                {store.name} {!!store.verified && <BadgeCheck />}
              </h2>
              <p>{store.bio}</p>
            </div>
            {grid(rows)}
          </>
        )}
        {page === "tiendas" && (
          <>
            <h2>Tiendas</h2>
            <div className="grid">
              {rows.map((s) => (
                <a className="panel" key={s.id} href={"/tienda/" + s.id}>
                  <Store />
                  <h3>
                    {s.name} {!!s.verified && <BadgeCheck />}
                  </h3>
                  {s.bio}
                </a>
              ))}
            </div>
          </>
        )}
        {page === "anuncio" && (
          <>
            <a className="link" href="/buscar">
              <ArrowLeft size={17} /> Volver al catálogo
            </a>
            <section className="detail">
              <div>
                <img className="cover" src={x.images[photo]} alt={x.title} />
                <div className="thumbs">
                  {x.images.map((src, i) => (
                    <button key={src} onClick={() => setPhoto(i)}>
                      <img src={src} alt={"Foto " + (i + 1)} />
                    </button>
                  ))}
                </div>
                <h2>Descripción</h2>
                <p>{x.description}</p>
              </div>
              <div className="panel stack">
                <small>
                  {x.category} / {x.kind}
                </small>
                <h2>{x.title}</h2>
                <strong>{money(x)}</strong>
                <p>{x.detail}</p>
                <p>
                  <MapPin size={18} /> {x.city}
                </p>
                {x.owner === "demo" ? (
                  <small>Ejemplo de demostración sin venta real</small>
                ) : (
                  <button
                    className="green"
                    onClick={() =>
                      run(async () => {
                        const { phone } = await request(
                          "listings/" + x.id + "/contact",
                        );
                        if (phone)
                          go(
                            "https://wa.me/57" +
                              phone +
                              "?text=" +
                              encodeURIComponent(
                                "Hola, me interesa " +
                                  x.title +
                                  " " +
                                  location.href,
                              ),
                          );
                      })
                    }
                  >
                    <MessageCircle /> Contactar por WhatsApp
                  </button>
                )}
                <button
                  className="outline"
                  onClick={() =>
                    me
                      ? mutate("favorites/" + x.id, { saved: !x.saved })
                      : go("/ingresar")
                  }
                >
                  <Heart /> {x.saved ? "Quitar de guardados" : "Guardar"}
                </button>
                <button
                  className="link"
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(location.href);
                      alert("Enlace copiado");
                    })
                  }
                >
                  <Share2 size={16} /> Copiar enlace
                </button>
                <a href={"/tienda/" + x.owner}>
                  <h3>
                    {x.name} {!!x.verified && <BadgeCheck size={18} />}
                  </h3>
                  Ver tienda →
                </a>
                <button
                  className="plain"
                  onClick={() => {
                    if (!me) return go("/ingresar");
                    const reason = prompt("Motivo del reporte");
                    if (reason)
                      run(async () => {
                        await request("reports/" + x.id, { reason });
                        alert("Reporte recibido");
                      });
                  }}
                >
                  <Flag size={16} />
                  Reportar
                </button>
              </div>
            </section>
            {related.length > 0 &&
              group("También te puede interesar", related, "/buscar")}
          </>
        )}
        {["ingresar", "restablecer"].includes(page) && (
          <form
            className="panel stack narrow"
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              run(async () => {
                const res = await request(
                  "auth/" +
                    (auth
                      ? "sign-in/email"
                      : signup
                        ? "sign-up/email"
                        : reset
                          ? "reset-password"
                          : "request-password-reset"),
                  reset
                    ? { newPassword: data.password, token: q.token }
                    : auth || signup
                      ? data
                      : {
                          email: data.email,
                          redirectTo: location.origin + "/restablecer",
                        },
                );
                if ((signup && !res.token) || (!signup && !auth && !reset)) {
                  alert("Revisa tu correo para continuar");
                  go("/ingresar");
                } else
                  go(
                    reset
                      ? "/ingresar"
                      : location.pathname === "/ingresar"
                        ? "/dashboard"
                        : location.href,
                  );
              });
            }}
          >
            <h2>{mode}</h2>
            {signup && (
              <input name="name" placeholder="Nombre o empresa" required />
            )}
            {!reset && (
              <input
                name="email"
                type="email"
                required
                placeholder="Correo electrónico"
              />
            )}
            {(auth || signup || reset) && (
              <input
                name="password"
                type="password"
                minLength={8}
                required
                placeholder="Contraseña de 8 caracteres o más"
              />
            )}
            <button>{mode}</button>
            {google && (
              <button
                className="outline"
                type="button"
                onClick={() =>
                  run(async () =>
                    go(
                      (
                        await request("auth/sign-in/social", {
                          provider: "google",
                          callbackURL: location.origin + "/dashboard",
                        })
                      ).url,
                    ),
                  )
                }
              >
                Continuar con Google
              </button>
            )}
            <button
              type="button"
              className="link"
              onClick={() =>
                reset
                  ? go("/ingresar")
                  : setMode(auth ? "Crear cuenta" : "Ingresar")
              }
            >
              {auth ? "Crear cuenta" : "Ingresar"}
            </button>
            {mail && auth && (
              <button
                className="plain"
                type="button"
                onClick={() => setMode("Recuperar contraseña")}
              >
                Olvidé mi contraseña
              </button>
            )}
          </form>
        )}
        {page === "publicar" && <Editor {...{ edit, categories, cities }} />}
        {stats && (
          <div className="grid">
            {Object.entries({
              total: "Publicaciones",
              active: "Activas",
              views: "Visitas",
              contacts: "Contactos",
            }).map(([key, label]) => (
              <div key={key} className="panel">
                <small>{label}</small>
                <h2>{stats[key]}</h2>
              </div>
            ))}
          </div>
        )}
        {page === "dashboard" && (
          <>
            <div className="line">
              <h2>Hola, {me.name}</h2>
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await request("auth/sign-out", {});
                    go("/");
                  })
                }
              >
                Cerrar sesión
              </button>
            </div>
            <div className="filters">
              <a className="link" href={"/tienda/" + me.id}>
                Ver mi tienda
              </a>
              <a href="/guardados">Guardados</a>
              {me.role === "admin" && <a href="/admin">Administración</a>}
            </div>
            <form
              className="panel stack"
              onSubmit={(e) => {
                e.preventDefault();
                mutate(
                  "store",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              <h3>Mi tienda</h3>
              <input
                name="name"
                required
                maxLength={80}
                defaultValue={me.name}
              />
              <textarea
                name="bio"
                placeholder="Presenta tu negocio"
                defaultValue={me.bio}
              />
              <button>Guardar cambios</button>
            </form>
            <h2>Mis publicaciones</h2>
          </>
        )}
        {page === "admin" && (
          <>
            <h2>Administración</h2>
            <details>
              <summary>Usuarios y tiendas ({admin.stores.length})</summary>
              {admin.stores.map((s: Seller) => (
                <div className="filters" key={s.id}>
                  {s.name}{" "}
                  <button
                    onClick={() => moderate("verified", s.id, !s.verified)}
                  >
                    {s.verified ? "Quitar verificación" : "Verificar"}
                  </button>
                  {s.role !== "admin" && (
                    <button
                      onClick={() => moderate("blocked", s.id, !s.blocked)}
                    >
                      {s.blocked ? "Reactivar" : "Suspender"}
                    </button>
                  )}
                </div>
              ))}
            </details>
            <details>
              <summary>Reportes ({admin.reports.length})</summary>
              {admin.reports.map((r: any) => (
                <p key={r.id}>
                  <a href={"/anuncio/" + r.lid}>{r.reason} ↗</a>
                  <button onClick={() => moderate("resolve", r.id)}>
                    Resolver
                  </button>
                </p>
              ))}
            </details>
            <details>
              <summary>Categorías</summary>
              {categories.map((c) => (
                <button
                  key={c}
                  className="plain"
                  onClick={() =>
                    confirm("¿Quitar " + c + "?") && moderate("remove", c)
                  }
                >
                  {c} ×
                </button>
              ))}
              <button
                onClick={() => {
                  const n = prompt("Nombre");
                  if (n) moderate("category", n);
                }}
              >
                Añadir
              </button>
            </details>
            <details>
              <summary>Auditoría</summary>
              {admin.audit.map((a: any) => (
                <p key={a.id}>
                  {new Date(a.created * 1000).toLocaleString("es-CO")} ·{" "}
                  {a.actor} · {a.action}
                </p>
              ))}
            </details>
            <h2>Moderar publicaciones</h2>
          </>
        )}
        {["dashboard", "admin"].includes(page) &&
          (rows.length ? (
            rows.map((i) => (
              <div key={i.id} className="panel filters">
                <img width="85" src={i.images[0]} alt="" />
                <div>
                  <b>{i.title}</b>
                  <p>
                    {i.status} · {i.views} visitas · {i.contacts} contactos
                  </p>
                </div>
                {admin ? (
                  <>
                    <details>
                      <summary>Revisar</summary>
                      {i.description}
                      <div className="thumbs">
                        {i.images.map((src) => (
                          <a key={src} href={src}>
                            <img src={src} alt="Foto" />
                          </a>
                        ))}
                      </div>
                    </details>
                    <button
                      onClick={() => moderate("featured", i.id, !i.featured)}
                    >
                      {i.featured ? "Quitar destacado" : "Destacar"}
                    </button>
                    <button
                      onClick={() => moderate("status", i.id, "Publicada")}
                    >
                      Aprobar
                    </button>
                    <button
                      onClick={() => moderate("status", i.id, "Rechazada")}
                    >
                      Rechazar
                    </button>
                  </>
                ) : (
                  <>
                    {i.status !== "Rechazada" && (
                      <>
                        <a className="link" href={"/publicar/" + i.id}>
                          Editar
                        </a>
                        <button
                          className="plain"
                          onClick={() =>
                            mutate("listings", {
                              ...i,
                              id: undefined,
                              status: "Borrador",
                            })
                          }
                        >
                          Duplicar
                        </button>
                        <select
                          value={i.status}
                          onChange={(e) =>
                            mutate("listings", { ...i, status: e.target.value })
                          }
                        >
                          {[
                            "Borrador",
                            "Publicada",
                            "Pausada",
                            "Vendida",
                            "Finalizada",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </>
                    )}
                    <button
                      className="plain"
                      aria-label="Eliminar"
                      onClick={() =>
                        confirm("¿Eliminar publicación?") &&
                        mutate("listings/" + i.id, undefined, "DELETE")
                      }
                    >
                      <Trash2 />
                    </button>
                  </>
                )}
              </div>
            ))
          ) : (
            <p>Aún no tienes publicaciones.</p>
          ))}
        {page === "ayuda" && (
          <div className="panel">
            <h2>Compra y vende con seguridad</h2>
            <p>
              Comprueba el producto y la identidad del vendedor antes de pagar.
              Evita los anticipos y reporta cualquier anuncio sospechoso desde
              su ficha.
            </p>
            <p>
              Tu tienda, tus fotos, el municipio y tu contacto de WhatsApp son
              públicos al publicar. Evita incluir tu dirección exacta o
              documentos personales.
            </p>
          </div>
        )}
        <div className="filters">
          {[offset - 24, offset + 24].map(
            (n) =>
              n >= 0 &&
              (n < offset || rows.length === 24) && (
                <a
                  className="link"
                  key={n}
                  href={"?" + new URLSearchParams({ ...q, offset: String(n) })}
                >
                  {n < offset ? "Anterior" : "Siguiente"}
                </a>
              ),
          )}
        </div>
      </main>
      <footer className="wrap line">
        <Logo />
        <a href="/ayuda">Ayuda y seguridad</a>
        <button className="plain" onClick={() => setDark(!dark)}>
          <SunMoon size={17} /> Tema
        </button>
      </footer>
      <div className="bottom">
        {[House, Search, Plus, Heart, UserRound].map((I, i) => (
          <a
            key={i}
            href={["/", "/buscar", "/publicar", "/guardados", "/dashboard"][i]}
          >
            <I size={21} />
            {["Inicio", "Buscar", "Publicar", "Guardados", "Cuenta"][i]}
          </a>
        ))}
      </div>
    </div>
  );
}
function Editor({
  edit,
  categories,
  cities,
}: {
  edit: Item | null;
  categories: string[];
  cities: string[];
}) {
  const [step, S] = useState(0),
    [images, set] = useState(edit?.images || []),
    [busy, B] = useState(false),
    [kind, K] = useState(edit?.kind || "Producto"),
    [preview, P] = useState<any>({});
  return (
    <form
      className="panel stack editor"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        if (step === 2 && !images.length) return alert("Añade una foto");
        if (step < 3) {
          P(data);
          S(step + 1);
          return;
        }
        if (!cities.includes(String(data.city)))
          return alert("Elige el municipio de la lista");
        B(true);
        run(async () => {
          try {
            await request("listings", { ...data, kind, images, id: edit?.id });
            go("/dashboard");
          } finally {
            B(false);
          }
        });
      }}
    >
      <small>PASO {step + 1} DE 4</small>
      <progress value={step + 1} max={4} />
      <h2>
        {
          [
            "¿Qué vas a publicar?",
            "Detalles del anuncio",
            "Fotografías",
            "Contacto y vista previa",
          ][step]
        }
      </h2>
      <fieldset hidden={step !== 0}>
        <select value={kind} onChange={(e) => K(e.target.value)}>
          <option>Producto</option>
          <option>Servicio</option>
        </select>
        <select name="category" defaultValue={edit?.category}>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </fieldset>
      <fieldset hidden={step !== 1}>
        <input
          name="title"
          required={step === 1}
          minLength={4}
          maxLength={110}
          defaultValue={edit?.title}
          placeholder="Título"
        />
        <textarea
          required={step === 1}
          name="description"
          minLength={8}
          maxLength={3000}
          placeholder="Descripción"
          defaultValue={edit?.description}
        />
        <input
          type="number"
          min="0"
          required={step === 1}
          name="price"
          placeholder="Precio en COP (0 para acordar)"
          defaultValue={edit?.price}
        />
        <input
          list="details"
          name="detail"
          maxLength={300}
          defaultValue={edit?.detail}
          placeholder={
            kind === "Producto"
              ? "Estado, entrega y características"
              : "Modalidad, tarifa y cobertura"
          }
        />
        <datalist id="details">
          {(kind === "Producto"
            ? ["Nuevo", "Usado", "Reacondicionado"]
            : ["Remoto", "Presencial", "Híbrido", "Desde", "Por hora"]
          ).map((d) => (
            <option key={d}>{d}</option>
          ))}
        </datalist>
      </fieldset>
      {step === 2 && (
        <>
          <label>
            Hasta 10 fotos JPG o PNG de 5 MB cada una
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png"
              disabled={busy}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length + images.length > 10)
                  return alert("Máximo 10 fotos");
                B(true);
                run(async () => {
                  try {
                    for (const f of files) {
                      const fd = new FormData();
                      fd.append("file", f);
                      const { url } = await request("uploads", fd);
                      set((old) => [...old, url]);
                    }
                  } finally {
                    B(false);
                  }
                });
              }}
            />
          </label>
          <p>La primera foto será la portada. Pulsa otra para cambiarla.</p>
          <div className="thumbs">
            {images.map((src) => (
              <div key={src}>
                <button
                  type="button"
                  onClick={() => set([src, ...images.filter((u) => u !== src)])}
                >
                  <img src={src} alt="Elegir portada" />
                </button>
                <button
                  type="button"
                  onClick={() => set(images.filter((u) => u !== src))}
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <img className="cover" src={images[0]} alt="Portada" />
          <h3>
            {preview.title} · {money({ ...preview, price: +preview.price })}
          </h3>
          <p>{preview.description}</p>
        </>
      )}
      <fieldset hidden={step !== 3}>
        <input
          list="cities"
          name="city"
          required={step === 3}
          placeholder="Municipio, departamento"
          defaultValue={edit?.city}
        />
        <input
          type="tel"
          name="phone"
          required={step === 3}
          pattern="3[0-9]{9}"
          placeholder="WhatsApp público (3XXXXXXXXX)"
          defaultValue={edit?.phone}
        />
        <select name="status" defaultValue={edit?.status || "Publicada"}>
          <option>Publicada</option>
          <option>Borrador</option>
          <option>Pausada</option>
          <option>Vendida</option>
          <option>Finalizada</option>
        </select>
      </fieldset>
      <div className="line">
        {step > 0 && (
          <button type="button" className="plain" onClick={() => S(step - 1)}>
            Atrás
          </button>
        )}
        <button disabled={busy}>
          {busy ? "Procesando…" : step === 3 ? "Guardar anuncio" : "Continuar"}
          <ArrowRight size={17} />
        </button>
      </div>
    </form>
  );
}
