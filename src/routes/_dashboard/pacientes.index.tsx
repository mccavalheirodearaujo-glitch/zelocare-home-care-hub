import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  listarPacientes,
  pacientesFicticios,
  excluirPaciente,
  consumirMensagemPacientes,
  type Paciente,
} from "@/lib/pacientes";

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
  const [confirmando, setConfirmando] = useState<Paciente | null>(null);
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    setPacientes(listarPacientes());
    setMensagem(consumirMensagemPacientes());
    const receberMensagem = (evento: Event) => {
      const mensagemEvento = (evento as CustomEvent<string>).detail;
      setMensagem(mensagemEvento);
    };
    window.addEventListener("zelocare:pacientes-mensagem", receberMensagem);
    return () => window.removeEventListener("zelocare:pacientes-mensagem", receberMensagem);
  }, []);

  const confirmarExclusao = () => {
    if (!confirmando) return;
    excluirPaciente(confirmando.id);
    setPacientes(listarPacientes());
    setConfirmando(null);
    setMensagem("Paciente excluído com sucesso");
    setTimeout(() => setMensagem(""), 3000);
  };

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

      {mensagem && (
        <div className="rounded-lg border border-primary/30 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
          {mensagem}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="w-[18%] px-2 py-3 font-medium">Nome</th>
              <th className="w-[17%] whitespace-nowrap px-3 py-3 font-medium">CPF</th>
              <th className="w-[14%] px-2 py-3 font-medium">Nascimento</th>
              <th className="w-[13%] px-2 py-3 font-medium">Cidade</th>
              <th className="w-[17%] px-2 py-3 font-medium">Tipo de Atendimento</th>
              <th className="w-[10%] px-2 py-3 font-medium">Status</th>
              <th className="w-[11%] px-2 py-3 font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {pacientes.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="break-words px-2 py-3 font-medium text-foreground">{p.nome}</td>
                <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{p.cpf}</td>
                <td className="whitespace-nowrap px-2 py-3 text-muted-foreground">{p.nascimento}</td>
                <td className="break-words px-2 py-3 text-muted-foreground">{p.cidade}</td>
                <td className="break-words px-2 py-3 text-muted-foreground">{p.tipoAtendimento}</td>
                <td className="px-2 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      p.status === "Ativo"
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-0.5">
                    <Link
                      to="/pacientes/$pacienteId/editar"
                      params={{ pacienteId: p.id }}
                      aria-label={`Editar ${p.nome}`}
                      title="Editar paciente"
                      className="inline-flex items-center justify-center rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmando(p)}
                      aria-label={`Excluir ${p.nome}`}
                      title="Excluir paciente"
                      className="inline-flex items-center justify-center rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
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
            <h3 className="text-base font-semibold text-foreground">Excluir paciente</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Tem certeza que deseja excluir este paciente?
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
