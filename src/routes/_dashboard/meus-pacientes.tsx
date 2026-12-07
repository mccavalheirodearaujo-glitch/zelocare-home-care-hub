
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import {
  Scale,
  HeartHandshake,
  Search,
  Users,
  UserRound,
  Plus,
} from "lucide-react";

import {
  listarPacientesFirestore,
  type Paciente,
} from "@/lib/pacientes";

import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute(
  "/_dashboard/meus-pacientes",
)({
  head: () => ({
    meta: [
      { title: "Meus Pacientes — ZeloCare" },
      {
        name: "description",
        content: "Pacientes vinculados ao técnico de enfermagem.",
      },
    ],
  }),
  component: MeusPacientesPage,
});

function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function classeStatus(status: string): string {
  switch (status) {
    case "Ativo":
      return "bg-emerald-50 text-emerald-700";

    case "Internado":
      return "bg-blue-50 text-blue-700";

    case "Suspenso":
      return "bg-amber-50 text-amber-700";

    case "Óbito":
      return "bg-slate-100 text-slate-600";

    default:
      return "bg-muted text-muted-foreground";
  }
}

function MeusPacientesPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"az" | "za">("az");
  const [filtroStatus, setFiltroStatus] = useState("Todos");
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

        setPacientes(resultado);
        setErro("");
      } catch (error) {
        if (!ativo) return;

        console.error(
          "Erro ao carregar pacientes vinculados:",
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

  const pacientesFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca);

    return pacientes
      .filter((paciente) => {
        const correspondeBusca = normalizarTexto(
          paciente.nome,
        ).includes(termo);

        const correspondeStatus =
          filtroStatus === "Todos" ||
          paciente.status === filtroStatus;

        return correspondeBusca && correspondeStatus;
      })
      .sort((a, b) => {
        const comparacao = a.nome.localeCompare(
          b.nome,
          "pt-BR",
          { sensitivity: "base" },
        );

        return ordem === "az"
          ? comparacao
          : -comparacao;
      });
  }, [pacientes, busca, ordem, filtroStatus]);

  const cards = [
    {
      label: "Processos Judiciais",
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
    <div className="mx-auto max-w-6xl space-y-6">
      {/* CABEÇALHO */}

      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Meus Pacientes
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Consulte os pacientes vinculados ao seu cadastro.
        </p>
      </div>

      {carregando && (
        <p
          role="status"
          className="text-sm text-muted-foreground"
        >
          Carregando pacientes...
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

      {/* RESUMO DOS ATENDIMENTOS */}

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

              <p className="text-sm text-muted-foreground">
                {label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* BUSCA E FILTROS */}

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div>
            <label
              htmlFor="busca-paciente"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Buscar paciente
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <input
                id="busca-paciente"
                type="search"
                value={busca}
                onChange={(event) =>
                  setBusca(event.target.value)
                }
                placeholder="Digite o nome do paciente"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="status-paciente"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Status
            </label>

            <select
              id="status-paciente"
              value={filtroStatus}
              onChange={(event) =>
                setFiltroStatus(event.target.value)
              }
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="Todos">Todos os status</option>
              <option value="Ativo">Ativos</option>
              <option value="Internado">Internados</option>
              <option value="Suspenso">Suspensos</option>
              <option value="Óbito">Óbitos</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ordem-paciente"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Ordenar por nome
            </label>

            <select
              id="ordem-paciente"
              value={ordem}
              onChange={(event) =>
                setOrdem(
                  event.target.value === "za"
                    ? "za"
                    : "az",
                )
              }
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="az">Nome: A–Z</option>
              <option value="za">Nome: Z–A</option>
            </select>
          </div>
        </div>

        {!carregando && !erro && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Exibindo {pacientesFiltrados.length} de{" "}
              {pacientes.length} pacientes
            </p>

            {(busca ||
              filtroStatus !== "Todos" ||
              ordem !== "az") && (
              <button
                type="button"
                onClick={() => {
                  setBusca("");
                  setFiltroStatus("Todos");
                  setOrdem("az");
                }}
                className="text-xs font-medium text-primary hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </section>

      {/* LISTAGEM DOS PACIENTES */}

      {!carregando && !erro && (
        <>
          {pacientesFiltrados.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-5 py-12 text-center">
              <Users className="h-10 w-10 text-muted-foreground" />

              <p className="font-semibold text-foreground">
                {pacientes.length === 0
                  ? "Nenhum paciente vinculado"
                  : "Nenhum paciente encontrado"}
              </p>

              <p className="max-w-sm text-sm text-muted-foreground">
                {pacientes.length === 0
                  ? "Os pacientes associados ao seu cadastro pela administração aparecerão aqui."
                  : "Tente alterar os filtros ou o nome pesquisado."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pacientesFiltrados.map((paciente) => (
                <article
                  key={paciente.id}
                  className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                      <UserRound className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="break-words font-semibold text-foreground">
                        {paciente.nome}
                      </h2>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {paciente.tipoAtendimento}
                      </p>

                      <span
                        className={`mt-3 inline-flex rounded-md px-2.5 py-1 text-xs font-medium ${classeStatus(
                          paciente.status,
                        )}`}
                      >
                        {paciente.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-border pt-4">
                    <Button
                      asChild
                      variant="outline"
                      className="w-full gap-2 text-primary shadow-none"
                    >
                      <Link to="/evolucoes/nova">
                        <Plus className="h-4 w-4" />
                        Nova evolução
                      </Link>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
