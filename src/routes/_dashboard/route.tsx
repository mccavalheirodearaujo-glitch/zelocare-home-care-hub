import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { HeartPulse, Home, Users, Stethoscope, BedDouble, ClipboardList, LogOut } from "lucide-react";

import { auth } from "@/lib/firebase";

export const Route = createFileRoute("/_dashboard")({
  component: DashboardLayout,
});

const menu = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/usuarios", label: "Usuários", icon: Users },
  { to: "/tecnicos", label: "Técnicos", icon: Stethoscope },
  { to: "/pacientes", label: "Pacientes", icon: BedDouble },
  { to: "/evolucoes", label: "Evoluções", icon: ClipboardList },
] as const;

function DashboardLayout() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState<User | null>(null);
  const [verificando, setVerificando] = useState(true);
  const [saindo, setSaindo] = useState(false);
  const [erroSaida, setErroSaida] = useState("");

  useEffect(() => {
    const cancelarObservacao = onAuthStateChanged(
      auth,
      (usuarioFirebase) => {
        setUsuario(usuarioFirebase);
        setVerificando(false);

        if (!usuarioFirebase) {
          void navigate({ to: "/login", replace: true });
        }
      },
      () => {
        setUsuario(null);
        setVerificando(false);
        void navigate({ to: "/login", replace: true });
      },
    );

    return () => cancelarObservacao();
  }, [navigate]);

  const sair = async () => {
    if (saindo) return;

    setSaindo(true);
    setErroSaida("");

    try {
      await signOut(auth);
      await navigate({ to: "/login", replace: true });
    } catch {
      setErroSaida("Não foi possível sair. Tente novamente.");
    } finally {
      setSaindo(false);
    }
  };

  if (verificando || !usuario) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Verificando acesso ao ZeloCare...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="flex w-64 flex-col bg-primary text-primary-foreground">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-foreground/15">
            <HeartPulse className="h-5 w-5" />
          </div>

          <span className="text-xl font-bold tracking-tight">ZeloCare</span>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {menu.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeProps={{
                className: "bg-primary-foreground/20 font-semibold",
              }}
              inactiveProps={{
                className: "text-primary-foreground/80 hover:bg-primary-foreground/10",
              }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition"
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="px-3 pb-6">
          {erroSaida && (
            <p role="alert" className="mb-3 px-3 text-xs text-primary-foreground">
              {erroSaida}
            </p>
          )}

          <button
            type="button"
            onClick={sair}
            disabled={saindo}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-primary-foreground/80 transition hover:bg-primary-foreground/10 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            {saindo ? "Saindo..." : "Sair"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-8 py-4">
          <h2 className="text-lg font-semibold text-foreground">Olá, Maria Araújo!</h2>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              MA
            </div>

            <div className="text-sm">
              <p className="font-medium text-foreground">Maria Araújo</p>
              <p className="text-xs text-muted-foreground">Gestora</p>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
