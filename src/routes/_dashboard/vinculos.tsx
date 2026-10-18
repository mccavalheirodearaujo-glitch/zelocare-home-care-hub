import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/vinculos")({
  head: () => ({
    meta: [
      { title: "Vínculos — ZeloCare" },
      { name: "description", content: "Vínculos entre pacientes e técnicos de Home Care." },
      { property: "og:title", content: "Vínculos — ZeloCare" },
      { property: "og:description", content: "Vínculos entre pacientes e técnicos de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VinculosPage,
});



function VinculosPage() {
  return <div className="space-y-6"><h2 className="text-xl font-bold">Vínculos</h2><p className="text-sm text-muted-foreground">Consulte os vínculos nos cadastros de Pacientes e Técnicos.</p></div>;
}
