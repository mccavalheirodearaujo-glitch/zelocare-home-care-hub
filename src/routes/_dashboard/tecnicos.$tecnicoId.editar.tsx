import { createFileRoute } from "@tanstack/react-router";
import { TechnicianForm } from "@/components/TechnicianForm";

export const Route = createFileRoute("/_dashboard/tecnicos/$tecnicoId/editar")({
  head: () => ({
    meta: [
      { title: "Editar Técnico — ZeloCare" },
    ],
  }),
  component: EditarTecnicoPage,
});

function EditarTecnicoPage() {
  const { tecnicoId } = Route.useParams();
  return <TechnicianForm tecnicoId={tecnicoId} />;
}
