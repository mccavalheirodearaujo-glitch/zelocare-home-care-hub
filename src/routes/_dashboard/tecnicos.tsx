import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/tecnicos")({
  head: () => ({
    meta: [
      { title: "Técnicos — ZeloCare" },
      { name: "description", content: "Equipe técnica de enfermagem da clínica de Home Care." },
      { property: "og:title", content: "Técnicos — ZeloCare" },
      { property: "og:description", content: "Equipe técnica de enfermagem da clínica de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TecnicosPage,
});

const tecnicos = [
  { nome: "Carla Nogueira", registro: "COREN-CE 123.456", funcao: "Técnica de Enfermagem", turno: "Manhã", status: "Ativo" },
  { nome: "Rafael Souza", registro: "COREN-CE 234.567", funcao: "Técnico de Enfermagem", turno: "Tarde", status: "Ativo" },
  { nome: "Juliana Freitas", registro: "COREN-CE 345.678", funcao: "Enfermeira", turno: "Manhã", status: "Ativo" },
  { nome: "Paulo Mendes", registro: "COREN-CE 456.789", funcao: "Técnico de Enfermagem", turno: "Noite", status: "Ativo" },
  { nome: "Fernanda Rocha", registro: "COREN-CE 567.890", funcao: "Fisioterapeuta", turno: "Tarde", status: "Inativo" },
];

function TecnicosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Técnicos</h2>
        <p className="text-sm text-muted-foreground">Equipe técnica responsável pelos atendimentos.</p>
      </div>
      <div className="rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Nome</th>
              <th className="px-6 py-3 font-medium">Registro</th>
              <th className="px-6 py-3 font-medium">Função</th>
              <th className="px-6 py-3 font-medium">Turno</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {tecnicos.map((t) => (
              <tr key={t.registro} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="px-6 py-3 font-medium text-foreground">{t.nome}</td>
                <td className="px-6 py-3 text-muted-foreground">{t.registro}</td>
                <td className="px-6 py-3 text-muted-foreground">{t.funcao}</td>
                <td className="px-6 py-3 text-muted-foreground">{t.turno}</td>
                <td className="px-6 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${t.status === "Ativo" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                    {t.status}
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
