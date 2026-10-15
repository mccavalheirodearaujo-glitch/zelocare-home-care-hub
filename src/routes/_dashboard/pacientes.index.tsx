import { combinarPorNome } from "@/lib/ordenacao";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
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
  listarPacientes,
  listarPacientesFirestore,
  excluirPaciente,
  excluirPacienteFirestore,
  consumirMensagemPacientes,
  type Paciente,
} from "@/lib/pacientes";

import { listarTecnicos, listarTecnicosDoPaciente, type Tecnico } from "@/lib/tecnicos";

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

  const [confirmando, setConfirmando] = useState<Paciente | null>(null);

  const [visualizando, setVisualizando] = useState<Paciente | null>(null);

  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");

  const [idsTecnicosVinculados, setIdsTecnicosVinculados] = useState<string[]>([]);

  useEffect(() => {
    let ativo = true;

    // Preserva os cadastros legados enquanto carrega a nuvem.
    setPacientes(listarPacientes());
    setTecnicos(listarTecnicos());
    setMensagem(consumirMensagemPacientes());

    const carregar = async () => {
      setCarregandoPacientes(true);
      setErroFirestore("");

      try {
        const daNuvem = await listarPacientesFirestore();
        if (!ativo) return;

        // O Firestore é a fonte principal quando há IDs repetidos.
        // Cadastros legados permanecem disponíveis sem reposição de exemplos.
        const idsDaNuvem = new Set(daNuvem.map((paciente) => paciente.id));
        const somenteLocais = listarPacientes().filter((paciente) => !idsDaNuvem.has(paciente.id));

        setPacientes(combinarPorNome(somenteLocais, daNuvem));
      } catch (erro) {
        console.error("Erro ao carregar pacientes do Firestore:", erro);
        if (ativo) {
          setErroFirestore(
            "Não foi possível carregar os pacientes do Firebase. A lista está mostrando apenas os dados deste navegador.",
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
    const termo = busca.toLowerCase().trim();

    if (!termo) {
      return pacientes;
    }

    return pacientes.filter(
      (paciente) => paciente.nome.toLowerCase().includes(termo) || paciente.cpf.toLowerCase().includes(termo),
    );
  }, [pacientes, busca]);

  /* =========================
     ABRIR DETALHES
  ========================= */

  const abrirDetalhes = (paciente: Paciente) => {
    setVisualizando(paciente);

    setIdsTecnicosVinculados(listarTecnicosDoPaciente(paciente.id));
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
      // Pacientes fictícios (f1...) e cadastros locais antigos (p-...)
      // não devem ser enviados para exclusão no Firestore.
      if (!id.startsWith("f") && !id.startsWith("p-")) {
        await excluirPacienteFirestore(id);
      }

      // Remove também a cópia local, quando existir.
      excluirPaciente(id);
      setPacientes((atuais) => atuais.filter((paciente) => paciente.id !== id));
      setConfirmando(null);
      setMensagem("Paciente excluído com sucesso.");
    } catch (erro) {
      console.error("Erro ao excluir paciente:", erro);
      setErroFirestore("Não foi possível excluir o paciente no Firebase. Nenhum dado foi removido da lista.");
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
     SEGURANÇA HTML
  ========================= */

  const escaparHTML = (valor: string | undefined) => {
    return (valor || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  /* =========================
     ABRIR JANELA DE RELATÓRIO
  ========================= */

  const abrirRelatorio = (titulo: string, conteudo: string) => {
    const janela = window.open("", "_blank", "width=1200,height=800");

    if (!janela) {
      window.alert("Não foi possível abrir o relatório. Verifique se o navegador está bloqueando pop-ups.");

      return;
    }

    const agora = new Date();

    const data = agora.toLocaleDateString("pt-BR");

    const hora = agora.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    janela.document.write(`
      <!DOCTYPE html>

      <html lang="pt-BR">

        <head>

          <meta charset="UTF-8" />

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />

          <title>${escaparHTML(titulo)} - ZeloCare</title>

          <style>

            @page {
              size: A4 landscape;
              margin: 14mm;
            }

            * {
              box-sizing: border-box;
            }

            body {
              margin: 0;
              background: #ffffff;
              color: #17211b;
              font-family: Arial, Helvetica, sans-serif;
              font-size: 10px;
            }

            .documento {
              width: 100%;
            }

            .cabecalho {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 20px;
              padding-bottom: 14px;
              border-bottom: 2px solid #178b50;
            }

            .marca {
              display: flex;
              align-items: center;
              gap: 10px;
            }

            .simbolo {
              display: flex;
              width: 38px;
              height: 38px;
              align-items: center;
              justify-content: center;
              border-radius: 9px;
              background: #178b50;
              color: #ffffff;
              font-size: 20px;
              font-weight: bold;
            }

            .marca-nome {
              margin: 0;
              color: #178b50;
              font-size: 22px;
              font-weight: 700;
            }

            .marca-descricao {
              margin: 3px 0 0;
              color: #66736b;
              font-size: 9px;
            }

            .emissao {
              text-align: right;
              color: #66736b;
              font-size: 9px;
              line-height: 1.5;
            }

            .titulo {
              margin: 20px 0 16px;
            }

            .titulo h1 {
              margin: 0;
              font-size: 17px;
            }

            .titulo p {
              margin: 5px 0 0;
              color: #66736b;
              font-size: 9px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              table-layout: fixed;
            }

            thead {
              display: table-header-group;
            }

            tr {
              page-break-inside: avoid;
            }

            th {
              padding: 8px 6px;
              border: 1px solid #d9e2dc;
              background: #f0f6f2;
              color: #25362c;
              font-size: 8px;
              text-align: left;
            }

            td {
              padding: 8px 6px;
              border: 1px solid #d9e2dc;
              color: #34463b;
              font-size: 8px;
              line-height: 1.4;
              vertical-align: top;
              overflow-wrap: anywhere;
            }

            tbody tr:nth-child(even) {
              background: #fafcfb;
            }

            .ficha-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 12px;
            }

            .bloco {
              border: 1px solid #d9e2dc;
              border-radius: 8px;
              padding: 14px;
              page-break-inside: avoid;
            }

            .bloco-largo {
              grid-column: 1 / -1;
            }

            .bloco h2 {
              margin: 0 0 12px;
              color: #178b50;
              font-size: 12px;
            }

            .campo {
              margin-bottom: 9px;
            }

            .campo:last-child {
              margin-bottom: 0;
            }

            .rotulo {
              display: block;
              margin-bottom: 2px;
              color: #66736b;
              font-size: 8px;
              font-weight: 700;
            }

            .valor {
              color: #17211b;
              font-size: 10px;
            }

            .rodape {
              display: flex;
              justify-content: space-between;
              gap: 20px;
              margin-top: 14px;
              padding-top: 9px;
              border-top: 1px solid #d9e2dc;
              color: #7a857e;
              font-size: 8px;
            }

            .acoes {
              margin-top: 20px;
              text-align: right;
            }

            .botao {
              border: 0;
              border-radius: 7px;
              background: #178b50;
              color: #ffffff;
              cursor: pointer;
              padding: 10px 16px;
              font-size: 12px;
              font-weight: 700;
            }

            @media print {

              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              .acoes {
                display: none;
              }

            }

          </style>

        </head>

        <body>

          <main class="documento">

            <header class="cabecalho">

              <div class="marca">

                <div class="simbolo">
                  +
                </div>

                <div>

                  <p class="marca-nome">
                    ZeloCare
                  </p>

                  <p class="marca-descricao">
                    Sistema de Gestão de Home Care
                  </p>

                </div>

              </div>

              <div class="emissao">

                <strong>Data de emissão</strong><br />

                ${data} às ${hora}

              </div>

            </header>

            ${conteudo}

            <footer class="rodape">

              <span>ZeloCare</span>

              <span>
                Documento emitido em ${data}
              </span>

            </footer>

            <div class="acoes">

              <Button variant="ghost"
                class="botao"
                onclick="window.print()"
              >
                Imprimir / Salvar como PDF
              </Button>

            </div>

          </main>

        </body>

      </html>
    `);

    janela.document.close();
  };

  /* =========================
     PDF GERAL
  ========================= */

  const exportarPDF = () => {
    if (pacientes.length === 0) {
      window.alert("Não há pacientes cadastrados para exportar.");

      return;
    }

    const linhas = pacientes
      .map(
        (paciente) => `
            <tr>

              <td>
                <strong>
                  ${escaparHTML(paciente.nome)}
                </strong>
              </td>

              <td>
                ${escaparHTML(paciente.cpf) || "—"}
              </td>

              <td>
                ${escaparHTML(paciente.nascimento) || "—"}
              </td>

              <td>
                ${escaparHTML(paciente.tipoAtendimento) || "—"}
              </td>

              <td>
                ${escaparHTML(paciente.status) || "—"}
              </td>

              <td>
                ${escaparHTML(paciente.responsavel) || "—"}
              </td>

              <td>
                ${escaparHTML(paciente.telefoneResponsavel) || "—"}
              </td>

              <td>
                ${escaparHTML(enderecoCompleto(paciente))}
              </td>

            </tr>
          `,
      )
      .join("");

    const conteudo = `
      <section class="titulo">

        <h1>
          Relação de Pacientes
        </h1>

        <p>
          ${pacientes.length === 1 ? "1 paciente cadastrado" : `${pacientes.length} pacientes cadastrados`}
        </p>

      </section>

      <table>

        <thead>

          <tr>

            <th style="width: 13%;">
              Paciente
            </th>

            <th style="width: 10%;">
              CPF
            </th>

            <th style="width: 9%;">
              Nascimento
            </th>

            <th style="width: 11%;">
              Atendimento
            </th>

            <th style="width: 8%;">
              Status
            </th>

            <th style="width: 11%;">
              Responsável
            </th>

            <th style="width: 11%;">
              Telefone
            </th>

            <th style="width: 27%;">
              Endereço
            </th>

          </tr>

        </thead>

        <tbody>
          ${linhas}
        </tbody>

      </table>
    `;

    abrirRelatorio("Relação de Pacientes", conteudo);
  };

  /* =========================
     FICHA INDIVIDUAL
  ========================= */

  const exportarFicha = (paciente: Paciente) => {
    const ids = listarTecnicosDoPaciente(paciente.id);

    const nomesTecnicos = listarTecnicos()
      .filter((tecnico) => ids.includes(tecnico.id))
      .map((tecnico) => `Téc. Enfermagem ${tecnico.nome} — ${tecnico.coren || "COREN não informado"}`);

    const tecnicosTexto = nomesTecnicos.length
      ? nomesTecnicos.map((nome) => `<div class="campo"><span class="valor">${escaparHTML(nome)}</span></div>`).join("")
      : `<div class="campo"><span class="valor">Nenhum técnico vinculado.</span></div>`;

    const conteudo = `
      <section class="titulo">

        <h1>
          Ficha do Paciente
        </h1>

        <p>
          ${escaparHTML(paciente.nome)}
        </p>

      </section>

      <div class="ficha-grid">

        <section class="bloco">

          <h2>
            Dados do paciente
          </h2>

          <div class="campo">
            <span class="rotulo">
              Nome completo
            </span>

            <span class="valor">
              ${escaparHTML(paciente.nome) || "Não informado"}
            </span>
          </div>

          <div class="campo">
            <span class="rotulo">
              CPF
            </span>

            <span class="valor">
              ${escaparHTML(paciente.cpf) || "Não informado"}
            </span>
          </div>

          <div class="campo">
            <span class="rotulo">
              Data de nascimento
            </span>

            <span class="valor">
              ${escaparHTML(paciente.nascimento) || "Não informado"}
            </span>
          </div>

        </section>

        <section class="bloco">

          <h2>
            Atendimento
          </h2>

          <div class="campo">
            <span class="rotulo">
              Tipo de atendimento
            </span>

            <span class="valor">
              ${escaparHTML(paciente.tipoAtendimento) || "Não informado"}
            </span>
          </div>

          <div class="campo">
            <span class="rotulo">
              Status
            </span>

            <span class="valor">
              ${escaparHTML(paciente.status) || "Não informado"}
            </span>
          </div>

        </section>

        <section class="bloco">

          <h2>
            Responsável
          </h2>

          <div class="campo">
            <span class="rotulo">
              Nome do responsável
            </span>

            <span class="valor">
              ${escaparHTML(paciente.responsavel) || "Não informado"}
            </span>
          </div>

          <div class="campo">
            <span class="rotulo">
              Telefone
            </span>

            <span class="valor">
              ${escaparHTML(paciente.telefoneResponsavel) || "Não informado"}
            </span>
          </div>

        </section>

        <section class="bloco">

          <h2>
            Endereço
          </h2>

          <div class="campo">

            <span class="rotulo">
              Endereço completo
            </span>

            <span class="valor">
              ${escaparHTML(enderecoCompleto(paciente))}
            </span>

          </div>

        </section>

        <section class="bloco bloco-largo">

          <h2>
            Técnicos vinculados
          </h2>

          ${tecnicosTexto}

        </section>

      </div>
    `;

    abrirRelatorio(`Ficha - ${paciente.nome}`, conteudo);
  };

  return (
    <div className="space-y-5">
      {/* CABEÇALHO */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Pacientes</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {pacientes.length === 1 ? "1 paciente cadastrado" : `${pacientes.length} pacientes cadastrados`}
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
        <p className="text-sm text-muted-foreground">Sincronizando pacientes com o Firebase...</p>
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

      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <input
          type="search"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          placeholder="Buscar por nome ou CPF"
          className="w-full rounded-lg border border-input bg-card py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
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

            <p className="mt-1 text-sm text-muted-foreground">{busca ? "Verifique o nome ou CPF informado." : "Nenhum paciente cadastrado."}</p>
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
