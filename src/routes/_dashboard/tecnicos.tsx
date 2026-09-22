import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { listarTecnicos, type Tecnico } from "@/lib/tecnicos";

export const Route = createFileRoute("/_dashboard/tecnicos")({
  head: () => ({
    meta: [
      { title: "Técnicos — ZeloCare" },
      { name: "description", content: "Equipe técnica de enfermagem da clínica de Home Care." },
    ],
  }),
  component: TecnicosPage,
});

function TecnicosPage() {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);

  useEffect(() => {
    setTecnicos(listarTecnicos());
  }, []);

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
              <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/50">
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
