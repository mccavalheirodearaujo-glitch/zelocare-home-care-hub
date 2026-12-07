
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileDown, ArrowLeft, Pencil, Image, PenLine } from "lucide-react";
import { gerarPdfEvolucoes } from "@/lib/pdfEvolucoes";
import { useEffect, useState } from "react";
import { buscarEvolucaoFirestore, type Evolucao } from "@/lib/evolucoes";
import { auth } from "@/lib/firebase";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

export const Route = createFileRoute("/_dashboard/evolucoes/$evolucaoId/")({
  head: () => ({
    meta: [
      { title: "Detalhes da Evolução — ZeloCare" },
      {
        name: "description",
        content: "Dados completos do registro de evolução clínica.",
      },
    ],
  }),
  component: Detalhes,
});

function Detalhes() {
  const { evolucaoId } = Route.useParams();

  const [evolucao, setEvolucao] = useState<Evolucao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [administradora, setAdministradora] = useState(false);
  const [podeEditar, setPodeEditar] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [fotoSelecionada, setFotoSelecionada] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro("");
      setEvolucao(null);
      setAdministradora(false);
      setPodeEditar(false);
      setFotoSelecionada(null);

      try {
        const usuario = auth.currentUser;

        if (!usuario) {
          throw new Error("Sessão não autenticada.");
        }

        const ehAdministradora = usuario.uid === ADMIN_UID;

        const remota = await buscarEvolucaoFirestore(evolucaoId);

        if (!ativo) return;

        if (!remota) {
          setEvolucao(null);
          return;
        }

        if (!ehAdministradora) {
          const token = await usuario.getIdTokenResult();

          if (!ativo) return;

          if (
            token.claims["papel"] !== "tecnico" ||
            token.claims["tecnicoId"] !== remota.tecnicoId ||
            remota.autorUid !== usuario.uid
          ) {
            throw new Error(
              "Você não possui acesso a esta evolução.",
            );
          }
        }

        if (!ativo) return;

        if (auth.currentUser?.uid !== usuario.uid) {
          throw new Error("A sessão foi alterada.");
        }

        setAdministradora(ehAdministradora);

        setPodeEditar(
          remota.status === "Aberta" &&
          remota.autorUid === usuario.uid,
        );

        setEvolucao(remota);

      } catch (error) {
        console.error(
          "Erro ao buscar detalhes da evolução:",
          error,
        );

        if (!ativo) return;

        setErro(
          "Não foi possível carregar a evolução. Verifique sua conexão ou suas permissões de acesso.",
        );
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [evolucaoId]);

  useEffect(() => {
    if (!fotoSelecionada) return;

    const fechar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setFotoSelecionada(null);
      }
    };

    window.addEventListener("keydown", fechar);

    return () => {
      window.removeEventListener("keydown", fechar);
    };
  }, [fotoSelecionada]);

  async function exportarPdf() {
    if (
      !evolucao ||
      exportando ||
      auth.currentUser?.uid !== ADMIN_UID
    ) {
      return;
    }

    setExportando(true);

    try {
      await gerarPdfEvolucoes([evolucao]);
    } catch (error) {
      console.error(error);

      window.alert(
        "Não foi possível gerar o PDF. Tente novamente.",
      );
    } finally {
      setExportando(false);
    }
  }

  if (carregando) {
    return (
      <p className="text-sm text-muted-foreground">
        Carregando evolução...
      </p>
    );
  }

  if (erro || !evolucao) {
    return (
      <div className="space-y-4">
        <Link
          to="/evolucoes"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>

        <p role="alert" className="text-sm text-destructive">
          {erro || "Evolução não encontrada."}
        </p>
      </div>
    );
  }

  const concluida = evolucao.status === "Concluída";

  const fotos = (evolucao.fotos ?? []).filter(
    (foto) =>
      typeof foto === "string" &&
      /^data:image\/(jpeg|png|webp);base64,/.test(foto),
  );

  const assinatura =
    concluida &&
    typeof evolucao.assinatura === "string" &&
    /^data:image\/(jpeg|png|webp);base64,/.test(
      evolucao.assinatura,
    )
      ? evolucao.assinatura
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* NAVEGAÇÃO E AÇÕES */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <Link
          to="/evolucoes"
          className="inline-flex min-w-0 items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          Voltar
        </Link>

        <div className="flex flex-wrap gap-2">

          {administradora && (
            <button
              type="button"
              disabled={exportando}
              onClick={() => void exportarPdf()}
              className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />

              {exportando
                ? "Gerando PDF..."
                : "Exportar PDF"}
            </button>
          )}

          {podeEditar && (
            <Link
              to="/evolucoes/$evolucaoId/editar"
              params={{ evolucaoId }}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Pencil className="h-4 w-4" />
              Editar
            </Link>
          )}

        </div>
      </div>

      {/* IDENTIFICAÇÃO DA EVOLUÇÃO */}

      <article className="overflow-hidden rounded-xl border border-border bg-card">

        <header className="border-b border-border p-5 sm:p-7">

          <div className="flex flex-wrap items-start justify-between gap-3">

            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Registro de evolução
              </p>

              <h2 className="break-words text-xl font-bold text-foreground">
                {evolucao.paciente}
              </h2>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                concluida
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {evolucao.status}
            </span>

          </div>

        </header>

        <div className="space-y-7 p-5 sm:p-7">

          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>
              <dt className="text-xs text-muted-foreground">
                Paciente
              </dt>

              <dd className="mt-1 break-words font-medium">
                {evolucao.paciente}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                Técnico responsável
              </dt>

              <dd className="mt-1 break-words font-medium">
                {evolucao.tecnico}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                Data do atendimento
              </dt>

              <dd className="mt-1 font-medium">
                {evolucao.data}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                Turno
              </dt>

              <dd className="mt-1 font-medium">
                {evolucao.turno}
              </dd>
            </div>

            {evolucao.coren && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  COREN
                </dt>

                <dd className="mt-1 font-medium">
                  {evolucao.coren}
                </dd>
              </div>
            )}

            {evolucao.registradaEm && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  Registrada em
                </dt>

                <dd className="mt-1 text-sm font-medium">
                  {evolucao.registradaEm
                    .toDate()
                    .toLocaleString("pt-BR")}
                </dd>
              </div>
            )}

          </dl>

          {/* DESCRIÇÃO */}

          <section className="border-t border-border pt-6">

            <h3 className="mb-3 text-sm font-semibold text-foreground">
              Descrição da evolução
            </h3>

            <div className="whitespace-pre-wrap break-words rounded-lg bg-muted/40 p-4 text-sm leading-relaxed text-foreground sm:p-5">
              {evolucao.descricao}
            </div>

          </section>

          {/* FOTOS */}

          {fotos.length > 0 && (
            <section className="border-t border-border pt-6">

              <div className="mb-4 flex items-center gap-2">

                <Image className="h-4 w-4 text-primary" />

                <h3 className="text-sm font-semibold">
                  Registros fotográficos
                </h3>

                <span className="text-xs text-muted-foreground">
                  ({fotos.length})
                </span>

              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">

                {fotos.map((foto, indice) => (
                  <button
                    key={indice}
                    type="button"
                    onClick={() => setFotoSelecionada(foto)}
                    className="overflow-hidden rounded-lg border border-border bg-muted/20 text-left transition hover:border-primary"
                  >

                    <img
                      src={foto}
                      alt={`Registro fotográfico ${indice + 1}`}
                      className="aspect-[4/3] w-full object-contain"
                    />

                    <div className="border-t border-border bg-card px-3 py-2">

                      <p className="text-xs font-medium">
                        Foto {indice + 1}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Clique para ampliar
                      </p>

                    </div>

                  </button>
                ))}

              </div>

            </section>
          )}

          {/* ASSINATURA */}

          <section className="border-t border-border pt-6">

            <div className="mb-4 flex items-center gap-2">

              <PenLine className="h-4 w-4 text-primary" />

              <h3 className="text-sm font-semibold">
                Assinatura do profissional
              </h3>

            </div>

            {assinatura ? (

              <div className="max-w-sm rounded-lg border border-border p-5 text-center">

                <div className="rounded-md bg-white p-3">

                  <img
                    src={assinatura}
                    alt="Assinatura cadastrada do profissional"
                    className="mx-auto h-24 max-w-full object-contain"
                  />

                </div>

                <div className="mx-auto mt-3 max-w-xs border-t border-border pt-3">

                  <p className="break-words text-sm font-semibold">
                    {evolucao.tecnico}
                  </p>

                  {evolucao.coren && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      COREN: {evolucao.coren}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-muted-foreground">
                    Assinatura vinculada ao registro concluído.
                  </p>

                </div>

              </div>

            ) : (

              <p className="rounded-lg bg-muted/40 p-4 text-sm text-muted-foreground">
                {concluida
                  ? "Este registro não possui assinatura disponível."
                  : "A assinatura será associada ao registro na conclusão da evolução."}
              </p>

            )}

          </section>

        </div>

      </article>

      {/* AMPLIAÇÃO DAS FOTOS */}

      {fotoSelecionada && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização do registro fotográfico"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setFotoSelecionada(null)}
        >

          <div
            className="w-full max-w-5xl rounded-xl bg-card p-4"
            onClick={(evento) => evento.stopPropagation()}
          >

            <div className="mb-3 flex items-center justify-between gap-3">

              <h3 className="text-sm font-semibold">
                Registro fotográfico
              </h3>

              <button
                type="button"
                autoFocus
                onClick={() => setFotoSelecionada(null)}
                className="rounded-lg border border-border px-3 py-2 text-sm transition hover:bg-muted"
              >
                Fechar
              </button>

            </div>

            <img
              src={fotoSelecionada}
              alt="Registro fotográfico ampliado"
              className="mx-auto max-h-[75vh] max-w-full rounded-lg object-contain"
            />

          </div>

        </div>
      )}

    </div>
  );
}
