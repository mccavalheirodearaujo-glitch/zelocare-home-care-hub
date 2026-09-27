import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { dataNascimentoValida, mascaraData } from "@/lib/pacientes";
import {
  atualizarTecnico,
  buscarTecnico,
  definirMensagemTecnicos,
  salvarTecnico,
  type Tecnico,
} from "@/lib/tecnicos";

const vazio: Omit<Tecnico, "id"> = { nome: "", nascimento: "", usuario: "", senha: "" };
type Erros = Partial<Record<keyof typeof vazio, string>>;
const inputClass = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function TechnicianForm({ tecnicoId }: { tecnicoId?: string }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [naoEncontrado, setNaoEncontrado] = useState(false);

  useEffect(() => {
    if (!tecnicoId) return;
    const tecnico = buscarTecnico(tecnicoId);
    if (!tecnico) return setNaoEncontrado(true);
    const { id: _id, ...dados } = tecnico;
    setForm(dados);
  }, [tecnicoId]);

  const atualizar = (campo: keyof typeof vazio, valor: string) => {
    setForm((atual) => ({ ...atual, [campo]: valor }));
    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  };

  const enviar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const novos: Erros = {};
    if (!form.nome.trim()) novos.nome = "Informe o nome completo.";
    if (!form.nascimento.trim()) novos.nascimento = "Informe a data de nascimento.";
    else if (!dataNascimentoValida(form.nascimento)) novos.nascimento = "Data inválida. Use DD/MM/AAAA.";
    if (!form.usuario.trim()) novos.usuario = "Informe o usuário.";
    if (!form.senha.trim()) novos.senha = "Informe a senha.";
    if (Object.keys(novos).length) return setErros(novos);

    if (tecnicoId) atualizarTecnico({ ...form, id: tecnicoId });
    else salvarTecnico(form);
    definirMensagemTecnicos(tecnicoId ? "Técnico atualizado com sucesso" : "Técnico cadastrado com sucesso");
    void navigate({ to: "/tecnicos" });
  };

  if (naoEncontrado) return <div className="text-sm text-muted-foreground">Técnico não encontrado.</div>;

  const campo = (nome: keyof typeof vazio, label: string, input: React.ReactNode) => (
    <label className="space-y-2 text-sm font-medium text-foreground">
      <span>{label}</span>{input}{erros[nome] && <span className="block text-xs text-destructive">{erros[nome]}</span>}
    </label>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h2 className="text-xl font-bold text-foreground">{tecnicoId ? "Editar Técnico" : "Cadastro de Técnico"}</h2>
      <form onSubmit={enviar} className="space-y-6" noValidate>
        <section className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-6 shadow-sm md:grid-cols-2">
          {campo("nome", "Nome completo", <input className={inputClass} value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} />)}
          {campo("nascimento", "Data de nascimento", <input className={inputClass} inputMode="numeric" placeholder="DD/MM/AAAA" value={form.nascimento} onChange={(e) => atualizar("nascimento", mascaraData(e.target.value))} />)}
          {campo("usuario", "Usuário", <input className={inputClass} autoComplete="username" value={form.usuario} onChange={(e) => atualizar("usuario", e.target.value)} />)}
          {campo("senha", "Senha", <input className={inputClass} type="password" autoComplete="new-password" value={form.senha} onChange={(e) => atualizar("senha", e.target.value)} />)}
        </section>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate({ to: "/tecnicos" })} className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted">Cancelar</button>
          <button type="submit" className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">{tecnicoId ? "Salvar alterações" : "Salvar"}</button>
        </div>
      </form>
    </div>
  );
}