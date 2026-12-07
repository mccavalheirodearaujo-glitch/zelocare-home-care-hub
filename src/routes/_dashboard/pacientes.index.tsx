import { listarVinculosFirestore, type Vinculo } from "@/lib/vinculos";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { gerarPdfTabela, gerarPdfFichaPaciente } from "@/lib/pdfEvolucoes";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  CalendarDays,
  CreditCard,
  Eye,
  FileDown,
  HeartPulse,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";

import {
  listarPacientesFirestore,
  excluirPacienteFirestore,
  consumirMensagemPacientes,
  type Paciente,
} from "@/lib/pacientes";

import { listarTecnicosFirestore, type Tecnico } from "@/lib/tecnicos";

export const Route = createFileRoute("/_dashboard/pacientes/")({
  head: () => ({
    meta: [
      { title: "Pacientes — ZeloCare" },
      {
        name: "description",
        content: "Gestão de pacientes da clínica de Home Care.",
      },
      {
        property: "og:title",
        content: "Pacientes — ZeloCare",
      },
      {
        property: "og:description",
        content: "Gestão de pacientes da clínica de Home Care.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
    ],
  }),

  component: PacientesPage,
});

function PacientesPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregandoPacientes, setCarregandoPacientes] = useState(true);
  const [erroFirestore, setErroFirestore] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [vinculos, setVinculos] = useState<Vinculo[]>([]);

  const [confirmando, setConfirmando] = useState<Paciente | null>(null);

  const [visualizando, setVisualizando] = useState<Paciente | null>(null);

  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("Todos");
  const [ordemNome, setOrdemNome] = useState("az");

  const [idsTecnicosVinculados, setIdsTecnicosVinculados] = useState<string[]>([]);

  useEffect(() => {
    let ativo = true;

    setMensagem(consumirMensagemPacientes());

    const carregar = async () => {
      setCarregandoPacientes(true);
      setErroFirestore("");

      try {
        const [daNuvem, equipe, associacoes] = await Promise.all([
          listarPacientesFirestore(), listarTecnicosFirestore(), listarVinculosFirestore(),
        ]);
        if (!ativo) return;
        setPacientes(daNuvem);
        setTecnicos(equipe);
        setVinculos(associacoes);
      } catch (erro) {
        console.error("Erro ao carregar pacientes do Firestore:", erro);
        if (ativo) {
          setErroFirestore(
            "Não foi possível carregar os pacientes. Atualize a página para tentar novamente.",
          );
        }
      } finally {
        if (ativo) setCarregandoPacientes(false);
      }
    };

    void carregar();

    const receberMensagem = (evento: Event) => {
      const mensagemEvento = (evento as CustomEvent<string>).detail;
      setMensagem(mensagemEvento);
    };

    window.addEventListener("zelocare:pacientes-mensagem", receberMensagem);

    return () => {
      ativo = false;
      window.removeEventListener("zelocare:pacientes-mensagem", receberMensagem);
    };
  }, []);

  /* =========================
     BUSCA
  ========================= */

  const pacientesFiltrados = useMemo(() => {
    const normalizar = (valor: string) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const termo = normalizar(busca);
    const cpfBusca = busca.replace(/\D/g, "");
    const buscaCpf = /^[\d.\-\s]+$/.test(busca) && cpfBusca.length > 0;
    const comparador = new Intl.Collator("pt-BR", { sensitivity: "base" });

    return pacientes.filter((paciente) => {
      const correspondeBusca = !termo || normalizar(paciente.nome || "").includes(termo) ||
        (buscaCpf && (paciente.cpf || "").replace(/\D/g, "").includes(cpfBusca));
      const correspondeStatus = filtroStatus === "Todos" || normalizar(paciente.status || "") === normalizar(filtroStatus);
      return correspondeBusca && correspondeStatus;
    }).sort((a, b) => (ordemNome === "az" ? 1 : -1) * comparador.compare(a.nome, b.nome));
  }, [pacientes, busca, filtroStatus, ordemNome]);

  /* =========================
     ABRIR DETALHES
  ========================= */

  const abrirDetalhes = (paciente: Paciente) => {
    setVisualizando(paciente);

    setIdsTecnicosVinculados(vinculos.filter((v) => v.pacienteId === paciente.id).map((v) => v.tecnicoId));
  };

  /* =========================
     TÉCNICOS VINCULADOS
  ========================= */

  const tecnicosVinculados = useMemo(() => {
    return tecnicos.filter((tecnico) => idsTecnicosVinculados.includes(tecnico.id));
  }, [tecnicos, idsTecnicosVinculados]);

  /* =========================
     EXCLUSÃO
  ========================= */

  const confirmarExclusao = async () => {
    if (!confirmando || excluindo) return;

    const id = confirmando.id;
    setExcluindo(true);
    setErroFirestore("");

    try {
      await excluirPacienteFirestore(id);
      setVinculos((atuais) => atuais.filter((v) => v.pacienteId !== id));
      setPacientes((atuais) => atuais.filter((paciente) => paciente.id !== id));
      setConfirmando(null);
      setMensagem("Paciente excluído com sucesso.");
    } catch (erro) {
      console.error("Erro ao excluir paciente:", erro);
      setErroFirestore("Não foi possível excluir o paciente. Nenhum dado foi removido da lista.");
    } finally {
      setExcluindo(false);
    }
  };

  /* =========================
     ENDEREÇO
  ========================= */

  const enderecoCompleto = (paciente: Paciente) => {
    const ruaNumero = [paciente.endereco, paciente.numero].filter(Boolean).join(", ");

    const cidadeEstado =
      paciente.cidade && paciente.uf ? `${paciente.cidade}/${paciente.uf}` : paciente.cidade || paciente.uf;

    const partes = [ruaNumero, paciente.bairro, cidadeEstado, paciente.cep ? `CEP ${paciente.cep}` : ""].filter(
      Boolean,
    );

    return partes.length ? partes.join(" - ") : "Não informado";
  };

  /* =========================
     PDF GERAL
  ========================= */

  const exportarPDF = () => {
    if (pacientes.length === 0) {
      window.alert("Não há pacientes cadastrados para exportar.");
      return;
    }
    void gerarPdfTabela(
      "Relatório de Pacientes",
      [
        { titulo: "Nome", largura: 26 }, { titulo: "CPF", largura: 13 }, { titulo: "Nascimento", largura: 10 },
        { titulo: "Cidade", largura: 14 }, { titulo: "Atendimento", largura: 14 }, { titulo: "Status", largura: 9 },
      ],
      pacientes.map((p) => [p.nome, p.cpf, p.nascimento, p.cidade, p.tipoAtendimento, p.status]),
      "pacientes",
    ).catch(() => window.alert("Não foi possível gerar o PDF. Tente novamente."));
  };

  /* =========================
     FICHA INDIVIDUAL
  ========================= */

  const exportarFicha = (paciente: Paciente) => {
    const ids = vinculos.filter((v) => v.pacienteId === paciente.id).map((v) => v.tecnicoId);
    const equipe = tecnicos.filter((tecnico) => ids.includes(tecnico.id));
    void gerarPdfFichaPaciente(paciente, equipe, enderecoCompleto(paciente)).catch((erro) => {
      console.error("Erro ao gerar ficha:", erro);
      window.alert("Não foi possível gerar o PDF. Tente novamente.");
    });
  };

  return (
    <div className="space-y-5">
      {/* CABEÇALHO */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Pacientes</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {`${pacientesFiltrados.length} de ${pacientes.length} pacientes cadastrados`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="ghost"
            type="button"
            onClick={exportarPDF}
            className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            <FileDown className="h-4 w-4" />
            Exportar PDF
          </Button>

          <Link
            to="/pacientes/novo"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo Paciente
          </Link>
        </div>
      </div>

      {/* MENSAGEM */}

      {mensagem && (
        <div role="status" className="rounded-lg border border-primary/30 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
          {mensagem}
        </div>
      )}

      {carregandoPacientes && (
        <p className="text-sm text-muted-foreground">Carregando pacientes...</p>
      )}

      {erroFirestore && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive"
        >
          {erroFirestore}
        </div>
      )}

      {/* BUSCA */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_190px_190px]">
      <div className="relative sm:col-span-2 lg:col-span-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <input
          type="search"
          aria-label="Buscar por nome ou CPF"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          placeholder="Buscar por nome ou CPF"
          className="w-full rounded-lg border border-input bg-card py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

        <select aria-label="Filtrar por status" value={filtroStatus} onChange={(evento) => setFiltroStatus(evento.target.value)} className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
          <option value="Todos">Todos os status</option>
          <option value="Ativo">Ativos</option>
          <option value="Internado">Internados</option>
          <option value="Suspenso">Suspensos</option>
          <option value="Óbito">Óbitos</option>
        </select>
        <select aria-label="Ordenar por nome" value={ordemNome} onChange={(evento) => setOrdemNome(evento.target.value)} className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
          <option value="az">Nome: A–Z</option>
          <option value="za">Nome: Z–A</option>
        </select>
      </div>

      {/* TABELA */}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="min-w-0">
          <table className="responsive-table patient-table w-full table-fixed text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-left">
                <th className="px-2 py-3.5 font-semibold text-foreground">Paciente</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">CPF</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">Nascimento</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">Atendimento</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">Status</th>

                <th className="w-[112px] px-2 py-3.5 text-center font-semibold text-foreground">Ações</th>
              </tr>
            </thead>

            <tbody>
              {pacientesFiltrados.map((paciente) => (
                <tr key={paciente.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td data-label="Paciente" className="px-2 py-4">
                    <Button variant="ghost"
                      type="button"
                      onClick={() => abrirDetalhes(paciente)}
                      className="h-auto w-full justify-start whitespace-normal p-0 text-left font-semibold text-foreground hover:text-primary"
                    >
                      {paciente.nome}
                    </Button>
                  </td>

                  <td data-label="CPF" className="whitespace-nowrap px-2 py-4 text-muted-foreground">{paciente.cpf || "—"}</td>

                  <td data-label="Nascimento" className="whitespace-nowrap px-2 py-4 text-muted-foreground">{paciente.nascimento || "—"}</td>

                  <td data-label="Atendimento" className="px-2 py-4 text-muted-foreground">{paciente.tipoAtendimento || "—"}</td>

                  <td data-label="Status" className="px-2 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                        paciente.status === "Ativo"
                          ? "bg-accent text-accent-foreground"
                          : paciente.status === "Internado"
                            ? "bg-muted text-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {paciente.status}
                    </span>
                  </td>

                  <td data-label="Ações" className="px-2 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost"
                        type="button"
                        onClick={() => abrirDetalhes(paciente)}
                        title="Visualizar"
                        aria-label={`Visualizar ${paciente.nome}`}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-primary"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>

                      <Link
                        to="/pacientes/$pacienteId/editar"
                        params={{
                          pacienteId: paciente.id,
                        }}
                        title="Editar"
                        aria-label={`Editar ${paciente.nome}`}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>

                      <Button variant="ghost"
                        type="button"
                        onClick={() => setConfirmando(paciente)}
                        title="Excluir"
                        aria-label={`Excluir ${paciente.nome}`}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!carregandoPacientes && pacientesFiltrados.length === 0 && (
          <div className="px-6 py-12 text-center">
            <UserRound className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />

            <p className="font-medium text-foreground">Nenhum paciente encontrado</p>

            <p className="mt-1 text-sm text-muted-foreground">{busca || filtroStatus !== "Todos" ? "Nenhum paciente corresponde aos filtros selecionados." : "Nenhum paciente cadastrado."}</p>
          </div>
        )}
      </div>

      {/* VISUALIZAR PACIENTE */}

      {visualizando && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget) {
              setVisualizando(null);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-card shadow-xl">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-border px-6 py-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Paciente</p>

                <h3 className="mt-1 text-lg font-bold text-foreground">{visualizando.nome}</h3>
              </div>

              <Button variant="ghost"
                type="button"
                onClick={() => {
                  setVisualizando(null);
                }}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-6 p-6">
              {/* DADOS */}

              <section>
                <h4 className="mb-4 text-sm font-semibold text-foreground">Dados do paciente</h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Detalhe icone={<CreditCard className="h-4 w-4" />} titulo="CPF" valor={visualizando.cpf} />

                  <Detalhe
                    icone={<CalendarDays className="h-4 w-4" />}
                    titulo="Data de nascimento"
                    valor={visualizando.nascimento}
                  />
                </div>
              </section>

              {/* ENDEREÇO */}

              <section className="border-t border-border pt-5">
                <h4 className="mb-4 text-sm font-semibold text-foreground">Endereço</h4>

                <Detalhe
                  icone={<MapPin className="h-4 w-4" />}
                  titulo="Endereço completo"
                  valor={enderecoCompleto(visualizando)}
                />
              </section>

              {/* RESPONSÁVEL */}

              <section className="border-t border-border pt-5">
                <h4 className="mb-4 text-sm font-semibold text-foreground">Responsável</h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Detalhe
                    icone={<UserRound className="h-4 w-4" />}
                    titulo="Nome do responsável"
                    valor={visualizando.responsavel}
                  />

                  <Detalhe
                    icone={<Phone className="h-4 w-4" />}
                    titulo="Telefone"
                    valor={visualizando.telefoneResponsavel}
                  />
                </div>
              </section>

              {/* ATENDIMENTO */}

              <section className="border-t border-border pt-5">
                <h4 className="mb-4 text-sm font-semibold text-foreground">Atendimento</h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Detalhe
                    icone={<HeartPulse className="h-4 w-4" />}
                    titulo="Tipo de atendimento"
                    valor={visualizando.tipoAtendimento}
                  />

                  <Detalhe icone={<BadgeCheck className="h-4 w-4" />} titulo="Status" valor={visualizando.status} />
                </div>
              </section>

              {/* TÉCNICOS VINCULADOS */}

              <section className="border-t border-border pt-5">
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-foreground">Técnicos vinculados</h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {tecnicosVinculados.length === 0
                      ? "Nenhum técnico vinculado"
                      : tecnicosVinculados.length === 1
                        ? "1 técnico vinculado"
                        : `${tecnicosVinculados.length} técnicos vinculados`}
                  </p>
                </div>

                {tecnicosVinculados.length > 0 ? (
                  <div className="overflow-hidden rounded-lg border border-border">
                    {tecnicosVinculados.map((tecnico) => (
                      <div
                        key={tecnico.id}
                        className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                          <Users className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            Téc. Enfermagem {tecnico.nome}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {tecnico.coren || "COREN não informado"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border px-4 py-5 text-center">
                    <Users className="mx-auto mb-2 h-5 w-5 text-muted-foreground/60" />
                    <p className="text-sm text-muted-foreground">Nenhum técnico vinculado a este paciente.</p>
                  </div>
                )}
              </section>
            </div>

            {/* RODAPÉ DO MODAL */}

            <div className="flex flex-wrap justify-between gap-3 border-t border-border px-6 py-4">
              <Button variant="ghost"
                type="button"
                onClick={() => exportarFicha(visualizando)}
                className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
              >
                <FileDown className="h-4 w-4" />
                Exportar ficha
              </Button>

              <div className="flex flex-wrap gap-3">
                <Button variant="ghost"
                  type="button"
                  onClick={() => {
                    setVisualizando(null);
                  }}
                  className="rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Fechar
                </Button>

                <Link
                  to="/pacientes/$pacienteId/editar"
                  params={{
                    pacienteId: visualizando.id,
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Pencil className="h-4 w-4" />
                  Editar paciente
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EXCLUSÃO */}

      {confirmando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-foreground">Excluir paciente</h3>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Tem certeza de que deseja excluir{" "}
              <strong className="font-semibold text-foreground">{confirmando.nome}</strong>?
            </p>

            <p className="mt-1 text-sm text-muted-foreground">Esta ação removerá o cadastro do paciente.</p>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost"
                type="button"
                onClick={() => setConfirmando(null)}
                disabled={excluindo}
                className="rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
              >
                Cancelar
              </Button>

              <Button variant="ghost"
                type="button"
                onClick={() => void confirmarExclusao()}
                disabled={excluindo}
                className="rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground hover:opacity-90 disabled:opacity-50"
              >
                {excluindo ? "Excluindo..." : "Excluir"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Detalhe({ icone, titulo, valor }: { icone: ReactNode; titulo: string; valor?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <div className="mt-0.5 text-primary">{icone}</div>

      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{titulo}</p>

        <p className="mt-0.5 break-words text-sm font-medium text-foreground">{valor || "Não informado"}</p>
      </div>
    </div>
  );
}