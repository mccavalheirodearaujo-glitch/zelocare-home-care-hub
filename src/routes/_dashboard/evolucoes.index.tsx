import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Eye } from "lucide-react";
import {
  listarEvolucoes,
  excluirEvolucao,
} from "@/lib/evolucoes";

export const Route = createFileRoute("/_dashboard/evolucoes/")({
  head: () => ({
    meta: [
      { title: "Evoluções — ZeloCare" },
      { name: "description", content: "Registro de evoluções dos pacientes em Home Care." },
    ],
  }),
  component: EvolucoesPage,
});

function EvolucoesPage() {
  const [evolucoes, setEvolucoes] = useState<ReturnType<typeof listarEvolucoes>>([]);
  const [confirmando, setConfirmando] = useState<string | null>(null);

  useEffect(() => {
    setEvolucoes(listarEvolucoes());
  }, []);

  const confirmarExclusao = () => {
    if (!confirmando) return;
    excluirEvolucao(confirmando);
    setEvolucoes(listarEvolucoes());
    setConfirmando(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Evoluções</h2>
          <p className="text-sm text-muted-foreground">Registros de evolução clínica dos pacientes.</p>
        </div>
        <Link
          to="/evolucoes/nova"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Nova Evolução
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Paciente</th>
              <th className="px-6 py-3 font-medium">Técnico</th>
              <th className="px-6 py-3 font-medium">Data</th>
              <th className="px-6 py-3 font-medium">Turno</th>
              <th className="px-6 py-3 font-medium">Resumo</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {evolucoes.map((e) => (
              <tr key={e.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="px-6 py-3 font-medium text-foreground">{e.pacienteNome}</td>
                <td className="px-6 py-3 text-muted-foreground">{e.tecnicoNome}</td>
                <td className="px-6 py-3 text-muted-foreground whitespace-nowrap">{e.data}</td>
                <td className="px-6 py-3 text-muted-foreground">{e.turno}</td>
                <td className="px-6 py-3 text-muted-foreground max-w-xs truncate">{e.resumo}</td>
                <td className="px-6 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${e.status === "Concluída" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                    {e.status}
                  </span>
                </td>
                <td className="px-6 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      to="/evolucoes/$evolucaoId"
                      params={{ evolucaoId: e.id }}
                      title="Ver detalhes"
                      className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-primary"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/evolucoes/$evolucaoId/editar"
                      params={{ evolucaoId: e.id }}
                      title="Editar evolução"
                      className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmando(e.id)}
                      title="Excluir evolução"
                      className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-lg">
            <h3 className="text-base font-semibold text-foreground">Excluir evolução</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Tem certeza que deseja excluir este registro?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmando(null)}
                className="rounded-lg border border-input bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusao}
                className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground transition hover:opacity-90"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
