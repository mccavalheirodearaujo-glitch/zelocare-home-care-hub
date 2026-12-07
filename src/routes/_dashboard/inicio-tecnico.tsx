
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Scale,
  HeartHandshake,
  Users,
  ClipboardList,
  Plus,
  ChevronRight,
  UserRound,
} from "lucide-react";

import {
  listarPacientesFirestore,
  type Paciente,
} from "@/lib/pacientes";

import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute(
  "/_dashboard/inicio-tecnico",
)({
  head: () => ({
    meta: [
      { title: "Início — ZeloCare" },
      {
        name: "description",
        content: "Área do técnico de enfermagem.",
      },
    ],
  }),
  component: InicioTecnicoPage,
});

function InicioTecnicoPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const usuario = auth.currentUser;

        if (!usuario) {
          throw new Error("Sessão não autenticada.");
        }

        const token = await usuario.getIdTokenResult();

        if (
          token.claims["papel"] !== "tecnico" ||
          typeof token.claims["tecnicoId"] !== "string" ||
          !token.claims["tecnicoId"]
        ) {
          throw new Error("Acesso não autorizado.");
        }

        const resultado = await listarPacientesFirestore();

        if (!ativo) return;

        setPacientes(
          [...resultado].sort((a, b) =>
            a.nome.localeCompare(b.nome, "pt-BR", {
              sensitivity: "base",
            }),
          ),
        );

        setErro("");
      } catch (error) {
        if (!ativo) return;

        console.error(
          "Erro ao carregar a área do técnico:",
          error,
        );

        setPacientes([]);
        setErro(
          "Não foi possível carregar seus pacientes. Atualize a página para tentar novamente.",
        );
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, []);

  const processosJudiciais = pacientes.filter(
    (paciente) =>
      paciente.tipoAtendimento === "Processo Judicial",
  ).length;

  const particulares = pacientes.filter(
    (paciente) =>
      paciente.tipoAtendimento === "Particular",
  ).length;

  const cards = [
    {
      label: "Processo Judicial",
      valor: processosJudiciais,
      icon: Scale,
    },
    {
      label: "Particulares",
      valor: particulares,
      icon: HeartHandshake,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Início
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Acompanhe seus pacientes e registre seus atendimentos.
        </p>
      </div>

      {carregando && (
        <p
          role="status"
          className="text-sm text-muted-foreground"
        >
          Carregando seus pacientes...
        </p>
      )}

      {erro && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          {erro}
        </p>
      )}

      {/* RESUMO DOS PACIENTES */}

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {cards.map(({ label, valor, icon: Icon }) => (
          <div
            key={label}
            className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:p-5"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
              <Icon className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground">
                {carregando || erro ? "—" : valor}
              </p>

              <p className="text-sm font-medium text-foreground">
                {label}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Pacientes vinculados
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ACESSOS RÁPIDOS */}

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Button
          asChild
          className="h-auto justify-start rounded-xl p-4 shadow-none sm:p-5"
        >
          <Link
            to="/evolucoes/nova"
            className="flex items-center gap-3"
          >
            <Plus className="h-5 w-5 shrink-0" />

            <span className="whitespace-normal text-left">
              Nova evolução
            </span>
          </Link>
        </Button>

        <Button
          asChild
          variant="outline"
          className="h-auto justify-start rounded-xl bg-card p-4 shadow-none sm:p-5"
        >
          <Link
            to="/evolucoes"
            className="flex items-center gap-3"
          >
            <ClipboardList className="h-5 w-5 shrink-0 text-primary" />

            <span className="whitespace-normal text-left">
              Minhas evoluções
            </span>
          </Link>
        </Button>
      </div>

      {/* PACIENTES VINCULADOS */}

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <Users className="h-5 w-5" />
            </div>

            <h2 className="font-semibold text-foreground">
              Meus pacientes
            </h2>
          </div>

          {!carregando && !erro && (
            <span className="text-xs text-muted-foreground sm:text-sm">
              {pacientes.length}{" "}
              {pacientes.length === 1
                ? "paciente"
                : "pacientes"}
            </span>
          )}
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {!carregando &&
            !erro &&
            pacientes.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <Users className="h-9 w-9 text-muted-foreground" />

                <p className="font-medium text-foreground">
                  Nenhum paciente vinculado
                </p>

                <p className="max-w-sm text-sm text-muted-foreground">
                  Os pacientes associados ao seu cadastro
                  pela administração aparecerão aqui.
                </p>
              </div>
            )}

          {!erro &&
            pacientes.map((paciente) => (
              <div
                key={paciente.id}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-border p-3 sm:p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <UserRound className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-foreground">
                    {paciente.nome}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {paciente.tipoAtendimento}
                    {" · "}
                    {paciente.status}
                  </p>
                </div>

                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="shrink-0 text-primary"
                >
                  <Link
                    to="/evolucoes/nova"
                    aria-label={`Abrir formulário de evolução para ${paciente.nome}`}
                  >
                    <Plus className="h-4 w-4 sm:mr-1" />

                    <span className="hidden sm:inline">
                      Evolução
                    </span>

                    <ChevronRight className="ml-1 hidden h-4 w-4 sm:block" />
                  </Link>
                </Button>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}

