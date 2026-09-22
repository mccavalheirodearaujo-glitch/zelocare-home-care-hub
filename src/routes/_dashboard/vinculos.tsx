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

const vinculos = [
  { paciente: "João Pereira", tecnico: "Carla Nogueira", inicio: "10/08/2026", turno: "Manhã", status: "Ativo" },
  { paciente: "Maria Silva", tecnico: "Rafael Souza", inicio: "15/08/2026", turno: "Tarde", status: "Ativo" },
  { paciente: "Antônio Costa", tecnico: "Juliana Freitas", inicio: "01/09/2026", turno: "Manhã", status: "Ativo" },
  { paciente: "Francisca Lima", tecnico: "Paulo Mendes", inicio: "05/09/2026", turno: "Noite", status: "Ativo" },
  { paciente: "José Almeida", tecnico: "Carla Nogueira", inicio: "20/06/2026", turno: "Tarde", status: "Encerrado" },
];

function VinculosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Vínculos</h2>
        <p className="text-sm text-muted-foreground">Relação entre pacientes e técnicos responsáveis.</p>
      </div>
      <div className="rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Paciente</th>
              <th className="px-6 py-3 font-medium">Técnico</th>
              <th className="px-6 py-3 font-medium">Início</th>
              <th className="px-6 py-3 font-medium">Turno</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {vinculos.map((v, i) => (
              <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="px-6 py-3 font-medium text-foreground">{v.paciente}</td>
                <td className="px-6 py-3 text-muted-foreground">{v.tecnico}</td>
                <td className="px-6 py-3 text-muted-foreground">{v.inicio}</td>
                <td className="px-6 py-3 text-muted-foreground">{v.turno}</td>
                <td className="px-6 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${v.status === "Ativo" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                    {v.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
