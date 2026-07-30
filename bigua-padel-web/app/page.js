"use client";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

export const dynamic = "force-dynamic";

export default function Login() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [role, setRole] = useState(params.get("role") || "jugador");
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [clubName, setClubName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setError(error.message);
    router.push(role === "admin" ? "/admin" : "/jugador");
  }

  async function handleSignup(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) { setLoading(false); return setError(error.message); }

    let club_id = null;
    if (role === "admin") {
      // busca el club por nombre, o lo crea si no existe
      const { data: existing } = await supabase.from("clubs").select("id").eq("name", clubName).maybeSingle();
      if (existing) {
        club_id = existing.id;
      } else {
        const { data: created, error: clubError } = await supabase
          .from("clubs").insert({ name: clubName }).select("id").single();
        if (clubError) { setLoading(false); return setError(clubError.message); }
        club_id = created.id;
      }
    }

    const { error: profileError } = await supabase.from("profiles").insert({
      id: data.user.id,
      role,
      club_id,
      first_name: firstName,
      last_name: lastName,
      whatsapp,
    });

    setLoading(false);
    if (profileError) return setError(profileError.message);
    router.push(role === "admin" ? "/admin" : "/jugador");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white border border-[#E4E0D3] rounded-2xl p-6">
        <h1 className="display text-xl mb-4 text-center">Bigua Padel Tour</h1>

        <div className="flex gap-2 mb-4">
          <button onClick={() => setRole("jugador")} className={`flex-1 rounded-full py-2 text-sm font-bold ${role === "jugador" ? "bg-ink text-lime" : "border border-ink"}`}>Jugador</button>
          <button onClick={() => setRole("admin")} className={`flex-1 rounded-full py-2 text-sm font-bold ${role === "admin" ? "bg-ink text-lime" : "border border-ink"}`}>Administrador</button>
        </div>

        <div className="flex gap-2 mb-4 text-xs font-bold">
          <button onClick={() => setMode("login")} className={mode === "login" ? "underline" : "text-[#5B6660]"}>Ya tengo cuenta</button>
          <span>·</span>
          <button onClick={() => setMode("signup")} className={mode === "signup" ? "underline" : "text-[#5B6660]"}>Crear cuenta</button>
        </div>

        <form onSubmit={mode === "login" ? handleLogin : handleSignup} className="space-y-3">
          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#D8D4C4] rounded-lg px-3 py-2 text-sm" />
          <input required type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#D8D4C4] rounded-lg px-3 py-2 text-sm" />

          {mode === "signup" && (
            <>
              <input required placeholder="Nombre" value={firstName} onChange={(e) => setFirstName(e.target.value)}
                className="w-full border border-[#D8D4C4] rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="Apellido" value={lastName} onChange={(e) => setLastName(e.target.value)}
                className="w-full border border-[#D8D4C4] rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="WhatsApp (549...)" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full border border-[#D8D4C4] rounded-lg px-3 py-2 text-sm" />
              {role === "admin" && (
                <input required placeholder="Nombre de tu club" value={clubName} onChange={(e) => setClubName(e.target.value)}
                  className="w-full border border-[#D8D4C4] rounded-lg px-3 py-2 text-sm" />
              )}
            </>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button disabled={loading} type="submit" className="w-full bg-ink text-lime rounded-full py-2.5 text-sm font-bold">
            {loading ? "Un momento..." : mode === "login" ? "Entrar" : "Crear cuenta"}
          </button>
        </form>
      </div>
    </div>
  );
}
