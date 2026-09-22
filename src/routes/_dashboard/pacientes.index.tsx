import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { listarPacientes, pacientesFicticios, type Paciente } from "@/lib/pacientes";

export const Route = createFileRoute("/_dashboard/pacientes/")({
  head: () => ({
    meta: [
      { title: "Pacientes — ZeloCare" },
      { name: "description", content: "Gestão de pacientes da clínica de Home Care." },
      { property: "og:title", content: "Pacientes — ZeloCare" },
      { property: "og:description", content: "Gestão de pacientes da clínica de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PacientesPage,
});

function PacientesPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>(pacientesFicticios);

  useEffect(() => {
    setPacientes(listarPacientes());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Pacientes</h2>
          <p className="text-sm text-muted-foreground">Gerencie os pacientes atendidos pela clínica.</p>
        </div>
        <Link
          to="/pacientes/novo"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Novo Paciente
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Nome</th>
              <th className="px-6 py-3 font-medium">CPF</th>
              <th className="px-6 py-3 font-medium">Nascimento</th>
              <th className="px-6 py-3 font-medium">Cidade</th>
              <th className="px-6 py-3 font-medium">Tipo de Atendimento</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {pacientes.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="px-6 py-3 font-medium text-foreground">{p.nome}</td>
                <td className="px-6 py-3 text-muted-foreground">{p.cpf}</td>
                <td className="px-6 py-3 text-muted-foreground">{p.nascimento}</td>
                <td className="px-6 py-3 text-muted-foreground">{p.cidade}</td>
                <td className="px-6 py-3 text-muted-foreground">{p.tipoAtendimento}</td>
                <td className="px-6 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      p.status === "Ativo"
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {p.status}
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
