import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/tecnicos")({
  head: () => ({
    meta: [
      { title: "Técnicos — ZeloCare" },
      { name: "description", content: "Equipe técnica de enfermagem da clínica de Home Care." },
    ],
  }),
  component: TecnicosLayout,
});

function TecnicosLayout() {
  return <Outlet />;
}
