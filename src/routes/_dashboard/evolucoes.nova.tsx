import { createFileRoute } from "@tanstack/react-router";
import { EvolutionForm } from "@/components/EvolutionForm";

export const Route = createFileRoute("/_dashboard/evolucoes/nova")({
  head: () => ({
    meta: [
      { title: "Nova Evolução — ZeloCare" },
      { name: "description", content: "Registro de uma nova evolução clínica." },
      { property: "og:title", content: "Nova Evolução — ZeloCare" },
      { property: "og:description", content: "Registro de uma nova evolução clínica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { paciente?: string } =>
    typeof search["paciente"] === "string" && search["paciente"] ? { paciente: search["paciente"] } : {},
  component: NovaEvolucao,
});

function NovaEvolucao() {
  const { paciente } = Route.useSearch();
  return <EvolutionForm pacienteInicial={paciente} />;
}
void (0 as unknown as ReturnType<typeof createFileRoute>) && ({
});
