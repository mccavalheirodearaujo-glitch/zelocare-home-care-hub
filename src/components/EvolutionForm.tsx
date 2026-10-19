
import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { listarVinculosFirestore, type Vinculo } from "@/lib/vinculos";
import { useNavigate } from "@tanstack/react-router";
import {
  listarPacientesFirestore,
  mascaraData,
  dataNascimentoValida,
  type Paciente,
} from "@/lib/pacientes";
import { listarTecnicosFirestore, type Tecnico } from "@/lib/tecnicos";
import {
  atualizarEvolucaoFirestore,
  buscarEvolucaoFirestore,
  definirMensagemEvolucoes,
  salvarEvolucaoFirestore,
  type Evolucao,
} from "@/lib/evolucoes";

type Form = Pick<Evolucao, "pacienteId" | "data" | "turno" | "tecnicoId" | "descricao" | "status">;

const vazio: Form = {
  pacienteId: "",
  data: "",
  turno: "Manhã",
  tecnicoId: "",
  descricao: "",
  status: "Aberta",
};

type Erros = Partial<Record<keyof Form, string>>;
const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function EvolutionForm({ evolucaoId, pacienteInicial }: { evolucaoId?: string; pacienteInicial?: string | undefined }) {
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [vinculos, setVinculos] = useState<Vinculo[]>([]);
  const [form, setForm] = useState<Form>(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [original, setOriginal] = useState<Evolucao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState("");

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setCarregando(true);
      setErroGeral("");
      try {
        const [pacientesRemotos, tecnicosRemotos, vinculosRemotos] = await Promise.all([
          listarPacientesFirestore(),
          listarTecnicosFirestore(),
          listarVinculosFirestore(),
        ]);
        if (!ativo) return;
        setPacientes(pacientesRemotos);
        setTecnicos(tecnicosRemotos);
        setVinculos(vinculosRemotos);
        if (!evolucaoId && pacienteInicial && pacientesRemotos.some((p) => p.id === pacienteInicial)) {
          setForm((atual) => ({ ...atual, pacienteId: pacienteInicial }));
        }

        if (evolucaoId) {
          const remota = await buscarEvolucaoFirestore(evolucaoId);
          if (!ativo) return;
          const encontrada = remota;
          if (!encontrada) {
            setErroGeral("Evolução não encontrada.");
          } else {
            setOriginal(encontrada);
            setForm({
              pacienteId: encontrada.pacienteId,
              data: encontrada.data,
              turno: encontrada.turno,
              tecnicoId: encontrada.tecnicoId,
              descricao: encontrada.descricao,
              status: encontrada.status,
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
  }, [evolucaoId, pacienteInicial]);

  const tecnicosDoPaciente = useMemo(() => {
    const ids = new Set(vinculos.filter((v) => v.pacienteId === form.pacienteId).map((v) => v.tecnicoId));
    return tecnicos.filter((t) => ids.has(t.id));
  }, [vinculos, tecnicos, form.pacienteId]);

  const atualizar = (campo: keyof Form, valor: string) => {
    setForm((atual) =>
      campo === "pacienteId" && atual.pacienteId !== valor
        ? { ...atual, pacienteId: valor, tecnicoId: "" }
        : ({ ...atual, [campo]: valor } as Form),
    );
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
    else if (!tecnicosDoPaciente.some((t) => t.id === form.tecnicoId)) novos.tecnicoId = "Este técnico não está vinculado ao paciente.";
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
        await atualizarEvolucaoFirestore(atualizada);
      } else {
        await salvarEvolucaoFirestore(dados);
      }
      definirMensagemEvolucoes(evolucaoId ? "Evolução atualizada com sucesso" : "Evolução registrada com sucesso");
      void navigate({ to: "/evolucoes" });
    } catch (erro) {
      console.error("Erro ao salvar evolução:", erro);
      setErroGeral("Não foi possível salvar a evolução no Firebase. Verifique sua conexão e tente novamente.");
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
              <>
                <select
                  className={inputClass}
                  value={form.tecnicoId}
                  disabled={!form.pacienteId || tecnicosDoPaciente.length === 0}
                  onChange={(e) => atualizar("tecnicoId", e.target.value)}
                >
                  <option value="">{form.pacienteId ? "Selecione" : "Selecione primeiro o paciente"}</option>
                  {tecnicosDoPaciente.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                    </option>
                  ))}
                </select>
                {form.pacienteId && !carregando && tecnicosDoPaciente.length === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">Nenhum técnico vinculado a este paciente.</p>
                )}
              </>,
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
