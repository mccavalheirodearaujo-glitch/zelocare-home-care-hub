import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { listarPacientes, mascaraData, dataNascimentoValida } from "@/lib/pacientes";
import { listarTecnicos } from "@/lib/tecnicos";
import { atualizarEvolucao, buscarEvolucao, definirMensagemEvolucoes, salvarEvolucao, type Evolucao } from "@/lib/evolucoes";

type Form = Pick<Evolucao, "pacienteId" | "data" | "turno" | "tecnicoId" | "descricao" | "status"> & { foto: string };
const vazio: Form = { pacienteId: "", data: "", turno: "Manhã", tecnicoId: "", descricao: "", status: "Aberta", foto: "" };
type Erros = Partial<Record<keyof Form, string>>;
const inputClass = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function EvolutionForm({ evolucaoId }: { evolucaoId?: string }) {
  const navigate = useNavigate();
  const pacientes = listarPacientes();
  const tecnicos = listarTecnicos();
  const [form, setForm] = useState<Form>(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [original, setOriginal] = useState<Evolucao | null>(null);

  useEffect(() => {
    if (!evolucaoId) return;
    const evolucao = buscarEvolucao(evolucaoId);
    if (!evolucao) return;
    setOriginal(evolucao);
    setForm({ pacienteId: evolucao.pacienteId, data: evolucao.data, turno: evolucao.turno, tecnicoId: evolucao.tecnicoId, descricao: evolucao.descricao, status: evolucao.status, foto: evolucao.foto ?? "" });
  }, [evolucaoId]);

  const atualizar = (campo: keyof Form, valor: string) => {
    setForm((atual) => ({ ...atual, [campo]: valor } as Form));
    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  };

  const enviar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const novos: Erros = {};
    if (!form.pacienteId) novos.pacienteId = "Selecione o paciente.";
    if (!form.data) novos.data = "Informe a data do atendimento.";
    else if (!dataNascimentoValida(form.data)) novos.data = "Data inválida. Use DD/MM/AAAA.";
    if (!form.tecnicoId) novos.tecnicoId = "Selecione o técnico responsável.";
    if (!form.descricao.trim()) novos.descricao = "Descreva a evolução.";
    if (Object.keys(novos).length) return setErros(novos);
    const paciente = pacientes.find((item) => item.id === form.pacienteId);
    const tecnico = tecnicos.find((item) => item.id === form.tecnicoId);
    if (!paciente || !tecnico) return;
    const dados = { ...form, paciente: paciente.nome, tecnico: tecnico.nome };
    if (evolucaoId && original) atualizarEvolucao({ ...dados, id: evolucaoId, criadaEm: original.criadaEm });
    else salvarEvolucao(dados);
    definirMensagemEvolucoes(evolucaoId ? "Evolução atualizada com sucesso" : "Evolução registrada com sucesso");
    void navigate({ to: "/evolucoes" });
  };

  const anexarFoto = (arquivo?: File) => {
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return setErros((atuais) => ({ ...atuais, foto: "Selecione uma imagem válida." }));
    const leitor = new FileReader();
    leitor.onload = () => {
      const imagem = new Image();
      imagem.onload = () => {
        const limite = 1200;
        const escala = Math.min(1, limite / Math.max(imagem.width, imagem.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(imagem.width * escala));
        canvas.height = Math.max(1, Math.round(imagem.height * escala));
        const contexto = canvas.getContext("2d");
        if (!contexto) return;
        contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
        atualizar("foto", canvas.toDataURL("image/jpeg", 0.72));
      };
      imagem.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  };

  const campo = (nome: keyof Form, label: string, input: React.ReactNode) => <label className="space-y-2 text-sm font-medium text-foreground"><span>{label}</span>{input}{erros[nome] && <span className="block text-xs text-destructive">{erros[nome]}</span>}</label>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h2 className="text-xl font-bold text-foreground">{evolucaoId ? "Editar Evolução" : "Nova Evolução"}</h2>
      <form onSubmit={enviar} className="space-y-6" noValidate>
        <section className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-6 shadow-sm md:grid-cols-2">
          {campo("pacienteId", "Paciente", <select className={inputClass} value={form.pacienteId} onChange={(e) => atualizar("pacienteId", e.target.value)}><option value="">Selecione</option>{pacientes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>)}
          {campo("data", "Data do atendimento", <input className={inputClass} inputMode="numeric" placeholder="DD/MM/AAAA" value={form.data} onChange={(e) => atualizar("data", mascaraData(e.target.value))} />)}
          {campo("turno", "Turno", <select className={inputClass} value={form.turno} onChange={(e) => atualizar("turno", e.target.value)}><option>Manhã</option><option>Tarde</option><option>Noite</option></select>)}
          {campo("tecnicoId", "Técnico responsável", <select className={inputClass} value={form.tecnicoId} onChange={(e) => atualizar("tecnicoId", e.target.value)}><option value="">Selecione</option>{tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select>)}
          {campo("status", "Status", <select className={inputClass} value={form.status} onChange={(e) => atualizar("status", e.target.value)}><option>Aberta</option><option>Concluída</option></select>)}
          <div className="md:col-span-2">{campo("descricao", "Descrição da evolução", <textarea className={`${inputClass} min-h-36 resize-y`} value={form.descricao} onChange={(e) => atualizar("descricao", e.target.value)} />)}</div>
          <div className="space-y-3 md:col-span-2">
            <label className="block text-sm font-medium text-foreground" htmlFor="foto-evolucao">Foto</label>
            <input id="foto-evolucao" type="file" accept="image/*" onChange={(e) => anexarFoto(e.target.files?.[0])} className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-2 file:font-medium file:text-accent-foreground" />
            {erros.foto && <span className="block text-xs text-destructive">{erros.foto}</span>}
            {form.foto && <div className="flex flex-col items-start gap-3"><img src={form.foto} alt="Foto anexada à evolução" className="max-h-64 max-w-full rounded-lg border border-border object-contain" /><button type="button" onClick={() => atualizar("foto", "")} className="rounded-lg border border-input px-3 py-2 text-sm font-medium hover:bg-muted">Remover foto</button></div>}
          </div>
        </section>
        <div className="flex justify-end gap-3"><button type="button" onClick={() => navigate({ to: "/evolucoes" })} className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted">Cancelar</button><button type="submit" className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">{evolucaoId ? "Salvar alterações" : "Salvar"}</button></div>
      </form>
    </div>
  );
}