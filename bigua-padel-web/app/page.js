import { supabase } from "../lib/supabaseClient";
import Link from "next/link";

// Esta página trae los torneos reales desde Supabase, sin necesidad de login.
async function getTournaments() {
  const { data, error } = await supabase
    .from("tournaments")
    .select("id, name, start_date, status, price, max_spots, notes, format, clubs(name)")
    .order("start_date", { ascending: true });

  if (error) {
    console.error(error);
    return [];
  }
  return data || [];
}

function TourneyCard({ t }) {
  return (
    <div className="bg-white border border-[#E4E0D3] rounded-2xl p-5">
      <div className="flex justify-between items-start gap-2">
        <div>
          <h3 className="font-bold leading-tight">{t.name}</h3>
          <p className="text-xs text-[#5B6660]">{t.clubs?.name} · {t.start_date}</p>
        </div>
        <span className="text-xs font-bold bg-[#F1EFE4] px-2 py-1 rounded-full whitespace-nowrap">
          {t.format}
        </span>
      </div>
      {t.notes && <p className="text-xs text-[#5B6660] mt-2.5 italic">{t.notes}</p>}
      <div className="text-xs text-[#5B6660] mt-2.5">
        Cupo: {t.max_spots} · ${Number(t.price).toLocaleString("es-AR")}
      </div>
    </div>
  );
}

export default async function Home() {
  const tournaments = await getTournaments();
  const semana = tournaments.filter((t) => t.status === "semana");
  const proximos = tournaments.filter((t) => t.status !== "semana");

  return (
    <div>
      <header className="bg-ink">
        <div className="max-w-5xl mx-auto px-6 py-9 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="display text-white text-2xl md:text-3xl">Bigua Padel Tour</h1>
            <p className="text-white/60 mt-1 text-sm max-w-sm">
              Torneos, inscripciones, ranking y cobros, todo en un mismo lugar.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/login?role=jugador" className="rounded-full px-4 py-2.5 text-sm font-bold bg-white/10 text-white border border-white/25">
              Soy jugador
            </Link>
            <Link href="/login?role=admin" className="rounded-full px-4 py-2.5 text-sm font-bold bg-lime text-ink">
              Soy administrador
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-9">
        <section>
          <h2 className="display text-xl mb-4">Activos esta semana</h2>
          {semana.length === 0 ? (
            <p className="text-sm text-[#5B6660]">No hay torneos activos esta semana.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {semana.map((t) => <TourneyCard key={t.id} t={t} />)}
            </div>
          )}
        </section>

        <section>
          <h2 className="display text-xl mb-4">Próximos torneos</h2>
          {proximos.length === 0 ? (
            <p className="text-sm text-[#5B6660]">Todavía no hay torneos próximos cargados.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {proximos.map((t) => <TourneyCard key={t.id} t={t} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
