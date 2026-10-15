import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eraser, Search, Unlink, UserPlus, Users, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SignaturePad } from "@/components/SignaturePad";

import {
  atualizarPaciente,
  buscarPaciente,
  definirMensagemPacientes,
  salvarPacienteFirestore,
  atualizarPacienteFirestore,
  buscarPacienteFirestore,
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

import {
  listarTecnicos,
  listarTecnicosDoPaciente,
  vincularTecnicoPaciente,
  desvincularTecnicoPaciente,
  type Tecnico,
} from "@/lib/tecnicos";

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

function Campo({ label, erro, children }: { label: string; erro?: string | undefined; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-2">
      <label className="text-sm font-medium text-foreground">{label}</label>

      {children}

      {erro && <p className="text-xs font-medium text-destructive">{erro}</p>}
    </div>
  );
}

function validar(form: Form): Erros {
  const erros: Erros = {};

  if (!form.nome.trim()) {
    erros.nome = "Informe o nome completo.";
  }

  if (!form.cpf.trim()) {
    erros.cpf = "Informe o CPF.";
  } else if (!cpfValido(form.cpf)) {
    erros.cpf = "CPF deve conter 11 dígitos.";
  }

  if (!form.nascimento) {
    erros.nascimento = "Informe a data de nascimento.";
  } else if (!dataNascimentoValida(form.nascimento)) {
    erros.nascimento = "Data inválida. Use o formato DD/MM/AAAA.";
  }

  if (!form.endereco.trim()) {
    erros.endereco = "Informe o endereço.";
  }

  if (!form.numero.trim()) {
    erros.numero = "Informe o número.";
  }

  if (!form.bairro.trim()) {
    erros.bairro = "Informe o bairro.";
  }

  if (!form.cidade.trim()) {
    erros.cidade = "Informe a cidade.";
  }

  if (!form.uf.trim()) {
    erros.uf = "Informe a UF.";
  } else if (form.uf.trim().length !== 2) {
    erros.uf = "UF deve ter 2 letras.";
  }

  if (!form.cep.trim()) {
    erros.cep = "Informe o CEP.";
  } else if (!cepValido(form.cep)) {
    erros.cep = "CEP deve conter 8 dígitos.";
  }

  if (!form.responsavel.trim()) {
    erros.responsavel = "Informe o responsável.";
  }

  if (!form.telefoneResponsavel.trim()) {
    erros.telefoneResponsavel = "Informe o telefone.";
  } else if (!telefoneValido(form.telefoneResponsavel)) {
    erros.telefoneResponsavel = "Telefone deve estar no formato (00) 00000-0000.";
  }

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

    status:
      paciente.status === "Alta" || paciente.status === "Internado no Hospital"
        ? "Internado"
        : paciente.status === "Atendimento Suspenso"
          ? "Suspenso"
          : paciente.status,

    assinatura: paciente.assinatura ?? "",
  };
}

export function PatientForm({ pacienteId }: { pacienteId?: string }) {
  const navigate = useNavigate();

  const editando = Boolean(pacienteId);

  const [form, setForm] = useState<Form>(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [sucesso, setSucesso] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroFirebase, setErroFirebase] = useState("");
  const [carregado, setCarregado] = useState(!pacienteId);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [pacienteNaNuvem, setPacienteNaNuvem] = useState(false);

  /* =========================
     TÉCNICOS
  ========================= */

  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);

  const [tecnicosOriginais, setTecnicosOriginais] = useState<string[]>([]);

  const [tecnicosSelecionados, setTecnicosSelecionados] = useState<string[]>([]);

  const [mostrandoTecnicos, setMostrandoTecnicos] = useState(false);

  const [buscaTecnico, setBuscaTecnico] = useState("");

  /* =========================
     CARREGAMENTO
  ========================= */

  useEffect(() => {
    let ativo = true;
    setTecnicos(listarTecnicos());

    if (!pacienteId) {
      setCarregado(true);
      return () => {
        ativo = false;
      };
    }

    setCarregado(false);
    setNaoEncontrado(false);
    setErroFirebase("");

    const carregarPaciente = async () => {
      try {
        // Pacientes de demonstração e IDs locais antigos não dependem da nuvem.
        const ehLocal = Boolean(buscarPaciente(pacienteId));
        const ehLegadoLocal = pacienteId.startsWith("p-");
        let paciente: Paciente | undefined;
        let encontradoNaNuvem = false;

        if (ehLocal || ehLegadoLocal) {
          paciente = buscarPaciente(pacienteId);
        } else {
          // Para IDs do Firestore, a nuvem é a fonte principal.
          // Erros de conexão não são tratados como ausência de cadastro.
          paciente = await buscarPacienteFirestore(pacienteId);
          encontradoNaNuvem = Boolean(paciente);
        }
        if (!ativo) return;
        setPacienteNaNuvem(encontradoNaNuvem);
        if (!paciente) {
          setNaoEncontrado(true);
          return;
        }

        setForm(pacienteParaForm(paciente));
        const idsVinculados = listarTecnicosDoPaciente(pacienteId);
        setTecnicosOriginais(idsVinculados);
        setTecnicosSelecionados(idsVinculados);
      } catch (erro) {
        if (!ativo) return;
        console.error("Erro ao carregar paciente:", erro);
        setErroFirebase("Não foi possível carregar o paciente. Tente novamente.");
      } finally {
        if (ativo) setCarregado(true);
      }
    };

    void carregarPaciente();
    return () => {
      ativo = false;
    };
  }, [pacienteId]);

  /* =========================
     FORMULÁRIO
  ========================= */

  const atualizar = (campo: keyof Form, valor: string) => {
    setForm((atual) => ({
      ...atual,
      [campo]: valor,
    }));

    setErros((atual) => ({
      ...atual,
      [campo]: undefined,
    }));
  };

  const set = (campo: keyof Form) => (evento: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    atualizar(campo, evento.target.value);

  /* =========================
     VÍNCULOS NA TELA
  ========================= */

  const tecnicosVinculados = useMemo(() => {
    return tecnicos.filter((tecnico) => tecnicosSelecionados.includes(tecnico.id));
  }, [tecnicos, tecnicosSelecionados]);

  const tecnicosDisponiveis = useMemo(() => {
    const termo = buscaTecnico.toLowerCase().trim();

    return tecnicos.filter((tecnico) => {
      const jaVinculado = tecnicosSelecionados.includes(tecnico.id);

      if (jaVinculado) {
        return false;
      }

      if (!termo) {
        return true;
      }

      return (
        tecnico.nome.toLowerCase().includes(termo) ||
        tecnico.cpf.toLowerCase().includes(termo) ||
        tecnico.coren.toLowerCase().includes(termo)
      );
    });
  }, [tecnicos, tecnicosSelecionados, buscaTecnico]);

  const selecionarTecnico = (tecnicoId: string) => {
    setTecnicosSelecionados((atuais) => {
      if (atuais.includes(tecnicoId)) {
        return atuais;
      }

      return [...atuais, tecnicoId];
    });

    setBuscaTecnico("");
  };

  const removerTecnico = (tecnicoId: string) => {
    setTecnicosSelecionados((atuais) => atuais.filter((id) => id !== tecnicoId));
  };

  /* =========================
     SALVAR VÍNCULOS
  ========================= */

  const salvarVinculos = (idPaciente: string) => {
    const adicionados = tecnicosSelecionados.filter((id) => !tecnicosOriginais.includes(id));

    const removidos = tecnicosOriginais.filter((id) => !tecnicosSelecionados.includes(id));

    adicionados.forEach((tecnicoId) => {
      vincularTecnicoPaciente(tecnicoId, idPaciente);
    });

    removidos.forEach((tecnicoId) => {
      desvincularTecnicoPaciente(tecnicoId, idPaciente);
    });
  };

  /* =========================
     SALVAR FORMULÁRIO
  ========================= */

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (salvando) return;

    setErroFirebase("");
    const novosErros = validar(form);
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    setSalvando(true);
    try {
      if (pacienteId) {
        const pacienteAtualizado: Paciente = { ...form, id: pacienteId };

        if (pacienteNaNuvem) {
          // Aguarda a confirmação do Firestore antes de atualizar a cópia local.
          await atualizarPacienteFirestore(pacienteAtualizado);
        }
        atualizarPaciente(pacienteAtualizado);
        salvarVinculos(pacienteId);
        definirMensagemPacientes("Paciente atualizado com sucesso");
        await navigate({ to: "/pacientes" });
        return;
      }

      // Só confirma o cadastro depois da gravação no Firestore.
      const novo = await salvarPacienteFirestore({ ...form });
      // Cópia local temporária para preservar o comportamento das outras telas.
      atualizarPaciente(novo);
      setSucesso(true);
      definirMensagemPacientes("Paciente cadastrado com sucesso");
      await navigate({ to: "/pacientes" });
    } catch (erro) {
      console.error("Erro ao salvar paciente:", erro);
      setErroFirebase("Não foi possível concluir o salvamento. Verifique sua conexão e tente novamente.");
    } finally {
      setSalvando(false);
    }
  };

  /* =========================
     CANCELAR
  ========================= */

  const cancelar = () => {
    void navigate({
      to: "/pacientes",
    });
  };

  if (!carregado) {
    return null;
  }

  if (editando && erroFirebase && !naoEncontrado) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p role="alert" className="text-sm text-destructive">
          {erroFirebase}
        </p>
        <Button variant="ghost"
          type="button"
          onClick={() => void navigate({ to: "/pacientes" })}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Voltar para Pacientes
        </Button>
      </div>
    );
  }

  if (naoEncontrado) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <h2 className="text-xl font-bold text-foreground">Paciente não encontrado</h2>

        <Button variant="ghost"
          type="button"
          onClick={() =>
            void navigate({
              to: "/pacientes",
            })
          }
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Voltar para Pacientes
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* TÍTULO */}

      <div>
        <h2 className="text-xl font-bold text-foreground">{editando ? "Editar Paciente" : "Cadastro de Paciente"}</h2>

        <p className="text-sm text-muted-foreground">
          {editando
            ? "Atualize os dados do paciente e do atendimento."
            : "Preencha os dados do paciente e do atendimento."}
        </p>
      </div>

      <form onSubmit={enviar} noValidate className="space-y-6">
        {/* DADOS PESSOAIS */}

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Dados Pessoais</h3>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <Campo label="Nome Completo" erro={erros.nome}>
                <input
                  className={inputClass}
                  value={form.nome}
                  onChange={set("nome")}
                  placeholder="Nome completo do paciente"
                />
              </Campo>
            </div>

            <Campo label="CPF" erro={erros.cpf}>
              <input
                className={inputClass}
                value={form.cpf}
                onChange={(evento) => atualizar("cpf", mascaraCPF(evento.target.value))}
                inputMode="numeric"
                placeholder="000.000.000-00"
              />
            </Campo>

            <Campo label="Data de Nascimento" erro={erros.nascimento}>
              <input
                className={inputClass}
                value={form.nascimento}
                onChange={(evento) => atualizar("nascimento", mascaraData(evento.target.value))}
                inputMode="numeric"
                placeholder="DD/MM/AAAA"
              />
            </Campo>

            <div className="md:col-span-2">
              <Campo label="Endereço" erro={erros.endereco}>
                <input
                  className={inputClass}
                  value={form.endereco}
                  onChange={set("endereco")}
                  placeholder="Rua, avenida..."
                />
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
                <input
                  className={inputClass}
                  value={form.uf}
                  onChange={(evento) =>
                    atualizar(
                      "uf",
                      evento.target.value
                        .replace(/[^a-zA-Z]/g, "")
                        .toUpperCase()
                        .slice(0, 2),
                    )
                  }
                  placeholder="RS"
                />
              </Campo>

              <Campo label="CEP" erro={erros.cep}>
                <input
                  className={inputClass}
                  value={form.cep}
                  onChange={(evento) => atualizar("cep", mascaraCEP(evento.target.value))}
                  inputMode="numeric"
                  placeholder="00000-000"
                />
              </Campo>
            </div>
          </div>
        </section>

        {/* ATENDIMENTO */}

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
              <input
                className={inputClass}
                value={form.responsavel}
                onChange={set("responsavel")}
                placeholder="Nome do responsável"
              />
            </Campo>

            <Campo label="Telefone do Responsável" erro={erros.telefoneResponsavel}>
              <input
                className={inputClass}
                value={form.telefoneResponsavel}
                onChange={(evento) => atualizar("telefoneResponsavel", mascaraTelefone(evento.target.value))}
                inputMode="numeric"
                placeholder="(00) 00000-0000"
              />
            </Campo>

            <div className="md:col-span-2">
              <Campo label="Assinatura do Responsável">
                <SignaturePad value={form.assinatura} onChange={(valor) => atualizar("assinatura", valor)} />
              </Campo>

              <p className="mt-2 text-xs text-muted-foreground">A assinatura é opcional.</p>
            </div>
          </div>
        </section>

        {/* TÉCNICOS VINCULADOS */}

        {editando && (
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-foreground">Técnicos vinculados</h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  Selecione os técnicos responsáveis pelo atendimento deste paciente.
                </p>
              </div>

              <Button variant="ghost"
                type="button"
                onClick={() => setMostrandoTecnicos(!mostrandoTecnicos)}
                className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-card px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-accent"
              >
                <UserPlus className="h-4 w-4" />
                Vincular técnico
              </Button>
            </div>

            {tecnicosVinculados.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-border">
                {tecnicosVinculados.map((tecnico) => (
                  <div
                    key={tecnico.id}
                    className="flex items-center justify-between gap-4 border-b border-border px-4 py-3.5 last:border-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                        <Users className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">Téc. Enfermagem {tecnico.nome}</p>

                        <p className="mt-0.5 text-xs text-muted-foreground">{tecnico.coren || "COREN não informado"}</p>
                      </div>
                    </div>

                    <Button variant="ghost"
                      type="button"
                      onClick={() => removerTecnico(tecnico.id)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Unlink className="h-4 w-4" />
                      Desvincular
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border px-5 py-7 text-center">
                <Users className="mx-auto mb-2 h-6 w-6 text-muted-foreground/60" />

                <p className="text-sm font-medium text-foreground">Nenhum técnico vinculado</p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Clique em “Vincular técnico” para selecionar um profissional.
                </p>
              </div>
            )}

            {mostrandoTecnicos && (
              <div className="mt-4 rounded-xl border border-border bg-muted/20 p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Selecionar técnico</p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      A alteração será confirmada somente quando você salvar o paciente.
                    </p>
                  </div>

                  <Button variant="ghost"
                    type="button"
                    onClick={() => {
                      setMostrandoTecnicos(false);
                      setBuscaTecnico("");
                    }}
                    className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    aria-label="Fechar seleção"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    type="search"
                    value={buscaTecnico}
                    onChange={(evento) => setBuscaTecnico(evento.target.value)}
                    placeholder="Buscar por nome, CPF ou COREN"
                    className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {tecnicosDisponiveis.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-card">
                    {tecnicosDisponiveis.map((tecnico) => (
                      <div
                        key={tecnico.id}
                        className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            Téc. Enfermagem {tecnico.nome}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {tecnico.coren || "COREN não informado"}
                            {tecnico.cpf ? ` • CPF ${tecnico.cpf}` : ""}
                          </p>
                        </div>

                        <Button variant="ghost"
                          type="button"
                          onClick={() => selecionarTecnico(tecnico.id)}
                          className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                        >
                          Vincular
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center">
                    <p className="text-sm font-medium text-foreground">Nenhum técnico disponível</p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Todos já foram selecionados ou nenhum corresponde à busca.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {erroFirebase && (
          <div role="alert" className="rounded-lg border border-destructive/30 px-4 py-3 text-sm text-destructive">
            {erroFirebase}
          </div>
        )}

        {sucesso && (
          <div className="rounded-lg border border-primary/30 bg-accent px-4 py-3 text-sm font-medium text-accent-foreground">
            Paciente cadastrado com sucesso
          </div>
        )}

        {/* BOTÕES */}

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost"
            type="button"
            onClick={cancelar}
            disabled={salvando}
            className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            Cancelar
          </Button>

          {!editando && (
            <Button variant="ghost"
              type="button"
              disabled={salvando}
              onClick={() => {
                setForm(vazio);
                setErros({});
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
            >
              <Eraser className="h-4 w-4" />
              Limpar
            </Button>
          )}

          <Button variant="ghost"
            type="submit"
            disabled={salvando}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {salvando ? "Salvando..." : editando ? "Salvar alterações" : "Salvar"}
          </Button>
        </div>
      </form>
    </div>
  );
}
