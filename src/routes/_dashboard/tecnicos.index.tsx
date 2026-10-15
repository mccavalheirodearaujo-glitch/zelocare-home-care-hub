import { combinarPorNome } from "@/lib/ordenacao";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Eye,
  FileDown,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  UserRound,
  MapPin,
  Phone,
  KeyRound,
  CalendarDays,
  CreditCard,
  BadgeCheck,
  Users,
} from "lucide-react";

import {
  consumirMensagemTecnicos,
  excluirTecnico,
  excluirTecnicoFirestore,
  listarTecnicos,
  listarTecnicosFirestore,
  listarPacientesDoTecnico,
  type Tecnico,
} from "@/lib/tecnicos";

import { listarPacientes, listarPacientesFirestore, type Paciente } from "@/lib/pacientes";

export const Route = createFileRoute("/_dashboard/tecnicos/")({
  head: () => ({
    meta: [
      { title: "Técnicos — ZeloCare" },
      {
        name: "description",
        content: "Cadastro e gestão da equipe técnica da ZeloCare.",
      },
      { property: "og:title", content: "Técnicos — ZeloCare" },
      {
        property: "og:description",
        content: "Cadastro e gestão da equipe técnica da ZeloCare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),

  component: TecnicosPage,
});

function TecnicosPage() {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);

  const [confirmando, setConfirmando] = useState<Tecnico | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erroDados, setErroDados] = useState("");

  const [visualizando, setVisualizando] = useState<Tecnico | null>(null);

  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");

  const [pacientes, setPacientes] = useState<Paciente[]>([]);

  const [idsPacientesVinculados, setIdsPacientesVinculados] = useState<string[]>([]);

  useEffect(() => {
    let ativo = true;
    setMensagem(consumirMensagemTecnicos());
    setCarregando(true);

    const carregar = async () => {
      const locais = listarTecnicos();
      const pacientesLocais = listarPacientes();
      try {
        const [nuvem, pacientesNuvem] = await Promise.all([listarTecnicosFirestore(), listarPacientesFirestore()]);
        if (!ativo) return;
        // O Firestore prevalece sobre cópias locais com o mesmo ID.
        const mapa = new Map(locais.map((item) => [item.id, item]));
        nuvem.forEach((item) => mapa.set(item.id, item));
        setTecnicos(combinarPorNome([], Array.from(mapa.values())));
        const mapaPacientes = new Map(pacientesLocais.map((item) => [item.id, item]));
        pacientesNuvem.forEach((item) => mapaPacientes.set(item.id, item));
        setPacientes(combinarPorNome([], Array.from(mapaPacientes.values())));
      } catch (erro) {
        console.error("Erro ao carregar técnicos do Firebase:", erro);
        if (!ativo) return;
        setTecnicos(locais);
        setPacientes(pacientesLocais);
        setErroDados("Não foi possível consultar os dados do Firebase. A lista pode estar incompleta.");
      } finally {
        if (ativo) setCarregando(false);
      }
    };
    void carregar();
    return () => {
      ativo = false;
    };
  }, []);

  const ehTecnicoLocal = (id: string) => listarTecnicos().some((item) => item.id === id);

  /* =========================
     BUSCA DE TÉCNICOS
  ========================= */

  const tecnicosFiltrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();

    if (!termo) {
      return tecnicos;
    }

    return tecnicos.filter((tecnico) => {
      return (
        tecnico.nome.toLowerCase().includes(termo) ||
        tecnico.cpf.toLowerCase().includes(termo) ||
        tecnico.coren.toLowerCase().includes(termo)
      );
    });
  }, [tecnicos, busca]);

  /* =========================
     ABRIR DETALHES
  ========================= */

  const abrirDetalhes = (tecnico: Tecnico) => {
    setVisualizando(tecnico);

    setIdsPacientesVinculados(listarPacientesDoTecnico(tecnico.id));
  };

  /* =========================
     PACIENTES VINCULADOS
  ========================= */

  const pacientesVinculados = useMemo(() => {
    return pacientes.filter((paciente) => idsPacientesVinculados.includes(paciente.id));
  }, [pacientes, idsPacientesVinculados]);

  /* =========================
     EXCLUIR
  ========================= */

  const excluir = async () => {
    if (!confirmando || excluindo) return;
    setExcluindo(true);
    setErroDados("");
    try {
      const id = confirmando.id;
      if (ehTecnicoLocal(id)) {
        excluirTecnico(id);
      } else {
        // Primeiro confirma a exclusão na nuvem; só depois remove a cópia local.
        await excluirTecnicoFirestore(id);
        excluirTecnico(id);
      }
      setTecnicos((atuais) => atuais.filter((item) => item.id !== id));
      setConfirmando(null);
      setMensagem("Técnico excluído com sucesso.");
    } catch (erro) {
      console.error("Erro ao excluir técnico:", erro);
      setErroDados("Não foi possível excluir o técnico. Tente novamente.");
    } finally {
      setExcluindo(false);
    }
  };

  /* =========================
     ENDEREÇO COMPLETO
  ========================= */

  const enderecoCompleto = (tecnico: Tecnico) => {
    const primeiraLinha = [tecnico.endereco, tecnico.numero].filter(Boolean).join(", ");

    const complemento = tecnico.complemento ? ` - ${tecnico.complemento}` : "";

    const cidadeEstado =
      tecnico.cidade && tecnico.estado ? `${tecnico.cidade}/${tecnico.estado}` : tecnico.cidade || tecnico.estado;

    const partes = [
      `${primeiraLinha}${complemento}`.trim(),
      tecnico.bairro,
      cidadeEstado,
      tecnico.cep ? `CEP ${tecnico.cep}` : "",
    ].filter(Boolean);

    return partes.length ? partes.join(" - ") : "Não informado";
  };

  /* =========================
     SEGURANÇA PARA HTML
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
     EXPORTAR PDF
  ========================= */

  const exportarPDF = () => {
    if (tecnicos.length === 0) {
      window.alert("Não há técnicos cadastrados para exportar.");
      return;
    }

    const janela = window.open("", "_blank", "width=1200,height=800");

    if (!janela) {
      window.alert("Não foi possível abrir o relatório. Verifique se o navegador está bloqueando pop-ups.");
      return;
    }

    const agora = new Date();

    const dataEmissao = agora.toLocaleDateString("pt-BR");

    const horaEmissao = agora.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const linhas = tecnicos
      .map(
        (tecnico) => `
          <tr>
            <td class="nome">
              Téc. Enfermagem ${escaparHTML(tecnico.nome)}
            </td>

            <td>
              ${escaparHTML(tecnico.cpf) || "—"}
            </td>

            <td>
              ${escaparHTML(tecnico.coren) || "—"}
            </td>

            <td>
              ${escaparHTML(tecnico.celular) || "—"}
            </td>

            <td class="nascimento">
              ${escaparHTML(tecnico.nascimento) || "—"}
            </td>

            <td class="endereco">
              ${escaparHTML(enderecoCompleto(tecnico))}
            </td>
          </tr>
        `,
      )
      .join("");

    janela.document.write(`
      <!DOCTYPE html>

      <html lang="pt-BR">

        <head>

          <meta charset="UTF-8" />

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />

          <title>Relação de Técnicos - ZeloCare</title>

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
              font-family:
                Arial,
                Helvetica,
                sans-serif;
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
              letter-spacing: -0.4px;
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
              margin-top: 20px;
              margin-bottom: 16px;
            }

            .titulo h1 {
              margin: 0;
              color: #17211b;
              font-size: 17px;
              font-weight: 700;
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
              padding: 9px 7px;
              border: 1px solid #d9e2dc;
              background: #f0f6f2;
              color: #25362c;
              font-size: 8.5px;
              font-weight: 700;
              text-align: left;
            }

            td {
              padding: 9px 7px;
              border: 1px solid #d9e2dc;
              color: #34463b;
              font-size: 8.5px;
              line-height: 1.4;
              vertical-align: top;
              overflow-wrap: anywhere;
            }

            tbody tr:nth-child(even) {
              background: #fafcfb;
            }

            .nome {
              width: 18%;
              color: #17211b;
              font-weight: 600;
            }

            th:nth-child(1) {
              width: 18%;
            }

            th:nth-child(2) {
              width: 13%;
            }

            th:nth-child(3) {
              width: 13%;
            }

            th:nth-child(4) {
              width: 13%;
            }

            th:nth-child(5) {
              width: 11%;
            }

            th:nth-child(6) {
              width: 32%;
            }

            .nascimento {
              white-space: nowrap;
            }

            .endereco {
              line-height: 1.5;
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

            .acoes-impressao {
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

            .botao:hover {
              opacity: 0.9;
            }

            @media print {

              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              .acoes-impressao {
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

                ${dataEmissao} às ${horaEmissao}

              </div>

            </header>

            <section class="titulo">

              <h1>
                Relação de Técnicos de Enfermagem
              </h1>

              <p>
                ${tecnicos.length === 1 ? "1 técnico cadastrado" : `${tecnicos.length} técnicos cadastrados`}
              </p>

            </section>

            <table>

              <thead>

                <tr>

                  <th>Técnico</th>
                  <th>CPF</th>
                  <th>COREN</th>
                  <th>Celular</th>
                  <th>Nascimento</th>
                  <th>Endereço</th>

                </tr>

              </thead>

              <tbody>
                ${linhas}
              </tbody>

            </table>

            <footer class="rodape">

              <span>
                ZeloCare
              </span>

              <span>
                Documento emitido em ${dataEmissao}
              </span>

            </footer>

            <div class="acoes-impressao">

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

  return (
    <div className="space-y-5">
      {/* CABEÇALHO */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Técnicos</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {tecnicos.length === 1 ? "1 técnico cadastrado" : `${tecnicos.length} técnicos cadastrados`}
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
            to="/tecnicos/novo"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo Técnico
          </Link>
        </div>
      </div>

      {/* MENSAGEM */}

      {mensagem && (
        <div role="status" className="rounded-lg border border-primary/20 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
          {mensagem}
        </div>
      )}

      {erroDados && (
        <div role="alert" className="rounded-lg border border-destructive/30 px-4 py-3 text-sm text-destructive">
          {erroDados}
        </div>
      )}

      {carregando && <p className="text-sm text-muted-foreground">Carregando técnicos...</p>}

      {/* PESQUISA */}

      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <input
          type="search"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          placeholder="Buscar por nome, CPF ou COREN"
          className="w-full rounded-lg border border-input bg-card py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* TABELA */}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="min-w-0">
          <table className="responsive-table technician-table w-full table-fixed text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-left">
                <th className="px-2 py-3.5 font-semibold text-foreground">Técnico</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">COREN</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">CPF</th>

                <th className="px-2 py-3.5 font-semibold text-foreground">Nascimento</th>

                <th className="w-[112px] px-2 py-3.5 text-center font-semibold text-foreground">Ações</th>
              </tr>
            </thead>

            <tbody>
              {tecnicosFiltrados.map((tecnico) => (
                <tr key={tecnico.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td data-label="Técnico" className="px-2 py-4">
                    <Button variant="ghost"
                      type="button"
                      onClick={() => abrirDetalhes(tecnico)}
                      className="h-auto w-full justify-start whitespace-normal p-0 text-left font-semibold text-foreground hover:text-primary"
                    >
                      Téc. Enfermagem {tecnico.nome}
                    </Button>
                  </td>

                  <td data-label="COREN" className="whitespace-nowrap px-2 py-4 text-muted-foreground">{tecnico.coren || "—"}</td>

                  <td data-label="CPF" className="whitespace-nowrap px-2 py-4 text-muted-foreground">{tecnico.cpf || "—"}</td>

                  <td data-label="Nascimento" className="whitespace-nowrap px-2 py-4 text-muted-foreground">{tecnico.nascimento || "—"}</td>

                  <td data-label="Ações" className="px-2 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost"
                        type="button"
                        onClick={() => abrirDetalhes(tecnico)}
                        title="Visualizar"
                        aria-label={`Visualizar ${tecnico.nome}`}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-primary"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>

                      <Link
                        to="/tecnicos/$tecnicoId/editar"
                        params={{
                          tecnicoId: tecnico.id,
                        }}
                        title="Editar"
                        aria-label={`Editar ${tecnico.nome}`}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>

                      <Button variant="ghost"
                        type="button"
                        onClick={() => setConfirmando(tecnico)}
                        title="Excluir"
                        aria-label={`Excluir ${tecnico.nome}`}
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

        {!carregando && tecnicosFiltrados.length === 0 && (
          <div className="px-6 py-12 text-center">
            <UserRound className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />

            <p className="font-medium text-foreground">Nenhum técnico encontrado</p>

            <p className="mt-1 text-sm text-muted-foreground">{busca ? "Verifique o nome, CPF ou COREN informado." : "Nenhum técnico cadastrado."}</p>
          </div>
        )}
      </div>

      {/* MODAL DE DETALHES */}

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
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Técnico de Enfermagem
                </p>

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
                <h4 className="mb-4 text-sm font-semibold text-foreground">Dados do técnico</h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Detalhe icone={<BadgeCheck className="h-4 w-4" />} titulo="COREN" valor={visualizando.coren} />

                  <Detalhe icone={<CreditCard className="h-4 w-4" />} titulo="CPF" valor={visualizando.cpf} />

                  <Detalhe
                    icone={<CalendarDays className="h-4 w-4" />}
                    titulo="Data de nascimento"
                    valor={visualizando.nascimento}
                  />

                  <Detalhe icone={<Phone className="h-4 w-4" />} titulo="Celular" valor={visualizando.celular} />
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

              {/* PACIENTES VINCULADOS */}

              <section className="border-t border-border pt-5">
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-foreground">Pacientes vinculados</h4>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {pacientesVinculados.length === 0
                      ? "Nenhum paciente vinculado"
                      : pacientesVinculados.length === 1
                        ? "1 paciente vinculado"
                        : `${pacientesVinculados.length} pacientes vinculados`}
                  </p>
                </div>

                {pacientesVinculados.length > 0 ? (
                  <div className="overflow-hidden rounded-lg border border-border">
                    {pacientesVinculados.map((paciente) => (
                      <div
                        key={paciente.id}
                        className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                          <Users className="h-4 w-4" />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{paciente.nome}</p>

                          <p className="mt-0.5 text-xs text-muted-foreground">CPF {paciente.cpf || "não informado"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border px-4 py-5 text-center">
                    <Users className="mx-auto mb-2 h-5 w-5 text-muted-foreground/60" />

                    <p className="text-sm text-muted-foreground">Nenhum paciente vinculado a este técnico.</p>
                  </div>
                )}
              </section>

              {/* ACESSO */}

              <section className="border-t border-border pt-5">
                <h4 className="mb-4 text-sm font-semibold text-foreground">Acesso ao sistema</h4>

                <Detalhe icone={<KeyRound className="h-4 w-4" />} titulo="Usuário" valor={visualizando.usuario} />
              </section>
            </div>

            <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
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
                to="/tecnicos/$tecnicoId/editar"
                params={{
                  tecnicoId: visualizando.id,
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                <Pencil className="h-4 w-4" />
                Editar técnico
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMAR EXCLUSÃO */}

      {confirmando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-foreground">Excluir técnico</h3>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Tem certeza de que deseja excluir{" "}
              <strong className="font-semibold text-foreground">{confirmando.nome}</strong>?
            </p>

            <p className="mt-1 text-sm text-muted-foreground">Esta ação removerá o cadastro do técnico.</p>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost"
                type="button"
                onClick={() => setConfirmando(null)}
                disabled={excluindo}
                className="rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
              >
                Cancelar
              </Button>

              <Button variant="ghost"
                type="button"
                onClick={() => void excluir()}
                disabled={excluindo}
                className="rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground hover:opacity-90"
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
