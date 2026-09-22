import { createFileRoute } from "@tanstack/react-router";
import { EvolutionForm } from "@/components/EvolutionForm";

export const Route = createFileRoute("/_dashboard/evolucoes/nova")({
  head: () => ({
    meta: [
      { title: "Nova Evolução — ZeloCare" },
    ],
  }),
  component: () => <EvolutionForm />,
});
