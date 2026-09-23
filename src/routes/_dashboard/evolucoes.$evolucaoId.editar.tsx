import { createFileRoute } from "@tanstack/react-router";
import { EvolutionForm } from "@/components/EvolutionForm";

export const Route = createFileRoute("/_dashboard/evolucoes/$evolucaoId/editar")({
  head: () => ({
    meta: [
      { title: "Editar Evolução — ZeloCare" },
      { name: "description", content: "Atualização do registro de evolução clínica." },
      { property: "og:title", content: "Editar Evolução — ZeloCare" },
      { property: "og:description", content: "Atualização do registro de evolução clínica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditarEvolucaoPage,
});

function EditarEvolucaoPage() {
  const { evolucaoId } = Route.useParams();
  return <EvolutionForm evolucaoId={evolucaoId} />;
}
