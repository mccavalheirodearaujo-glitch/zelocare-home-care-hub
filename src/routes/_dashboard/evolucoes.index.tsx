import { combinarPorNome, compararEvolucoes } from "@/lib/ordenacao";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Plus, Search, UserRound, X } from "lucide-react";
import {
  consumirMensagemEvolucoes,
  dataParaNumero,
  listarEvolucoesDoPaciente,
  listarEvolucoesDoPacienteFirestore,
  type Evolucao,
} from "@/lib/evolucoes";
import {
  listarPacientes,
  listarPacientesFirestore,
  mascaraData,
  dataNascimentoValida,
  type Paciente,
} from "@/lib/pacientes";

export const Route = createFileRoute("/_dashboard/evolucoes/")({
  head: () => ({
    meta: [
      { title: "Evoluções — ZeloCare" },
      { name: "description", content: "Histórico de evoluções clínicas da ZeloCare." },
      { property: "og:title", content: "Evoluções — ZeloCare" },
      { property: "og:description", content: "Histórico de evoluções clínicas da ZeloCare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EvolucoesPage,
});

function EvolucoesPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [pesquisa, setPesquisa] = useState("");
  const [pacienteId, setPacienteId] = useState("");
  const [evolucoes, setEvolucoes] = useState<Evolucao[]>([]);
  const [mensagem, setMensagem] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [periodo, setPeriodo] = useState({ inicio: "", fim: "" });
  const [erro, setErro] = useState("");
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [carregandoPacientes, setCarregandoPacientes] = useState(true);
  const [carregandoEvolucoes, setCarregandoEvolucoes] = useState(false);

  useEffect(() => {
    let ativo = true;
    setMensagem(consumirMensagemEvolucoes());

    async function carregarPacientes() {
      setCarregandoPacientes(true);
      try {
        const remotos = await listarPacientesFirestore();
        if (!ativo) return;
        // Preserva cadastros legados sem inserir exemplos.
        const mapa = new Map<string, Paciente>();
        listarPacientes().forEach((paciente) => mapa.set(paciente.id, paciente));
        remotos.forEach((paciente) => mapa.set(paciente.id, paciente));
        setPacientes(combinarPorNome([], [...mapa.values()]));
      } catch (error) {
        console.error("Erro ao carregar pacientes:", error);
        if (ativo) {
          setPacientes(listarPacientes());
          setErroCarregamento("Não foi possível carregar os pacientes do Firebase. Tente atualizar a página.");
        }
      } finally {
        if (ativo) setCarregandoPacientes(false);
      }
    }

    void carregarPacientes();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!pacienteId) {
      setEvolucoes([]);
      setCarregandoEvolucoes(false);
      return;
    }

    let ativo = true;
    setCarregandoEvolucoes(true);
    setErroCarregamento("");
    setEvolucoes([]);

    async function carregarEvolucoes() {
      try {
        const remotas = await listarEvolucoesDoPacienteFirestore(pacienteId);
        if (!ativo) return;
        // Preserva evoluções legadas sem duplicar IDs remotos.
        const mapa = new Map<string, Evolucao>();
        listarEvolucoesDoPaciente(pacienteId).forEach((evolucao) => mapa.set(evolucao.id, evolucao));
        remotas.forEach((evolucao) => mapa.set(evolucao.id, evolucao));
        setEvolucoes(
          [...mapa.values()].sort(compararEvolucoes),
        );
      } catch (error) {
        console.error("Erro ao carregar evoluções:", error);
        if (ativo) {
          setErroCarregamento(
            "Não foi possível carregar as evoluções do Firebase. Atualize a página e tente novamente.",
          );
          setEvolucoes(listarEvolucoesDoPaciente(pacienteId));
        }
      } finally {
        if (ativo) setCarregandoEvolucoes(false);
      }
    }

    void carregarEvolucoes();
    return () => {
      ativo = false;
    };
  }, [pacienteId]);

  const pacientesFiltrados = useMemo(() => {
    const termo = pesquisa.trim().toLocaleLowerCase("pt-BR");
    return pacientes.filter((paciente) => !termo || paciente.nome.toLocaleLowerCase("pt-BR").includes(termo));
  }, [pacientes, pesquisa]);

  const selecionarPaciente = (id: string) => {
    setPacienteId(id);
    setInicio("");
    setFim("");
    setPeriodo({ inicio: "", fim: "" });
    setErro("");
  };

  const filtrar = () => {
    if ((inicio && !dataNascimentoValida(inicio)) || (fim && !dataNascimentoValida(fim))) {
      setErro("Informe datas válidas no formato DD/MM/AAAA.");
      return;
    }
    const inicioNumero = inicio ? dataParaNumero(inicio) : null;
    const fimNumero = fim ? dataParaNumero(fim) : null;
    if (inicioNumero && fimNumero && inicioNumero > fimNumero) {
      setErro("A data inicial não pode ser posterior à data final.");
      return;
    }
    setErro("");
    setPeriodo({ inicio, fim });
  };

  const limpar = () => {
    setInicio("");
    setFim("");
    setPeriodo({ inicio: "", fim: "" });
    setErro("");
  };

  const inicioNumero = periodo.inicio ? dataParaNumero(periodo.inicio) : null;
  const fimNumero = periodo.fim ? dataParaNumero(periodo.fim) : null;
  const historico = evolucoes.filter((evolucao) => {
    const data = dataParaNumero(evolucao.data);
    if (!data) return false;
    return (!inicioNumero || data >= inicioNumero) && (!fimNumero || data <= fimNumero);
  });
  const pacienteSelecionado = pacientes.find((paciente) => paciente.id === pacienteId);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="truncate text-xl font-bold">Evoluções</h2>
        <Link
          to="/evolucoes/nova"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground sm:px-4"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Nova Evolução</span>
          <span className="sm:hidden">Nova</span>
        </Link>
      </div>

      {mensagem && (
        <div role="status" className="rounded-lg border border-primary/30 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
          {mensagem}
        </div>
      )}
      {erroCarregamento && (
        <p role="alert" className="rounded-lg border border-destructive/30 px-4 py-3 text-sm text-destructive">
          {erroCarregamento}
        </p>
      )}

      {!pacienteSelecionado ? (
        <section className="space-y-4">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <span className="sr-only">Pesquisar paciente</span>
            <input
              value={pesquisa}
              onChange={(e) => setPesquisa(e.target.value)}
              placeholder="Pesquisar paciente"
              className="w-full rounded-lg border border-input bg-card py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
          {carregandoPacientes && <p className="text-sm text-muted-foreground">Carregando pacientes...</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pacientesFiltrados.map((paciente) => (
              <Button variant="ghost"
                key={paciente.id}
                type="button"
                onClick={() => selecionarPaciente(paciente.id)}
                className="h-auto w-full whitespace-normal grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border pb-4 text-left shadow-sm transition hover:border-primary/40 hover:bg-accent/50"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-primary">
                  <UserRound className="h-4 w-4" />
                </span>
                <span className="truncate text-sm font-semibold">{paciente.nome}</span>
                <span className="text-xs text-muted-foreground">Ver histórico</span>
              </Button>
            ))}
          </div>
          {!carregandoPacientes && !pacientesFiltrados.length && (
            <p className="rounded-lg border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              {pesquisa ? "Nenhum paciente encontrado." : "Nenhum paciente cadastrado."}
            </p>
          )}
        </section>
      ) : (
        <section className="space-y-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border pb-4">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Histórico de</p>
              <h3 className="truncate font-semibold">{pacienteSelecionado.nome}</h3>
            </div>
            <Button variant="ghost"
              type="button"
              onClick={() => {
                setPacienteId("");
                setPesquisa("");
                setErroCarregamento("");
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <X className="h-4 w-4" />
              Trocar paciente
            </Button>
          </div>
          <div className="grid gap-3 p-0 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] lg:items-end">
            <label className="space-y-1.5 text-sm font-medium">
              Data inicial
              <input
                inputMode="numeric"
                placeholder="DD/MM/AAAA"
                value={inicio}
                onChange={(e) => setInicio(mascaraData(e.target.value))}
                className="block w-full rounded-lg border border-input bg-background px-3 py-2.5 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Data final
              <input
                inputMode="numeric"
                placeholder="DD/MM/AAAA"
                value={fim}
                onChange={(e) => setFim(mascaraData(e.target.value))}
                className="block w-full rounded-lg border border-input bg-background px-3 py-2.5 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <Button variant="ghost"
              type="button"
              onClick={filtrar}
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Filtrar
            </Button>
            <Button variant="ghost"
              type="button"
              onClick={limpar}
              className="rounded-lg border border-input px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              Limpar
            </Button>
            {erro && <p className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{erro}</p>}
          </div>

          {carregandoEvolucoes && <p className="text-sm text-muted-foreground">Carregando evoluções do Firebase...</p>}
          {!carregandoEvolucoes && (
            <>
              <div className="space-y-3">
                {historico.map((evolucao) => (
                  <article
                    key={evolucao.id}
                    className="grid gap-4 rounded-lg border border-border bg-card p-4 shadow-sm xl:grid-cols-[minmax(0,1fr)_12rem_auto] xl:items-start"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h4 className="font-semibold">{evolucao.data}</h4>
                        <span className="text-xs text-muted-foreground">{evolucao.turno}</span>
                        <span
                          className={
                            evolucao.status === "Concluída"
                              ? "rounded-full bg-accent px-2 py-1 text-xs text-accent-foreground"
                              : "rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground"
                          }
                        >
                          {evolucao.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{evolucao.tecnico}</p>
                      <p className="mt-3 line-clamp-3 break-words whitespace-pre-wrap text-sm leading-relaxed">
                        {evolucao.descricao}
                      </p>
                    </div>
                    {evolucao.foto ? (
                      <img
                        src={evolucao.foto}
                        alt={`Foto da evolução de ${evolucao.paciente}`}
                        className="h-28 w-full rounded-md border border-border object-cover"
                      />
                    ) : (
                      <div className="hidden md:block" />
                    )}
                    <div className="flex gap-1 md:justify-end">
                      <Link
                        to="/evolucoes/$evolucaoId"
                        params={{ evolucaoId: evolucao.id }}
                        aria-label={`Visualizar evolução de ${evolucao.paciente}`}
                        title="Visualizar"
                        className="rounded p-2 text-muted-foreground hover:bg-accent hover:text-primary"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        to="/evolucoes/$evolucaoId/editar"
                        params={{ evolucaoId: evolucao.id }}
                        aria-label={`Editar evolução de ${evolucao.paciente}`}
                        title="Editar"
                        className="rounded p-2 text-muted-foreground hover:bg-accent hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              {!historico.length && (
                <p className="rounded-lg border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                  {periodo.inicio || periodo.fim
                    ? "Nenhuma evolução encontrada neste período."
                    : "Nenhuma evolução registrada para este paciente."}
                </p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
