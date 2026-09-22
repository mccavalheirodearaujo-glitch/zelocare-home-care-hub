import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/evolucoes")({
  head: () => ({
    meta: [
      { title: "Evoluções — ZeloCare" },
      { name: "description", content: "Registro de evoluções dos pacientes em Home Care." },
      { property: "og:title", content: "Evoluções — ZeloCare" },
      { property: "og:description", content: "Registro de evoluções dos pacientes em Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EvolucoesPage,
});

const evolucoes = [
  { paciente: "João Pereira", tecnico: "Carla Nogueira", data: "22/09/2026", turno: "Manhã", resumo: "Sinais vitais estáveis, medicação administrada.", status: "Concluída" },
  { paciente: "Maria Silva", tecnico: "Rafael Souza", data: "22/09/2026", turno: "Tarde", resumo: "Curativo realizado, paciente colaborativa.", status: "Em andamento" },
  { paciente: "Antônio Costa", tecnico: "Juliana Freitas", data: "22/09/2026", turno: "Manhã", resumo: "Fisioterapia motora, boa resposta.", status: "Concluída" },
  { paciente: "Francisca Lima", tecnico: "Paulo Mendes", data: "21/09/2026", turno: "Noite", resumo: "Aguardando registro do plantão.", status: "Pendente" },
];

function EvolucoesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Evoluções</h2>
        <p className="text-sm text-muted-foreground">Registros de evolução clínica dos pacientes.</p>
      </div>
      <div className="rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Paciente</th>
              <th className="px-6 py-3 font-medium">Técnico</th>
              <th className="px-6 py-3 font-medium">Data</th>
              <th className="px-6 py-3 font-medium">Turno</th>
              <th className="px-6 py-3 font-medium">Resumo</th>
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
                <td className="px-6 py-3 text-muted-foreground">{e.resumo}</td>
                <td className="px-6 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${e.status === "Concluída" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                    {e.status}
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
