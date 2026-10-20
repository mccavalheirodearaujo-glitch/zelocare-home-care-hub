import { createFileRoute, Link } from "@tanstack/react-router";
import { FileDown } from "lucide-react";
import { gerarPdfEvolucoes } from "@/lib/pdfEvolucoes";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { buscarEvolucaoFirestore, type Evolucao } from "@/lib/evolucoes";

export const Route = createFileRoute("/_dashboard/evolucoes/$evolucaoId/")({
  head: () => ({
    meta: [
      { title: "Detalhes da Evolução — ZeloCare" },
      { name: "description", content: "Dados completos do registro de evolução clínica." },
      { property: "og:title", content: "Detalhes da Evolução — ZeloCare" },
      { property: "og:description", content: "Dados completos do registro de evolução clínica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Detalhes,
});

function Detalhes() {
  const { evolucaoId } = Route.useParams();
  const [evolucao, setEvolucao] = useState<Evolucao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro("");
      setEvolucao(null);
      try {
        const remota = await buscarEvolucaoFirestore(evolucaoId);
        if (!ativo) return;
        setEvolucao(remota ?? null);
      } catch (error) {
        console.error("Erro ao buscar detalhes da evolução:", error);
        if (!ativo) return;
        setErro("Não foi possível carregar a evolução. Verifique sua conexão e tente novamente.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, [evolucaoId]);

  if (carregando) return <p className="text-sm text-muted-foreground">Carregando evolução...</p>;
  if (erro)
    return (
      <p role="alert" className="text-sm text-destructive">
        {erro}
      </p>
    );
  if (!evolucao) return <p>Evolução não encontrada.</p>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <Link to="/evolucoes" className="inline-flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4 shrink-0" />
          Voltar
        </Link>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => {
              void gerarPdfEvolucoes([evolucao]).catch((e) => {
                console.error(e);
                window.alert("Não foi possível gerar o PDF. Tente novamente.");
              });
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            <FileDown className="h-4 w-4" />
            Exportar PDF
          </button>
          <Link
            to="/evolucoes/$evolucaoId/editar"
            params={{ evolucaoId }}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            <Pencil className="h-4 w-4" />
            Editar
          </Link>
        </div>
      </div>
      <article className="rounded-lg border bg-card p-5 shadow-sm sm:p-8">
        <h2 className="break-words text-xl font-bold">Evolução de {evolucao.paciente}</h2>
        <dl className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Paciente</dt>
            <dd className="break-words font-medium">{evolucao.paciente}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Técnico responsável</dt>
            <dd className="break-words font-medium">{evolucao.tecnico}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Data</dt>
            <dd>{evolucao.data}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Turno</dt>
            <dd>{evolucao.turno}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Status</dt>
            <dd>{evolucao.status}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs text-muted-foreground">Descrição completa</dt>
            <dd className="mt-2 break-words whitespace-pre-wrap rounded-lg bg-muted/40 p-4 leading-relaxed">
              {evolucao.descricao}
            </dd>
          </div>
          {evolucao.foto && (
            <div className="md:col-span-2">
              <dt className="text-xs text-muted-foreground">Foto</dt>
              <dd className="mt-2">
                <img
                  src={evolucao.foto}
                  alt={`Foto da evolução de ${evolucao.paciente}`}
                  className="max-h-[32rem] max-w-full rounded-lg border border-border object-contain"
                />
              </dd>
            </div>
          )}
        </dl>
      </article>
    </div>
  );
}
