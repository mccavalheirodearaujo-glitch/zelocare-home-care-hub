import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, Stethoscope, ClipboardList, Link2, Plus } from "lucide-react";

export const Route = createFileRoute("/_dashboard/home")({
  head: () => ({
    meta: [
      { title: "Dashboard — ZeloCare" },
      { name: "description", content: "Visão geral da clínica de Home Care: pacientes, técnicos, evoluções e vínculos." },
      { property: "og:title", content: "Dashboard — ZeloCare" },
      { property: "og:description", content: "Visão geral da clínica de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

const cards = [
  { label: "Pacientes Ativos", valor: 32, icon: BedDouble },
  { label: "Técnicos", valor: 18, icon: Stethoscope },
  { label: "Evoluções Hoje", valor: 24, icon: ClipboardList },
  { label: "Vínculos Ativos", valor: 46, icon: Link2 },
];

const atalhos = [
  { label: "Novo Paciente", to: "/pacientes/novo" },
  { label: "Novo Técnico", to: "/tecnicos" },
  { label: "Nova Evolução", to: "/evolucoes" },
  { label: "Novo Vínculo", to: "/vinculos" },
] as const;

const evolucoes = [
  { paciente: "João Pereira", tecnico: "Carla Nogueira", data: "22/09/2026", turno: "Manhã", status: "Concluída" },
  { paciente: "Maria Silva", tecnico: "Rafael Souza", data: "22/09/2026", turno: "Tarde", status: "Em andamento" },
  { paciente: "Antônio Costa", tecnico: "Juliana Freitas", data: "22/09/2026", turno: "Manhã", status: "Concluída" },
  { paciente: "Francisca Lima", tecnico: "Paulo Mendes", data: "21/09/2026", turno: "Noite", status: "Pendente" },
  { paciente: "José Almeida", tecnico: "Carla Nogueira", data: "21/09/2026", turno: "Tarde", status: "Concluída" },
];

function StatusBadge({ status }: { status: string }) {
  const styles =
    status === "Concluída"
      ? "bg-accent text-accent-foreground"
      : status === "Em andamento"
        ? "bg-secondary text-secondary-foreground"
        : "bg-muted text-muted-foreground";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles}`}>{status}</span>;
}

function HomePage() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, valor, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{valor}</p>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        {atalhos.map(({ label, to }) => (
          <Link
            key={label}
            to={to}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border px-6 py-4">
          <h3 className="text-base font-semibold text-foreground">Últimas Evoluções</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Paciente</th>
              <th className="px-6 py-3 font-medium">Técnico Responsável</th>
              <th className="px-6 py-3 font-medium">Data</th>
              <th className="px-6 py-3 font-medium">Turno</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {evolucoes.map((e, i) => (
              <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="px-6 py-3 font-medium text-foreground">{e.paciente}</td>
                <td className="px-6 py-3 text-muted-foreground">{e.tecnico}</td>
                <td className="px-6 py-3 text-muted-foreground">{e.data}</td>
                <td className="px-6 py-3 text-muted-foreground">{e.turno}</td>
                <td className="px-6 py-3"><StatusBadge status={e.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
