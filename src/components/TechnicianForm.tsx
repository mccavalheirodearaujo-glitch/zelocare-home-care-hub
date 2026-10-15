import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Users, UserPlus, X } from "lucide-react";

import { dataNascimentoValida, mascaraData, listarPacientes, type Paciente } from "@/lib/pacientes";

import {
  atualizarTecnico,
  atualizarTecnicoFirestore,
  buscarTecnico,
  buscarTecnicoFirestore,
  definirMensagemTecnicos,
  salvarTecnicoFirestore,
  listarPacientesDoTecnico,
  vincularTecnicoPaciente,
  desvincularTecnicoPaciente,
  type Tecnico,
} from "@/lib/tecnicos";

const vazio: Omit<Tecnico, "id"> = {
  nome: "",
  nascimento: "",
  cpf: "",
  celular: "",
  coren: "",

  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",

  usuario: "",
  senha: "",
};

type Erros = Partial<Record<keyof typeof vazio, string | undefined>>;

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

/* =========================
   FUNÇÕES DE FORMATAÇÃO
========================= */

function somenteNumeros(valor: string) {
  return valor.replace(/\D/g, "");
}

function mascaraCPF(valor: string) {
  const numeros = somenteNumeros(valor).slice(0, 11);

  return numeros
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

function mascaraCelular(valor: string) {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (numeros.length <= 2) {
    return numeros;
  }

  if (numeros.length <= 6) {
    return numeros.replace(/^(\d{2})(\d+)/, "($1) $2");
  }

  if (numeros.length <= 10) {
    return numeros.replace(/^(\d{2})(\d{4})(\d+)/, "($1) $2-$3");
  }

  return numeros.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
}

function mascaraCEP(valor: string) {
  const numeros = somenteNumeros(valor).slice(0, 8);

  return numeros.replace(/^(\d{5})(\d+)/, "$1-$2");
}

function formatarEstado(valor: string) {
  return valor
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 2);
}

function gerarUsuario(nome: string) {
  const nomeFormatado = nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, ".");

  if (!nomeFormatado) {
    return "";
  }

  return `zch_${nomeFormatado}`;
}

/* =========================
   COMPONENTE
========================= */

export function TechnicianForm({ tecnicoId }: { tecnicoId?: string }) {
  const navigate = useNavigate();

  const [form, setForm] = useState(vazio);

  const [erros, setErros] = useState<Erros>({});

  const [naoEncontrado, setNaoEncontrado] = useState(false);

  const [salvando, setSalvando] = useState(false);
  const [erroFirebase, setErroFirebase] = useState("");
  const [carregando, setCarregando] = useState(Boolean(tecnicoId));

  const [alterado, setAlterado] = useState(false);

  const [consultandoCep, setConsultandoCep] = useState(false);

  /* =========================
     PACIENTES VINCULADOS
  ========================= */

  const [pacientes, setPacientes] = useState<Paciente[]>([]);

  const [pacientesOriginais, setPacientesOriginais] = useState<string[]>([]);

  const [pacientesSelecionados, setPacientesSelecionados] = useState<string[]>([]);

  const [buscaPaciente, setBuscaPaciente] = useState("");

  const [abrirPacientes, setAbrirPacientes] = useState(false);

  /* =========================
     CARREGAR PACIENTES
  ========================= */

  useEffect(() => {
    setPacientes(listarPacientes());
  }, []);

  /* =========================
     CARREGAR TÉCNICO NA EDIÇÃO
  ========================= */

  useEffect(() => {
    if (!tecnicoId) return;
    const idTecnico = tecnicoId;
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErroFirebase("");
      const local = buscarTecnico(idTecnico);
      try {
        const tecnico = local ?? (await buscarTecnicoFirestore(idTecnico));
        if (!ativo) return;
        if (!tecnico) {
          setNaoEncontrado(true);
          return;
        }
        const { id: _id, ...dados } = tecnico;
        setForm({ ...dados, senha: "" });
        const vinculados = listarPacientesDoTecnico(idTecnico);
        setPacientesOriginais(vinculados);
        setPacientesSelecionados(vinculados);
        setAlterado(false);
      } catch (erro) {
        console.error("Erro ao carregar técnico:", erro);
        if (ativo) setErroFirebase("Não foi possível carregar o técnico do Firebase.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, [tecnicoId]);

  /* =========================
     ATUALIZAR CAMPOS
  ========================= */

  const atualizar = (campo: keyof typeof vazio, valor: string) => {
    setForm((atual) => ({
      ...atual,
      [campo]: valor,
    }));

    setErros((atuais) => ({
      ...atuais,
      [campo]: undefined,
    }));

    setAlterado(true);
  };

  /*
    O usuário é criado automaticamente.

    Exemplo:
    Maria Luísa Cavalheiro
    ->
    zch_maria.luisa.cavalheiro
  */

  const atualizarNome = (valor: string) => {
    setForm((atual) => {
      const usuarioAnteriorGerado = gerarUsuario(atual.nome);

      const usuarioPodeSerAtualizado = !atual.usuario || atual.usuario === usuarioAnteriorGerado;

      return {
        ...atual,
        nome: valor,

        usuario: usuarioPodeSerAtualizado ? gerarUsuario(valor) : atual.usuario,
      };
    });

    setErros((atuais) => ({
      ...atuais,
      nome: undefined,
    }));

    setAlterado(true);
  };

  /* =========================
     BUSCAR CEP
  ========================= */

  const buscarCEP = async () => {
    const cep = somenteNumeros(form.cep);

    if (!cep) {
      return;
    }

    if (cep.length !== 8) {
      setErros((atuais) => ({
        ...atuais,
        cep: "Informe um CEP com 8 dígitos.",
      }));

      return;
    }

    setConsultandoCep(true);

    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);

      if (!resposta.ok) {
        throw new Error("Erro ao consultar CEP");
      }

      const dados = await resposta.json();

      if (dados.erro) {
        setErros((atuais) => ({
          ...atuais,
          cep: "CEP não encontrado.",
        }));

        return;
      }

      setForm((atual) => ({
        ...atual,

        endereco: dados.logradouro ?? "",

        bairro: dados.bairro ?? "",

        cidade: dados.localidade ?? "",

        estado: dados.uf ?? "",
      }));

      setErros((atuais) => ({
        ...atuais,
        cep: undefined,
        endereco: undefined,
        bairro: undefined,
        cidade: undefined,
        estado: undefined,
      }));

      setAlterado(true);
    } catch {
      setErros((atuais) => ({
        ...atuais,

        cep: "Não foi possível consultar o CEP. Preencha o endereço manualmente.",
      }));
    } finally {
      setConsultandoCep(false);
    }
  };

  /* =========================
     PACIENTES SELECIONADOS
  ========================= */

  const pacientesVinculados = useMemo(() => {
    return pacientes.filter((paciente) => pacientesSelecionados.includes(paciente.id));
  }, [pacientes, pacientesSelecionados]);

  const pacientesDisponiveis = useMemo(() => {
    const termo = buscaPaciente.toLowerCase().trim();

    return pacientes.filter((paciente) => {
      const naoSelecionado = !pacientesSelecionados.includes(paciente.id);

      const correspondeBusca =
        !termo || paciente.nome.toLowerCase().includes(termo) || paciente.cpf.toLowerCase().includes(termo);

      return naoSelecionado && correspondeBusca;
    });
  }, [pacientes, pacientesSelecionados, buscaPaciente]);

  /* =========================
     SELECIONAR PACIENTE

     IMPORTANTE:
     AQUI O VÍNCULO AINDA NÃO É SALVO.
  ========================= */

  const selecionarPaciente = (pacienteId: string) => {
    setPacientesSelecionados((atuais) => {
      if (atuais.includes(pacienteId)) {
        return atuais;
      }

      return [...atuais, pacienteId];
    });

    setBuscaPaciente("");
    setAlterado(true);
  };

  /* =========================
     REMOVER PACIENTE

     IMPORTANTE:
     AQUI O VÍNCULO AINDA NÃO É REMOVIDO.
  ========================= */

  const removerPaciente = (pacienteId: string) => {
    setPacientesSelecionados((atuais) => atuais.filter((id) => id !== pacienteId));

    setAlterado(true);
  };

  /* =========================
     SALVAR VÍNCULOS
  ========================= */

  const salvarVinculos = (idDoTecnico: string) => {
    /*
      REMOVE vínculos que existiam antes
      e foram retirados na edição.
    */

    pacientesOriginais.forEach((pacienteId) => {
      if (!pacientesSelecionados.includes(pacienteId)) {
        desvincularTecnicoPaciente(idDoTecnico, pacienteId);
      }
    });

    /*
      CRIA vínculos que não existiam antes
      e foram adicionados na edição.
    */

    pacientesSelecionados.forEach((pacienteId) => {
      if (!pacientesOriginais.includes(pacienteId)) {
        vincularTecnicoPaciente(idDoTecnico, pacienteId);
      }
    });
  };

  /* =========================
     SALVAR
  ========================= */

  const enviar = async (evento: React.FormEvent) => {
    if (salvando) return;
    setErroFirebase("");
    evento.preventDefault();

    const novos: Erros = {};

    if (!form.nome.trim()) {
      novos.nome = "Informe o nome completo.";
    }

    if (!form.nascimento.trim()) {
      novos.nascimento = "Informe a data de nascimento.";
    } else if (!dataNascimentoValida(form.nascimento)) {
      novos.nascimento = "Data inválida. Use DD/MM/AAAA.";
    }

    if (somenteNumeros(form.cpf).length !== 11) {
      novos.cpf = "Informe um CPF com 11 dígitos.";
    }

    if (!form.coren.trim()) {
      novos.coren = "Informe o COREN.";
    }

    if (somenteNumeros(form.celular).length < 10) {
      novos.celular = "Informe um celular válido.";
    }

    if (somenteNumeros(form.cep).length !== 8) {
      novos.cep = "Informe um CEP com 8 dígitos.";
    }

    if (!form.endereco.trim()) {
      novos.endereco = "Informe o endereço.";
    }

    if (!form.numero.trim()) {
      novos.numero = "Informe o número.";
    }

    if (!form.bairro.trim()) {
      novos.bairro = "Informe o bairro.";
    }

    if (!form.cidade.trim()) {
      novos.cidade = "Informe a cidade.";
    }

    if (form.estado.length !== 2) {
      novos.estado = "Informe a UF.";
    }

    if (!form.usuario.trim()) {
      novos.usuario = "Informe o usuário.";
    }

    if (Object.keys(novos).length) {
      setErros(novos);
      return;
    }

    setSalvando(true);
    try {
      if (tecnicoId) {
        const tecnicoAtualizado = { ...form, id: tecnicoId, senha: "" };
        if (buscarTecnico(tecnicoId)) {
          // Preserva a edição dos cadastros legados.
          atualizarTecnico(tecnicoAtualizado);
        } else {
          await atualizarTecnicoFirestore(tecnicoAtualizado);
        }
        salvarVinculos(tecnicoId);
        definirMensagemTecnicos("Técnico atualizado com sucesso");
      } else {
        // Cadastros novos são gravados no Firestore, sem senha.
        await salvarTecnicoFirestore({ ...form, senha: "" });
        definirMensagemTecnicos("Técnico cadastrado com sucesso");
      }
      setAlterado(false);
      void navigate({ to: "/tecnicos" });
    } catch (erro) {
      console.error("Erro ao salvar técnico no Firebase:", erro);
      setErroFirebase(
        "Não foi possível salvar o técnico. Confira sua conexão e as permissões do Firebase. Nenhum sucesso foi confirmado.",
      );
    } finally {
      setSalvando(false);
    }
  };

  /* =========================
     CANCELAR
  ========================= */

  const cancelar = () => {
    if (alterado) {
      const confirmar = window.confirm("Descartar alterações?\n\nAs informações preenchidas não serão salvas.");

      if (!confirmar) {
        return;
      }
    }

    void navigate({
      to: "/tecnicos",
    });
  };

  if (carregando) {
    return <div className="text-sm text-muted-foreground">Carregando técnico...</div>;
  }

  if (naoEncontrado) {
    return <div className="text-sm text-muted-foreground">Técnico não encontrado.</div>;
  }

  /* =========================
     CAMPO PADRÃO
  ========================= */

  const campo = (nome: keyof typeof vazio, label: string, input: React.ReactNode, opcional = false) => (
    <label className="min-w-0 space-y-2 text-sm font-medium text-foreground">
      <span>
        {label}

        {opcional && <span className="ml-1 font-normal text-muted-foreground">(opcional)</span>}
      </span>

      {input}

      {erros[nome] && <span className="block text-xs text-destructive">{erros[nome]}</span>}
    </label>
  );

  /* =========================
     TELA
  ========================= */

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h2 className="text-xl font-bold text-foreground">{tecnicoId ? "Editar Técnico" : "Cadastro de Técnico"}</h2>

      {erroFirebase && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {erroFirebase}
        </div>
      )}
      <form onSubmit={enviar} className="space-y-5" noValidate>
        {/* =====================
            DADOS DO TÉCNICO
        ====================== */}

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Dados do técnico</h3>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {campo(
              "nome",
              "Nome completo",
              <input className={inputClass} value={form.nome} onChange={(e) => atualizarNome(e.target.value)} />,
            )}

            {campo(
              "nascimento",
              "Data de nascimento",
              <input
                className={inputClass}
                inputMode="numeric"
                maxLength={10}
                placeholder="DD/MM/AAAA"
                value={form.nascimento}
                onChange={(e) => atualizar("nascimento", mascaraData(e.target.value))}
              />,
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {campo(
              "cpf",
              "CPF",
              <input
                className={inputClass}
                inputMode="numeric"
                maxLength={14}
                placeholder="000.000.000-00"
                value={form.cpf}
                onChange={(e) => atualizar("cpf", mascaraCPF(e.target.value))}
              />,
            )}

            {campo(
              "coren",
              "COREN",
              <input
                className={inputClass}
                value={form.coren}
                onChange={(e) => atualizar("coren", e.target.value.toUpperCase())}
              />,
            )}

            {campo(
              "celular",
              "Celular",
              <input
                className={inputClass}
                inputMode="tel"
                maxLength={15}
                placeholder="(00) 00000-0000"
                value={form.celular}
                onChange={(e) => atualizar("celular", mascaraCelular(e.target.value))}
              />,
            )}
          </div>
        </section>

        {/* =====================
            ENDEREÇO
        ====================== */}

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Endereço</h3>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
            {campo(
              "cep",
              "CEP",
              <div>
                <input
                  className={inputClass}
                  inputMode="numeric"
                  maxLength={9}
                  placeholder="00000-000"
                  value={form.cep}
                  onChange={(e) => atualizar("cep", mascaraCEP(e.target.value))}
                  onBlur={buscarCEP}
                />

                {consultandoCep && <span className="mt-1 block text-xs text-muted-foreground">Buscando CEP...</span>}
              </div>,
            )}

            <div className="md:col-span-2">
              {campo(
                "endereco",
                "Endereço",
                <input
                  className={inputClass}
                  value={form.endereco}
                  onChange={(e) => atualizar("endereco", e.target.value)}
                />,
              )}
            </div>

            {campo(
              "numero",
              "Número",
              <input
                className={inputClass}
                maxLength={10}
                value={form.numero}
                onChange={(e) => atualizar("numero", e.target.value.slice(0, 10))}
              />,
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-4">
            {campo(
              "complemento",
              "Complemento",
              <input
                className={inputClass}
                value={form.complemento}
                onChange={(e) => atualizar("complemento", e.target.value)}
              />,
              true,
            )}

            {campo(
              "bairro",
              "Bairro",
              <input
                className={inputClass}
                value={form.bairro}
                onChange={(e) => atualizar("bairro", e.target.value)}
              />,
            )}

            {campo(
              "cidade",
              "Cidade",
              <input
                className={inputClass}
                value={form.cidade}
                onChange={(e) => atualizar("cidade", e.target.value)}
              />,
            )}

            {campo(
              "estado",
              "UF",
              <input
                className={inputClass}
                maxLength={2}
                value={form.estado}
                onChange={(e) => atualizar("estado", formatarEstado(e.target.value))}
              />,
            )}
          </div>
        </section>

        {/* =====================
            PACIENTES VINCULADOS
            SOMENTE NA EDIÇÃO
        ====================== */}

        {tecnicoId && (
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-foreground">Pacientes vinculados</h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {pacientesVinculados.length === 0
                    ? "Nenhum paciente vinculado a este técnico."
                    : pacientesVinculados.length === 1
                      ? "1 paciente vinculado a este técnico."
                      : `${pacientesVinculados.length} pacientes vinculados a este técnico.`}
                </p>
              </div>

              <Button variant="ghost"
                type="button"
                onClick={() => setAbrirPacientes((atual) => !atual)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-primary/30 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-accent"
              >
                <UserPlus className="h-4 w-4" />
                Adicionar paciente
              </Button>
            </div>

            {/* PACIENTES JÁ SELECIONADOS */}

            {pacientesVinculados.length > 0 ? (
              <div className="mt-5 overflow-hidden rounded-lg border border-border">
                {pacientesVinculados.map((paciente) => (
                  <div
                    key={paciente.id}
                    className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                        <Users className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{paciente.nome}</p>

                        <p className="mt-0.5 text-xs text-muted-foreground">
                          CPF {paciente.cpf || "não informado"}
                          {paciente.status ? ` • ${paciente.status}` : ""}
                        </p>
                      </div>
                    </div>

                    <Button variant="ghost"
                      type="button"
                      onClick={() => removerPaciente(paciente.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remover
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-border px-4 py-6 text-center">
                <Users className="mx-auto mb-2 h-5 w-5 text-muted-foreground/60" />

                <p className="text-sm font-medium text-foreground">Nenhum paciente vinculado</p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Clique em “Adicionar paciente” para selecionar um paciente.
                </p>
              </div>
            )}

            {/* ADICIONAR PACIENTE */}

            {abrirPacientes && (
              <div className="mt-5 rounded-xl border border-border bg-muted/20 p-4">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Adicionar paciente</p>

                    <p className="mt-1 text-xs text-muted-foreground">Busque e selecione um paciente cadastrado.</p>
                  </div>

                  <Button variant="ghost"
                    type="button"
                    onClick={() => {
                      setAbrirPacientes(false);
                      setBuscaPaciente("");
                    }}
                    className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    aria-label="Fechar seleção de pacientes"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    type="search"
                    value={buscaPaciente}
                    onChange={(e) => setBuscaPaciente(e.target.value)}
                    placeholder="Buscar por nome ou CPF"
                    className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {pacientesDisponiveis.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-card">
                    {pacientesDisponiveis.map((paciente) => (
                      <div
                        key={paciente.id}
                        className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{paciente.nome}</p>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            CPF {paciente.cpf || "não informado"}
                            {paciente.status ? ` • ${paciente.status}` : ""}
                          </p>
                        </div>

                        <Button variant="ghost"
                          type="button"
                          onClick={() => selecionarPaciente(paciente.id)}
                          className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                        >
                          Adicionar
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center">
                    <p className="text-sm font-medium text-foreground">Nenhum paciente disponível</p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Todos os pacientes já estão selecionados ou nenhum corresponde à busca.
                    </p>
                  </div>
                )}

                <p className="mt-3 text-xs text-muted-foreground">
                  As alterações nos vínculos só serão salvas quando você clicar em “Salvar alterações”.
                </p>
              </div>
            )}
          </section>
        )}

        {/* =====================
            ACESSO AO SISTEMA
        ====================== */}

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-2 text-base font-semibold text-foreground">Acesso ao sistema</h3>
          <p className="mb-5 text-xs text-muted-foreground">
            O usuário é apenas uma identificação. O acesso real é gerenciado pelo Firebase Authentication; cadastrar um
            técnico aqui não cria uma conta de login.
          </p>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {campo(
              "usuario",
              "Usuário",
              <input
                className={inputClass}
                autoComplete="username"
                value={form.usuario}
                onChange={(e) => atualizar("usuario", e.target.value.toLowerCase().replace(/\s+/g, "."))}
              />,
            )}

            {/* Senhas não devem ser armazenadas em cadastros do Firestore. */}
          </div>
        </section>

        {/* =====================
            BOTÕES
        ====================== */}

        <div className="flex flex-wrap justify-end gap-3 pb-4">
          <Button variant="ghost"
            type="button"
            onClick={cancelar}
            disabled={salvando}
            className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            Cancelar
          </Button>

          <Button variant="ghost"
            type="submit"
            disabled={salvando}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {salvando ? "Salvando..." : tecnicoId ? "Salvar alterações" : "Salvar Técnico"}
          </Button>
        </div>
      </form>
    </div>
  );
}
