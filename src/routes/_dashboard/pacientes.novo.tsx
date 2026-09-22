import { createFileRoute } from "@tanstack/react-router";
import { PatientForm } from "@/components/PatientForm";

export const Route = createFileRoute("/_dashboard/pacientes/novo")({
  head: () => ({
    meta: [
      { title: "Novo Paciente — ZeloCare" },
      { name: "description", content: "Cadastro de paciente para atendimento de Home Care." },
      { property: "og:title", content: "Novo Paciente — ZeloCare" },
      { property: "og:description", content: "Cadastro de paciente para atendimento de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PatientForm />,
});
