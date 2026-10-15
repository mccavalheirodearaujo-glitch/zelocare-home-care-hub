import { combinarPorNome } from "@/lib/ordenacao";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  listarPacientes,
  listarPacientesFirestore,
  mascaraData,
  dataNascimentoValida,
  type Paciente,
} from "@/lib/pacientes";
import { listarTecnicos, listarTecnicosFirestore, type Tecnico } from "@/lib/tecnicos";
import {
  atualizarEvolucao,
  atualizarEvolucaoFirestore,
  buscarEvolucao,
  buscarEvolucaoFirestore,
  definirMensagemEvolucoes,
  salvarEvolucaoFirestore,
  type Evolucao,
} from "@/lib/evolucoes";

type Form = Pick<Evolucao, "pacienteId" | "data" | "turno" | "tecnicoId" | "descricao" | "status"> & {
  foto: string;
};

const vazio: Form = {
  pacienteId: "",
  data: "",
  turno: "Manhã",
  tecnicoId: "",
  descricao: "",
  status: "Aberta",
  foto: "",
};

type Erros = Partial<Record<keyof Form, string>>;
const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function EvolutionForm({ evolucaoId }: { evolucaoId?: string }) {
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [form, setForm] = useState<Form>(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [original, setOriginal] = useState<Evolucao | null>(null);
  const [registroLocal, setRegistroLocal] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState("");

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setCarregando(true);
      setErroGeral("");
      try {
        const [pacientesRemotos, tecnicosRemotos] = await Promise.all([
          listarPacientesFirestore(),
          listarTecnicosFirestore(),
        ]);
        if (!ativo) return;
        // Preserva os cadastros legados com prioridade para a nuvem.
        const mapaPacientes = new Map(listarPacientes().map((item) => [item.id, item]));
        pacientesRemotos.forEach((item) => mapaPacientes.set(item.id, item));
        setPacientes(combinarPorNome([], [...mapaPacientes.values()]));

        const mapaTecnicos = new Map(listarTecnicos().map((item) => [item.id, item]));
        tecnicosRemotos.forEach((item) => mapaTecnicos.set(item.id, item));
        setTecnicos(combinarPorNome([], [...mapaTecnicos.values()]));

        if (evolucaoId) {
          const remota = await buscarEvolucaoFirestore(evolucaoId);
          if (!ativo) return;
          const local = remota ? undefined : buscarEvolucao(evolucaoId);
          const encontrada = remota ?? local;
          if (!encontrada) {
            setErroGeral("Evolução não encontrada.");
          } else {
            setRegistroLocal(!remota);
            setOriginal(encontrada);
            setForm({
              pacienteId: encontrada.pacienteId,
              data: encontrada.data,
              turno: encontrada.turno,
              tecnicoId: encontrada.tecnicoId,
              descricao: encontrada.descricao,
              status: encontrada.status,
              foto: encontrada.foto ?? "",
            });
          }
        }
      } catch (erro) {
        console.error("Erro ao carregar dados das evoluções:", erro);
        if (ativo)
          setErroGeral("Não foi possível carregar os dados do Firebase. Verifique a conexão e tente novamente.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    void carregar();
    return () => {
      ativo = false;
    };
  }, [evolucaoId]);

  const atualizar = (campo: keyof Form, valor: string) => {
    setForm((atual) => ({ ...atual, [campo]: valor }) as Form);
    setErros((atuais) => ({ ...atuais, [campo]: undefined }));
    setErroGeral("");
  };

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (salvando || carregando) return;
    const novos: Erros = {};
    if (!form.pacienteId) novos.pacienteId = "Selecione o paciente.";
    if (!form.data) novos.data = "Informe a data do atendimento.";
    else if (!dataNascimentoValida(form.data)) novos.data = "Data inválida. Use DD/MM/AAAA.";
    if (!form.tecnicoId) novos.tecnicoId = "Selecione o técnico responsável.";
    if (!form.descricao.trim()) novos.descricao = "Descreva a evolução.";
    if (Object.keys(novos).length) {
      setErros(novos);
      return;
    }
    const paciente = pacientes.find((item) => item.id === form.pacienteId);
    const tecnico = tecnicos.find((item) => item.id === form.tecnicoId);
    if (!paciente || !tecnico) {
      setErroGeral("Paciente ou técnico não encontrado. Atualize a página e tente novamente.");
      return;
    }

    setSalvando(true);
    setErroGeral("");
    try {
      const dados = {
        ...form,
        paciente: paciente.nome,
        tecnico: tecnico.nome,
      };
      if (evolucaoId && original) {
        const atualizada: Evolucao = { ...dados, id: evolucaoId, criadaEm: original.criadaEm };
        if (registroLocal) {
          // Preserva a edição local sem migração automática.
          atualizarEvolucao(atualizada);
        } else {
          await atualizarEvolucaoFirestore(atualizada);
        }
      } else {
        await salvarEvolucaoFirestore(dados);
      }
      definirMensagemEvolucoes(evolucaoId ? "Evolução atualizada com sucesso" : "Evolução registrada com sucesso");
      void navigate({ to: "/evolucoes" });
    } catch (erro) {
      console.error("Erro ao salvar evolução:", erro);
      setErroGeral(erro instanceof Error ? erro.message : "Não foi possível salvar a evolução no Firebase.");
    } finally {
      setSalvando(false);
    }
  };

  const campo = (nome: keyof Form, label: string, input: React.ReactNode) => (
    <label className="min-w-0 space-y-2 text-sm font-medium text-foreground">
      <span>{label}</span>
      {input}
      {erros[nome] && <span className="block text-xs text-destructive">{erros[nome]}</span>}
    </label>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h2 className="text-xl font-bold text-foreground">{evolucaoId ? "Editar Evolução" : "Nova Evolução"}</h2>
      {carregando && <p className="text-sm text-muted-foreground">Carregando dados...</p>}
      {erroGeral && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {erroGeral}
        </p>
      )}
      <form onSubmit={enviar} className="space-y-6" noValidate>
        <fieldset disabled={carregando || salvando} className="contents">
          <section className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-6 shadow-sm md:grid-cols-2">
            {campo(
              "pacienteId",
              "Paciente",
              <select
                className={inputClass}
                value={form.pacienteId}
                onChange={(e) => atualizar("pacienteId", e.target.value)}
              >
                <option value="">Selecione</option>
                {pacientes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>,
            )}
            {campo(
              "data",
              "Data do atendimento",
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="DD/MM/AAAA"
                value={form.data}
                onChange={(e) => atualizar("data", mascaraData(e.target.value))}
              />,
            )}
            {campo(
              "turno",
              "Turno",
              <select
                className={inputClass}
                value={form.turno}
                onChange={(e) => atualizar("turno", e.target.value as Form["turno"])}
              >
                <option>Manhã</option>
                <option>Tarde</option>
                <option>Noite</option>
              </select>,
            )}
            {campo(
              "tecnicoId",
              "Técnico responsável",
              <select
                className={inputClass}
                value={form.tecnicoId}
                onChange={(e) => atualizar("tecnicoId", e.target.value)}
              >
                <option value="">Selecione</option>
                {tecnicos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>,
            )}
            {campo(
              "status",
              "Status",
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => atualizar("status", e.target.value as Form["status"])}
              >
                <option>Aberta</option>
                <option>Concluída</option>
              </select>,
            )}
            <div className="md:col-span-2">
              {campo(
                "descricao",
                "Descrição da evolução",
                <textarea
                  className={`${inputClass} min-h-36 resize-y`}
                  value={form.descricao}
                  onChange={(e) => atualizar("descricao", e.target.value)}
                />,
              )}
            </div>
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-foreground">Foto</p>
              {form.foto ? (
                <div className="flex flex-col items-start gap-3">
                  <img
                    src={form.foto}
                    alt="Foto anexada à evolução"
                    className="max-h-64 max-w-full rounded-lg border border-border object-contain"
                  />
                  <Button variant="ghost"
                    type="button"
                    onClick={() => atualizar("foto", "")}
                    className="rounded-lg border border-input px-3 py-2 text-sm font-medium hover:bg-muted"
                  >
                    Remover foto
                  </Button>
                </div>
              ) : null}
              <p className="text-sm text-muted-foreground">
                O envio de fotos ficará disponível após configurarmos o armazenamento de imagens no Firebase.
              </p>
            </div>
          </section>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost"
            type="button"
            disabled={salvando}
            onClick={() => navigate({ to: "/evolucoes" })}
            className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            Cancelar
          </Button>
          <Button variant="ghost"
            type="submit"
            disabled={carregando || salvando || Boolean(evolucaoId && !original)}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {salvando ? "Salvando..." : evolucaoId ? "Salvar alterações" : "Salvar"}
          </Button>
        </div>
      </form>
    </div>
  );
}
