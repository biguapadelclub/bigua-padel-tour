"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

const FORMATS = [
  { value: "grupos_llaves", label: "Grupos + llaves eliminatoria" },
  { value: "americano_individual", label: "Americano individual" },
  { value: "americano_parejas", label: "Americano de parejas" },
];
const TIPOS = ["Caballeros", "Damas", "Mixto"];
const NIVELES = ["Principiante", "8va", "7ma", "6ta", "5ta", "4ta", "3ra", "2da", "1ra", "Suma 7", "Suma 8", "Suma 9", "Suma 10", "Suma 11", "Suma 12", "Suma 13", "Suma 14", "Suma 15", "Suma 16", "Personalizada"];

const emptyCat = () => ({ tipo: TIPOS[0], nivel: NIVELES[0], custom: "" });
const blankForm = () => ({
  name: "", start_date: "", status: "semana", format: FORMATS[0].value,
  price: "", max_spots: "", notes: "", is_circuit_event: false,
  numCats: 1, cats: [emptyCat()],
});

export default function AdminPanel() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [club, setClub] = useState(null);
  const [tournaments, setTournaments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(blankForm());

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login?role=admin");

      const { data: prof, error: profErr } = await supabase
        .from("profiles").select("*").eq("id", session.user.id).single();

      if (profErr || !prof || prof.role !== "admin") {
        return router.push("/login?role=admin");
      }
      setProfile(prof);

      const { data: clubData } = await supabase.from("clubs").select("*").eq("id", prof.club_id).single();
      setClub(clubData);

      await loadTournaments(prof.club_id);
      setLoading(false);
    }
    load();
  }, []);

  async function loadTournaments(clubId) {
    const { data } = await supabase
      .from("tournaments")
      .select("*, tournament_categories(categories(id, tipo, nivel))")
      .eq("club_id", clubId)
      .order("start_date", { ascending: true });
    setTournaments(data || []);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  function setNumCats(n) {
    n = Math.max(1, Math.min(12, Number(n) || 1));
    setForm((f) => {
      const cats = [...f.cats];
      while (cats.length < n) cats.push(emptyCat());
      while (cats.length > n) cats.pop();
      return { ...f, numCats: n, cats };
    });
  }

  function updateCat(i, field, value) {
    setForm((f) => {
      const cats = [...f.cats];
      cats[i] = { ...cats[i], [field]: value };
      return { ...f, cats };
    });
  }

  async function resolveCategoryId(cat) {
    const tipo = cat.tipo;
    const nivel = cat.nivel === "Personalizada" ? (cat.custom || "Personalizada") : cat.nivel;
    const isCustom = cat.nivel === "Personalizada";

    const { data: existing } = await supabase
      .from("categories").select("id")
      .eq("tipo", tipo).eq("nivel", nivel).eq("club_id", profile.club_id)
      .maybeSingle();
    if (existing) return existing.id;

    const { data: created, error: catErr } = await supabase
      .from("categories")
      .insert({ tipo, nivel, is_custom: isCustom, club_id: profile.club_id })
      .select("id").single();
    if (catErr) throw catErr;
    return created.id;
  }

  async function createTournament(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const categoryIds = [];
      for (const cat of form.cats) {
        categoryIds.push(await resolveCategoryId(cat));
      }

      const { data: tournament, error: tErr } = await supabase
        .from("tournaments")
        .insert({
          club_id: profile.club_id,
          name: form.name,
          format: form.format,
          status: form.status,
          start_date: form.start_date,
          price: Number(form.price) || 0,
          max_spots: Number(form.max_spots) || 16,
          notes: form.notes,
          is_circuit_event: form.is_circuit_event,
          importance_weight: form.is_circuit_event ? 1.5 : 1.0,
        })
        .select("id").single();
      if (tErr) throw tErr;

      const links = categoryIds.map((category_id) => ({ tournament_id: tournament.id, category_id }));
      const { error: linkErr } = await supabase.from("tournament_categories").insert(links);
      if (linkErr) throw linkErr;

      setForm(blankForm());
      setShowForm(false);
      await loadTournaments(profile.club_id);
    } catch (err) {
      setError(err.message || "No se pudo crear el torneo");
    }
    setSaving(false);
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-[#5B6660]">Cargando...</div>;

  return (
    <div className="min-h-screen" style={{ background: "#F6F4EC", color: "#132420" }}>
      <style>{`
        .display { font-family: 'Arial Black', sans-serif; letter-spacing: -0.01em; }
        .card { background: #fff; border: 1px solid #E4E0D3; border-radius: 14px; }
        .btn-primary { background: #132420; color: #C6F135; font-weight: 700; }
        .btn-outline { border: 1.5px solid #132420; color: #132420; font-weight: 700; }
        input, select, textarea { border: 1.5px solid #D8D4C4; border-radius: 8px; padding: 8px 10px; width: 100%; background: #fff; font-family: inherit; }
      `}</style>

      <header className="bg-[#132420]">
        <div className="max-w-5xl mx-auto px-6 py-7 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[#C6F135] text-xs font-bold uppercase tracking-widest mb-1">Admin · {club?.name}</p>
            <h1 className="display text-white text-2xl">Panel de administrador</h1>
          </div>
          <button onClick={logout} className="text-white/70 hover:text-white text-xs font-bold border border-white/20 rounded-full px-3 py-2">Salir</button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="display text-xl">Torneos de {club?.name}</h2>
          <button onClick={() => setShowForm(true)} className="btn-primary rounded-full px-4 py-2 text-sm">+ Nuevo torneo</button>
        </div>

        {tournaments.length === 0 ? (
          <div className="card p-8 text-center text-[#5B6660]">Todavía no creaste ningún torneo.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {tournaments.map((t) => (
              <div key={t.id} className="card p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold">{t.name}</h3>
                    <p className="text-sm text-[#5B6660]">{t.start_date} · {FORMATS.find((f) => f.value === t.format)?.label}</p>
                  </div>
                  <span className="text-xs font-bold bg-[#F1EFE4] px-2 py-1 rounded-full">{t.status === "semana" ? "Esta semana" : "Próximo"}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {t.tournament_categories?.map((tc) => (
                    <span key={tc.categories.id} className="text-xs px-2 py-0.5 rounded-md bg-[#EAF7C7] text-[#3A5A0E] font-medium">
                      {tc.categories.tipo} {tc.categories.nivel}
                    </span>
                  ))}
                </div>
                {t.notes && <p className="text-xs text-[#5B6660] mt-2.5 italic">{t.notes}</p>}
                <div className="text-xs text-[#5B6660] mt-3 pt-3 border-t border-[#EEEBDF]">
                  Cupo: {t.max_spots} · ${Number(t.price).toLocaleString("es-AR")}
                  {t.is_circuit_event && <span className="ml-2 font-bold text-[#8FAF0F]">· Evento del circuito</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 overflow-y-auto" onClick={() => setShowForm(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={createTournament} className="card w-full max-w-lg p-6 space-y-3 my-8">
            <h3 className="display text-lg">Nuevo torneo</h3>

            <input required placeholder="Nombre del torneo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />

            <div className="grid grid-cols-2 gap-2">
              <input required type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
                {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="semana">Activo esta semana</option>
                <option value="proximo">Próximo</option>
              </select>
              <label className="flex items-center gap-2 text-xs font-bold border border-[#D8D4C4] rounded-lg px-3">
                <input type="checkbox" className="w-auto" checked={form.is_circuit_event} onChange={(e) => setForm({ ...form, is_circuit_event: e.target.checked })} />
                Evento del circuito (todos los clubes)
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Precio inscripción" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <input placeholder="Cupo (jugadores)" type="number" value={form.max_spots} onChange={(e) => setForm({ ...form, max_spots: e.target.value })} />
            </div>

            <div>
              <p className="text-xs font-bold mb-1.5 text-[#5B6660]">Cantidad de categorías</p>
              <input type="number" min="1" max="12" value={form.numCats} onChange={(e) => setNumCats(e.target.value)} />
            </div>

            <div className="space-y-2">
              {form.cats.map((c, i) => (
                <div key={i} className="border border-[#EEEBDF] rounded-lg p-2.5">
                  <p className="text-xs font-bold text-[#5B6660] mb-1.5">Categoría {i + 1}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={c.tipo} onChange={(e) => updateCat(i, "tipo", e.target.value)}>
                      {TIPOS.map((t) => <option key={t}>{t}</option>)}
                    </select>
                    <select value={c.nivel} onChange={(e) => updateCat(i, "nivel", e.target.value)}>
                      {NIVELES.map((n) => <option key={n}>{n}</option>)}
                    </select>
                  </div>
                  {c.nivel === "Personalizada" && (
                    <input className="mt-2" placeholder="Nombre de la categoría personalizada" value={c.custom} onChange={(e) => updateCat(i, "custom", e.target.value)} />
                  )}
                </div>
              ))}
            </div>

            <div>
              <p className="text-xs font-bold mb-1.5 text-[#5B6660]">Observaciones / descripción del torneo</p>
              <textarea rows={3} placeholder="Ej: sistema de puntuación, premios, reglas particulares..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-outline rounded-full px-4 py-2 text-sm flex-1">Cancelar</button>
              <button disabled={saving} type="submit" className="btn-primary rounded-full px-4 py-2 text-sm flex-1">{saving ? "Creando..." : "Crear torneo"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
