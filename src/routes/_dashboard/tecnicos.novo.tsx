import { createFileRoute } from "@tanstack/react-router";
import { TechnicianForm } from "@/components/TechnicianForm";

export const Route = createFileRoute("/_dashboard/tecnicos/novo")({
  head: () => ({
    meta: [
      { title: "Novo Técnico — ZeloCare" },
      { name: "description", content: "Cadastro de novo técnico de enfermagem." },
    ],
  }),
  component: () => <TechnicianForm />,
});
