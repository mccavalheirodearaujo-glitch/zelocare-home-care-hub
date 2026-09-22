import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Pencil, ArrowLeft } from "lucide-react";
import { buscarEvolucao } from "@/lib/evolucoes";
import { buscarPaciente } from "@/lib/pacientes";
import { buscarTecnico } from "@/lib/tecnicos";

export const Route = createFileRoute("/_dashboard/evolucoes/$evolucaoId/")({
  head: () => ({
    meta: [
      { title: "Detalhes da Evolução — ZeloCare" },
    ],
  }),
  component: EvolucaoDetalhePage,
});

function EvolucaoDetalhePage() {
  const { evolucaoId } = Route.useParams();
  const [evolucao, setEvolucao] = useState<any>(null);

  useEffect(() => {
    const e = buscarEvolucao(evolucaoId);
    if (e) {
      setEvolucao({
        ...e,
        paciente: buscarPaciente(e.pacienteId),
        tecnico: buscarTecnico(e.tecnicoId),
      });
    }
  }, [evolucaoId]);

  if (!evolucao) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/evolucoes" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Voltar para Evoluções
        </Link>
        <Link
          to="/evolucoes/$evolucaoId/editar"
          params={{ evolucaoId }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <Pencil className="h-4 w-4" />
          Editar Registro
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border px-8 py-6">
          <h2 className="text-xl font-bold text-foreground">Registro de Evolução Clínica</h2>
          <p className="text-sm text-muted-foreground">ID: {evolucao.id}</p>
        </div>
        
        <div className="grid grid-cols-1 gap-8 p-8 md:grid-cols-2">
          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Informações Gerais</h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Paciente</p>
                <p className="font-medium text-foreground">{evolucao.paciente?.nome || "Não encontrado"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Técnico Responsável</p>
                <p className="font-medium text-foreground">{evolucao.tecnico?.nome || "Não encontrado"}</p>
              </div>
              <div className="flex gap-8">
                <div>
                  <p className="text-xs text-muted-foreground">Data</p>
                  <p className="font-medium text-foreground">{evolucao.data}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Turno</p>
                  <p className="font-medium text-foreground">{evolucao.turno}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${evolucao.status === "Concluída" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                  {evolucao.status}
                </span>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Resumo</h3>
            <p className="text-sm text-foreground">{evolucao.resumo}</p>
          </section>

          <section className="md:col-span-2 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Relato Detalhado</h3>
            <div className="rounded-lg bg-muted/30 p-4 text-sm leading-relaxed text-foreground whitespace-pre-wrap">
              {evolucao.detalhes}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
