import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  listarTecnicos,
  tecnicosFicticios,
  excluirTecnico,
  consumirMensagemTecnicos,
  type Tecnico,
} from "@/lib/tecnicos";

export const Route = createFileRoute("/_dashboard/tecnicos/")({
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

function TecnicosPage() {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>(tecnicosFicticios);
  const [confirmando, setConfirmando] = useState<Tecnico | null>(null);
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    setTecnicos(listarTecnicos());
    setMensagem(consumirMensagemTecnicos());
    const receberMensagem = (evento: Event) => {
      const mensagemEvento = (evento as CustomEvent<string>).detail;
      setMensagem(mensagemEvento);
    };
    window.addEventListener("zelocare:tecnicos-mensagem", receberMensagem);
    return () => window.removeEventListener("zelocare:tecnicos-mensagem", receberMensagem);
  }, []);

  const confirmarExclusao = () => {
    if (!confirmando) return;
    excluirTecnico(confirmando.id);
    setTecnicos(listarTecnicos());
    setConfirmando(null);
    setMensagem("Técnico excluído com sucesso");
    setTimeout(() => setMensagem(""), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Técnicos</h2>
          <p className="text-sm text-muted-foreground">Equipe técnica responsável pelos atendimentos.</p>
        </div>
        <Link
          to="/tecnicos/novo"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Novo Técnico
        </Link>
      </div>

      {mensagem && (
        <div className="rounded-lg border border-primary/30 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
          {mensagem}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Nome</th>
              <th className="px-6 py-3 font-medium">Registro</th>
              <th className="px-6 py-3 font-medium">Função</th>
              <th className="px-6 py-3 font-medium">Turno</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Ações</th>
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
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      t.status === "Ativo" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {t.status}
                  </span>
                </td>
                <td className="px-6 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      to="/tecnicos/$tecnicoId/editar"
                      params={{ tecnicoId: t.id }}
                      className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-primary"
                      title="Editar técnico"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmando(t)}
                      className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      title="Excluir técnico"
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
            <h3 className="text-base font-semibold text-foreground">Excluir técnico</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Tem certeza que deseja excluir este profissional?
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">{confirmando.nome}</p>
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
