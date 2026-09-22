import { createFileRoute } from "@tanstack/react-router";
import { PatientForm } from "@/components/PatientForm";

export const Route = createFileRoute("/_dashboard/pacientes/$pacienteId/editar")({
  head: () => ({
    meta: [
      { title: "Editar Paciente — ZeloCare" },
      { name: "description", content: "Atualização dos dados do paciente em atendimento domiciliar." },
      { property: "og:title", content: "Editar Paciente — ZeloCare" },
      { property: "og:description", content: "Atualização dos dados do paciente em atendimento domiciliar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditarPacientePage,
});

function EditarPacientePage() {
  const { pacienteId } = Route.useParams();
  return <PatientForm pacienteId={pacienteId} />;
}