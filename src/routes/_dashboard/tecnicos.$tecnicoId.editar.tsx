import { createFileRoute } from "@tanstack/react-router";
import { TechnicianForm } from "@/components/TechnicianForm";

export const Route = createFileRoute("/_dashboard/tecnicos/$tecnicoId/editar")({
  head: () => ({
    meta: [
      { title: "Editar Técnico — ZeloCare" },
      { name: "description", content: "Atualização dos dados do técnico de enfermagem." },
      { property: "og:title", content: "Editar Técnico — ZeloCare" },
      { property: "og:description", content: "Atualização dos dados do técnico de enfermagem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditarTecnicoPage,
});

function EditarTecnicoPage() {
  const { tecnicoId } = Route.useParams();
  return <TechnicianForm tecnicoId={tecnicoId} />;
}
