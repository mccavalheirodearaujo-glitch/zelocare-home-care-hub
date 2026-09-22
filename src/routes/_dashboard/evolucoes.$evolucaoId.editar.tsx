import { createFileRoute } from "@tanstack/react-router";
import { EvolutionForm } from "@/components/EvolutionForm";

export const Route = createFileRoute("/_dashboard/evolucoes/$evolucaoId/editar")({
  head: () => ({
    meta: [
      { title: "Editar Evolução — ZeloCare" },
    ],
  }),
  component: EditarEvolucaoPage,
});

function EditarEvolucaoPage() {
  const { evolucaoId } = Route.useParams();
  return <EvolutionForm evolucaoId={evolucaoId} />;
}
