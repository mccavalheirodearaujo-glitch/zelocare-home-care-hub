import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "ZeloCare — Gestão de Home Care" },
    { name: "description", content: "Sistema ZeloCare para gestão de clínicas de Home Care." },
    { property: "og:title", content: "ZeloCare — Gestão de Home Care" },
    { property: "og:description", content: "Sistema ZeloCare para gestão de clínicas de Home Care." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: () => {
    throw redirect({ to: "/login" });
  },
});
