import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eraser, PenLine } from "lucide-react";

export const Route = createFileRoute("/_dashboard/pacientes/novo")({
  head: () => ({
    meta: [
      { title: "Novo Paciente — ZeloCare" },
      { name: "description", content: "Cadastro de paciente para atendimento de Home Care." },
      { property: "og:title", content: "Novo Paciente — ZeloCare" },
      { property: "og:description", content: "Cadastro de paciente para atendimento de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NovoPacientePage,
});

const vazio = {
  nome: "",
  cpf: "",
  nascimento: "",
  endereco: "",
  numero: "",
  bairro: "",
  cidade: "",
  uf: "",
  cep: "",
  tipoAtendimento: "Particular",
  responsavel: "",
  telefoneResponsavel: "",
  status: "Ativo",
};

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}

function NovoPacientePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(vazio);
  const [sucesso, setSucesso] = useState(false);

  const set = (campo: keyof typeof vazio) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Cadastro de Paciente</h2>
        <p className="text-sm text-muted-foreground">Preencha os dados do paciente e do atendimento.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSucesso(true);
          setTimeout(() => navigate({ to: "/pacientes" }), 1500);
        }}
        className="space-y-6"
      >
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Dados Pessoais</h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <Campo label="Nome Completo">
                <input className={inputClass} value={form.nome} onChange={set("nome")} placeholder="Nome completo do paciente" />
              </Campo>
            </div>
            <Campo label="CPF">
              <input className={inputClass} value={form.cpf} onChange={set("cpf")} placeholder="000.000.000-00" />
            </Campo>
            <Campo label="Data de Nascimento">
              <input type="date" className={inputClass} value={form.nascimento} onChange={set("nascimento")} />
            </Campo>
            <div className="md:col-span-2">
              <Campo label="Endereço">
                <input className={inputClass} value={form.endereco} onChange={set("endereco")} placeholder="Rua, avenida..." />
              </Campo>
            </div>
            <Campo label="Número">
              <input className={inputClass} value={form.numero} onChange={set("numero")} placeholder="Nº" />
            </Campo>
            <Campo label="Bairro">
              <input className={inputClass} value={form.bairro} onChange={set("bairro")} placeholder="Bairro" />
            </Campo>
            <Campo label="Cidade">
              <input className={inputClass} value={form.cidade} onChange={set("cidade")} placeholder="Cidade" />
            </Campo>
            <div className="grid grid-cols-2 gap-5">
              <Campo label="UF">
                <input className={inputClass} value={form.uf} onChange={set("uf")} placeholder="CE" maxLength={2} />
              </Campo>
              <Campo label="CEP">
                <input className={inputClass} value={form.cep} onChange={set("cep")} placeholder="00000-000" />
              </Campo>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Dados do Atendimento</h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Campo label="Tipo de Atendimento">
              <select className={inputClass} value={form.tipoAtendimento} onChange={set("tipoAtendimento")}>
                <option>Particular</option>
                <option>Processo Judicial</option>
              </select>
            </Campo>
            <Campo label="Status do Paciente">
              <select className={inputClass} value={form.status} onChange={set("status")}>
                <option>Ativo</option>
                <option>Alta</option>
                <option>Óbito</option>
                <option>Atendimento Suspenso</option>
              </select>
            </Campo>
            <Campo label="Responsável/Familiar">
              <input className={inputClass} value={form.responsavel} onChange={set("responsavel")} placeholder="Nome do responsável" />
            </Campo>
            <Campo label="Telefone do Responsável">
              <input className={inputClass} value={form.telefoneResponsavel} onChange={set("telefoneResponsavel")} placeholder="(00) 00000-0000" />
            </Campo>
            <div className="md:col-span-2">
              <Campo label="Assinatura do Responsável">
                <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input bg-muted/40 text-muted-foreground">
                  <PenLine className="h-6 w-6" />
                  <p className="text-sm">Área para assinatura do responsável</p>
                </div>
              </Campo>
            </div>
          </div>
        </section>

        {sucesso && (
          <div className="rounded-lg border border-primary/30 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
            Paciente cadastrado com sucesso
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate({ to: "/pacientes" })}
            className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => setForm(vazio)}
            className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            <Eraser className="h-4 w-4" />
            Limpar
          </button>
          <button
            type="submit"
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
