import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eraser } from "lucide-react";
import { SignaturePad } from "@/components/SignaturePad";
import {
  atualizarPaciente,
  buscarPaciente,
  definirMensagemPacientes,
  salvarPaciente,
  mascaraCPF,
  mascaraCEP,
  mascaraTelefone,
  mascaraData,
  cpfValido,
  cepValido,
  telefoneValido,
  dataNascimentoValida,
  type Paciente,
} from "@/lib/pacientes";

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
  assinatura: "",
};

type Form = typeof vazio;
type Erros = Partial<Record<keyof Form, string>>;

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

function Campo({
  label,
  erro,
  children,
}: {
  label: string;
  erro?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
      {erro && <p className="text-xs font-medium text-destructive">{erro}</p>}
    </div>
  );
}

function validar(form: Form): Erros {
  const erros: Erros = {};
  if (!form.nome.trim()) erros.nome = "Informe o nome completo.";
  if (!form.cpf.trim()) erros.cpf = "Informe o CPF.";
  else if (!cpfValido(form.cpf)) erros.cpf = "CPF deve conter 11 dígitos.";
  if (!form.nascimento) erros.nascimento = "Informe a data de nascimento.";
  else if (!dataNascimentoValida(form.nascimento))
    erros.nascimento = "Data inválida. Use o formato DD/MM/AAAA.";
  if (!form.endereco.trim()) erros.endereco = "Informe o endereço.";
  if (!form.numero.trim()) erros.numero = "Informe o número.";
  if (!form.bairro.trim()) erros.bairro = "Informe o bairro.";
  if (!form.cidade.trim()) erros.cidade = "Informe a cidade.";
  if (!form.uf.trim()) erros.uf = "Informe a UF.";
  else if (form.uf.trim().length !== 2) erros.uf = "UF deve ter 2 letras.";
  if (!form.cep.trim()) erros.cep = "Informe o CEP.";
  else if (!cepValido(form.cep)) erros.cep = "CEP deve conter 8 dígitos.";
  if (!form.responsavel.trim()) erros.responsavel = "Informe o responsável.";
  if (!form.telefoneResponsavel.trim()) erros.telefoneResponsavel = "Informe o telefone.";
  else if (!telefoneValido(form.telefoneResponsavel))
    erros.telefoneResponsavel = "Telefone deve estar no formato (00) 00000-0000.";
  if (!form.assinatura) erros.assinatura = "A assinatura do responsável é obrigatória.";
  return erros;
}

function pacienteParaForm(paciente: Paciente): Form {
  return {
    nome: paciente.nome,
    cpf: paciente.cpf,
    nascimento: paciente.nascimento,
    endereco: paciente.endereco,
    numero: paciente.numero,
    bairro: paciente.bairro,
    cidade: paciente.cidade,
    uf: paciente.uf,
    cep: paciente.cep,
    tipoAtendimento: paciente.tipoAtendimento,
    responsavel: paciente.responsavel,
    telefoneResponsavel: paciente.telefoneResponsavel,
    status: paciente.status === "Alta" || paciente.status === "Internado no Hospital"
      ? "Internado"
      : paciente.status === "Atendimento Suspenso" ? "Suspenso" : paciente.status,
    assinatura: paciente.assinatura ?? "",
  };
}

export function PatientForm({ pacienteId }: { pacienteId?: string }) {
  const navigate = useNavigate();
  const editando = Boolean(pacienteId);
  const [form, setForm] = useState<Form>(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [sucesso, setSucesso] = useState(false);
  const [carregado, setCarregado] = useState(!pacienteId);
  const [naoEncontrado, setNaoEncontrado] = useState(false);

  useEffect(() => {
    if (!pacienteId) return;
    const paciente = buscarPaciente(pacienteId);
    if (!paciente) {
      setNaoEncontrado(true);
      setCarregado(true);
      return;
    }
    setForm(pacienteParaForm(paciente));
    setCarregado(true);
  }, [pacienteId]);

  const atualizar = (campo: keyof Form, valor: string) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: undefined }));
  };

  const set =
    (campo: keyof Form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      atualizar(campo, e.target.value);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const novosErros = validar(form);
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    if (pacienteId) {
      atualizarPaciente({ ...form, id: pacienteId });
      void navigate({ to: "/pacientes" }).then(() => {
        definirMensagemPacientes("Paciente atualizado com sucesso");
      });
      return;
    }

    salvarPaciente({ ...form });
    setSucesso(true);
    setTimeout(() => navigate({ to: "/pacientes" }), 1200);
  };

  if (!carregado) return null;

  if (naoEncontrado) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <h2 className="text-xl font-bold text-foreground">Paciente não encontrado</h2>
        <button
          type="button"
          onClick={() => navigate({ to: "/pacientes" })}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Voltar para Pacientes
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">
          {editando ? "Editar Paciente" : "Cadastro de Paciente"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {editando ? "Atualize os dados do paciente e do atendimento." : "Preencha os dados do paciente e do atendimento."}
        </p>
      </div>

      <form onSubmit={enviar} noValidate className="space-y-6">
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Dados Pessoais</h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <Campo label="Nome Completo" erro={erros.nome}>
                <input className={inputClass} value={form.nome} onChange={set("nome")} placeholder="Nome completo do paciente" />
              </Campo>
            </div>
            <Campo label="CPF" erro={erros.cpf}>
              <input className={inputClass} value={form.cpf} onChange={(e) => atualizar("cpf", mascaraCPF(e.target.value))} inputMode="numeric" placeholder="000.000.000-00" />
            </Campo>
            <Campo label="Data de Nascimento" erro={erros.nascimento}>
              <input className={inputClass} value={form.nascimento} onChange={(e) => atualizar("nascimento", mascaraData(e.target.value))} inputMode="numeric" placeholder="DD/MM/AAAA" />
            </Campo>
            <div className="md:col-span-2">
              <Campo label="Endereço" erro={erros.endereco}>
                <input className={inputClass} value={form.endereco} onChange={set("endereco")} placeholder="Rua, avenida..." />
              </Campo>
            </div>
            <Campo label="Número" erro={erros.numero}>
              <input className={inputClass} value={form.numero} onChange={set("numero")} placeholder="Nº" />
            </Campo>
            <Campo label="Bairro" erro={erros.bairro}>
              <input className={inputClass} value={form.bairro} onChange={set("bairro")} placeholder="Bairro" />
            </Campo>
            <Campo label="Cidade" erro={erros.cidade}>
              <input className={inputClass} value={form.cidade} onChange={set("cidade")} placeholder="Cidade" />
            </Campo>
            <div className="grid grid-cols-2 gap-5">
              <Campo label="UF" erro={erros.uf}>
                <input className={inputClass} value={form.uf} onChange={(e) => atualizar("uf", e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 2))} placeholder="CE" />
              </Campo>
              <Campo label="CEP" erro={erros.cep}>
                <input className={inputClass} value={form.cep} onChange={(e) => atualizar("cep", mascaraCEP(e.target.value))} inputMode="numeric" placeholder="00000-000" />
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
                 <option>Internado</option>
                <option>Óbito</option>
                 <option>Suspenso</option>
              </select>
            </Campo>
            <Campo label="Responsável/Familiar" erro={erros.responsavel}>
              <input className={inputClass} value={form.responsavel} onChange={set("responsavel")} placeholder="Nome do responsável" />
            </Campo>
            <Campo label="Telefone do Responsável" erro={erros.telefoneResponsavel}>
              <input className={inputClass} value={form.telefoneResponsavel} onChange={(e) => atualizar("telefoneResponsavel", mascaraTelefone(e.target.value))} inputMode="numeric" placeholder="(00) 00000-0000" />
            </Campo>
            <div className="md:col-span-2">
              <Campo label="Assinatura do Responsável" erro={erros.assinatura}>
                <SignaturePad value={form.assinatura} onChange={(v) => atualizar("assinatura", v)} />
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
          <button type="button" onClick={() => navigate({ to: "/pacientes" })} className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted">
            Cancelar
          </button>
          <button type="button" onClick={() => { setForm(vazio); setErros({}); }} className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted">
            <Eraser className="h-4 w-4" />
            Limpar
          </button>
          <button type="submit" className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
            {editando ? "Salvar alterações" : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}
