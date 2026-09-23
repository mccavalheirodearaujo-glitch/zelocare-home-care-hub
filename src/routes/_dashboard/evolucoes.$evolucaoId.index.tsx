import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { buscarEvolucao, type Evolucao } from "@/lib/evolucoes";
export const Route = createFileRoute("/_dashboard/evolucoes/$evolucaoId/")({ head: () => ({ meta: [{ title: "Detalhes da Evolução — ZeloCare" }, { name: "description", content: "Dados completos do registro de evolução clínica." }, { property: "og:title", content: "Detalhes da Evolução — ZeloCare" }, { property: "og:description", content: "Dados completos do registro de evolução clínica." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: Detalhes });
function Detalhes() {
  const { evolucaoId } = Route.useParams();
  const [evolucao, setEvolucao] = useState<Evolucao | null>(null);
  const [carregado, setCarregado] = useState(false);
  useEffect(() => { setEvolucao(buscarEvolucao(evolucaoId) ?? null); setCarregado(true); }, [evolucaoId]);
  if (!carregado) return null;
  if (!evolucao) return <p>Evolução não encontrada.</p>;
  return <div className="mx-auto max-w-4xl space-y-6"><div className="flex justify-between"><Link to="/evolucoes" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Voltar</Link><Link to="/evolucoes/$evolucaoId/editar" params={{ evolucaoId }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"><Pencil className="h-4 w-4" />Editar</Link></div><article className="rounded-xl border bg-card p-8 shadow-sm"><h2 className="text-xl font-bold">Evolução de {evolucao.paciente}</h2><dl className="mt-6 grid gap-5 md:grid-cols-2"><div><dt className="text-xs text-muted-foreground">Paciente</dt><dd className="font-medium">{evolucao.paciente}</dd></div><div><dt className="text-xs text-muted-foreground">Técnico responsável</dt><dd className="font-medium">{evolucao.tecnico}</dd></div><div><dt className="text-xs text-muted-foreground">Data</dt><dd>{evolucao.data}</dd></div><div><dt className="text-xs text-muted-foreground">Turno</dt><dd>{evolucao.turno}</dd></div><div><dt className="text-xs text-muted-foreground">Status</dt><dd>{evolucao.status}</dd></div><div className="md:col-span-2"><dt className="text-xs text-muted-foreground">Descrição completa</dt><dd className="mt-2 whitespace-pre-wrap rounded-lg bg-muted/40 p-4 leading-relaxed">{evolucao.descricao}</dd></div></dl></article></div>;
}