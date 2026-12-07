
import {
  createFileRoute,
  Link,
  Outlet,
  useNavigate,
  useLocation,
} from "@tanstack/react-router";

import { useEffect, useState } from "react";

import {
  onIdTokenChanged,
  signOut,
  type User,
} from "firebase/auth";

import {
  HeartPulse,
  Home,
  Stethoscope,
  BedDouble,
  ClipboardList,
  PenLine,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";

export const Route = createFileRoute("/_dashboard")({
  component: DashboardLayout,
});

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

type Perfil = "administradora" | "tecnico";

const menuAdministradora = [
  {
    to: "/home",
    label: "Home",
    icon: Home,
  },
  {
    to: "/tecnicos",
    label: "Técnicos",
    icon: Stethoscope,
  },
  {
    to: "/pacientes",
    label: "Pacientes",
    icon: BedDouble,
  },
  {
    to: "/evolucoes",
    label: "Evoluções",
    icon: ClipboardList,
  },
] as const;

const menuTecnico = [
  {
    to: "/inicio-tecnico",
    label: "Home",
    icon: Home,
  },
  {
    to: "/meus-pacientes",
    label: "Meus Pacientes",
    icon: BedDouble,
  },
  {
    to: "/evolucoes",
    label: "Evoluções",
    icon: ClipboardList,
  },
  {
    to: "/minha-assinatura",
    label: "Minha Assinatura",
    icon: PenLine,
  },
] as const;

function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [usuario, setUsuario] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [verificando, setVerificando] = useState(true);
  const [saindo, setSaindo] = useState(false);
  const [erroSaida, setErroSaida] = useState("");
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    let ativo = true;
    let versao = 0;

    const cancelarObservacao = onIdTokenChanged(
      auth,
      async (usuarioFirebase) => {
        const atual = ++versao;

        if (!ativo) return;

        setVerificando(true);
        setUsuario(null);
        setPerfil(null);

        if (!usuarioFirebase) {
          setVerificando(false);

          void navigate({
            to: "/login",
            replace: true,
          });

          return;
        }

        try {
          const token =
            await usuarioFirebase.getIdTokenResult();

          if (!ativo || atual !== versao) return;

          let perfilIdentificado: Perfil | null = null;

          if (usuarioFirebase.uid === ADMIN_UID) {
            perfilIdentificado = "administradora";
          } else if (
            token.claims["papel"] === "tecnico" &&
            typeof token.claims["tecnicoId"] === "string" &&
            token.claims["tecnicoId"].length > 0
          ) {
            perfilIdentificado = "tecnico";
          }

          if (!perfilIdentificado) {
            await signOut(auth);

            if (ativo) {
              void navigate({
                to: "/login",
                replace: true,
              });
            }

            return;
          }

          setUsuario(usuarioFirebase);
          setPerfil(perfilIdentificado);
          setVerificando(false);
        } catch {
          if (!ativo || atual !== versao) return;

          setUsuario(null);
          setPerfil(null);
          setVerificando(false);

          try {
            await signOut(auth);
          } finally {
            if (ativo) {
              void navigate({
                to: "/login",
                replace: true,
              });
            }
          }
        }
      },
      () => {
        if (!ativo) return;

        versao++;

        setUsuario(null);
        setPerfil(null);
        setVerificando(false);

        void navigate({
          to: "/login",
          replace: true,
        });
      },
    );

    return () => {
      ativo = false;
      cancelarObservacao();
    };
  }, [navigate]);

  /* =========================
     CONTROLE DE NAVEGAÇÃO
  ========================= */

  const caminho =
    location.pathname.replace(/\/+$/, "") || "/";

  const paginaExclusivaTecnico =
    caminho === "/inicio-tecnico" ||
    caminho === "/meus-pacientes" ||
    caminho === "/minha-assinatura";

  const paginaEvolucoes =
    caminho === "/evolucoes" ||
    caminho.startsWith("/evolucoes/");

  const caminhoPermitido =
    (perfil === "administradora" &&
      !paginaExclusivaTecnico) ||
    (perfil === "tecnico" &&
      (paginaExclusivaTecnico || paginaEvolucoes));

  useEffect(() => {
    if (
      verificando ||
      !usuario ||
      !perfil ||
      caminhoPermitido
    ) {
      return;
    }

    void navigate({
      to:
        perfil === "tecnico"
          ? "/inicio-tecnico"
          : "/home",
      replace: true,
    });
  }, [
    verificando,
    usuario,
    perfil,
    caminhoPermitido,
    navigate,
  ]);

  useEffect(() => {
    setMenuAberto(false);
  }, [location.pathname]);

  /* =========================
     ENCERRAR SESSÃO
  ========================= */

  const sair = async () => {
    if (saindo) return;

    setSaindo(true);
    setErroSaida("");

    try {
      await signOut(auth);

      await navigate({
        to: "/login",
        replace: true,
      });
    } catch {
      setErroSaida(
        "Não foi possível sair. Tente novamente.",
      );
    } finally {
      setSaindo(false);
    }
  };

  /* =========================
     VERIFICAÇÃO DE ACESSO
  ========================= */

  if (verificando || !usuario || !perfil) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">
          Verificando acesso ao ZeloCare...
        </p>
      </div>
    );
  }

  const menu =
    perfil === "administradora"
      ? menuAdministradora
      : menuTecnico;

  const nomeUsuario =
    usuario.displayName ||
    usuario.email?.split("@")[0] ||
    "Conta";

  const iniciais = nomeUsuario
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  const descricaoPerfil =
    perfil === "administradora"
      ? "Administradora"
      : "Téc. Enfermagem";

  return (
    <div className="flex min-h-screen bg-background">
      {/* FUNDO DO MENU MOBILE */}

      {menuAberto && (
        <div
          onClick={() => setMenuAberto(false)}
          className="fixed inset-0 z-30 bg-foreground/40 lg:hidden"
        />
      )}

      {/* MENU LATERAL */}

      <aside
        id="menu-principal"
        className={`${menuAberto ? "flex" : "hidden"} fixed inset-y-0 left-0 z-40 w-64 shrink-0 flex-col overflow-y-auto bg-primary text-primary-foreground lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-foreground/15">
            <HeartPulse className="h-5 w-5" />
          </div>

          <span className="text-xl font-bold">
            ZeloCare
          </span>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Fechar menu"
            onClick={() => setMenuAberto(false)}
            className="ml-auto text-primary-foreground lg:hidden"
          >
            <X />
          </Button>
        </div>

        {/* OPÇÕES DE NAVEGAÇÃO */}

        <nav className="flex-1 space-y-1 px-3">
          {menu.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMenuAberto(false)}
              activeProps={{
                className:
                  "bg-primary-foreground/20 font-semibold",
              }}
              inactiveProps={{
                className:
                  "text-primary-foreground/80 hover:bg-primary-foreground/10",
              }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition"
            >
              <Icon className="h-4 w-4" />

              {label}
            </Link>
          ))}
        </nav>

        {/* BOTÃO SAIR */}

        <div className="px-3 pb-6">
          {erroSaida && (
            <p
              role="alert"
              className="mb-3 px-3 text-xs text-primary-foreground"
            >
              {erroSaida}
            </p>
          )}

          <Button
            variant="ghost"
            type="button"
            onClick={sair}
            disabled={saindo}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-primary-foreground/80 transition hover:bg-primary-foreground/10 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />

            {saindo ? "Saindo..." : "Sair"}
          </Button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Abrir menu"
              aria-controls="menu-principal"
              aria-expanded={menuAberto}
              onClick={() => setMenuAberto(true)}
              className="shrink-0 lg:hidden"
            >
              <Menu />
            </Button>

            <h2 className="truncate text-base font-semibold text-foreground sm:text-lg">
              Olá, {nomeUsuario}!
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {iniciais}
            </div>

            <div className="hidden text-sm sm:block">
              <p className="font-medium text-foreground">
                {nomeUsuario}
              </p>

              <p className="text-xs text-muted-foreground">
                {descricaoPerfil}
              </p>
            </div>
          </div>
        </header>

        {/* CONTEÚDO DAS PÁGINAS */}

        <main className="dashboard-content min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {caminhoPermitido ? (
            <Outlet />
          ) : (
            <div className="flex min-h-[200px] items-center justify-center">
              <p className="text-sm text-muted-foreground">
                Redirecionando...
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
