import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { dataNascimentoValida, mascaraData } from "@/lib/pacientes";
import { atualizarTecnico, buscarTecnico, definirMensagemTecnicos, salvarTecnico, type Tecnico } from "@/lib/tecnicos";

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

type Erros = Partial<Record<keyof typeof vazio, string>>;

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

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
  return nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, ".");
}

export function TechnicianForm({ tecnicoId }: { tecnicoId?: string }) {
  const navigate = useNavigate();

  const [form, setForm] = useState(vazio);
  const [erros, setErros] = useState<Erros>({});
  const [naoEncontrado, setNaoEncontrado] = useState(false);

  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [alterado, setAlterado] = useState(false);

  useEffect(() => {
    if (!tecnicoId) return;

    const tecnico = buscarTecnico(tecnicoId);

    if (!tecnico) {
      setNaoEncontrado(true);
      return;
    }

    const { id: _id, ...dados } = tecnico;

    setForm(dados);
    setAlterado(false);
  }, [tecnicoId]);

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

  const atualizarNome = (valor: string) => {
    setForm((atual) => {
      const usuarioAtualGerado = gerarUsuario(atual.nome);

      const podeAtualizarUsuario = !atual.usuario || atual.usuario === usuarioAtualGerado;

      return {
        ...atual,
        nome: valor,
        usuario: podeAtualizarUsuario ? gerarUsuario(valor) : atual.usuario,
      };
    });

    setErros((atuais) => ({
      ...atuais,
      nome: undefined,
    }));

    setAlterado(true);
  };

  const enviar = (evento: React.FormEvent) => {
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

    if (!form.senha.trim()) {
      novos.senha = "Informe a senha.";
    } else if (form.senha.length < 6) {
      novos.senha = "A senha deve ter pelo menos 6 caracteres.";
    }

    if (Object.keys(novos).length) {
      setErros(novos);
      return;
    }

    if (tecnicoId) {
      atualizarTecnico({
        ...form,
        id: tecnicoId,
      });
    } else {
      salvarTecnico(form);
    }

    definirMensagemTecnicos(tecnicoId ? "Técnico atualizado com sucesso" : "Técnico cadastrado com sucesso");

    setAlterado(false);

    void navigate({
      to: "/tecnicos",
    });
  };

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

  if (naoEncontrado) {
    return <div className="text-sm text-muted-foreground">Técnico não encontrado.</div>;
  }

  const campo = (nome: keyof typeof vazio, label: string, input: React.ReactNode, opcional = false) => (
    <label className="space-y-2 text-sm font-medium text-foreground">
      <span>
        {label}

        {opcional && <span className="ml-1 font-normal text-muted-foreground">(opcional)</span>}
      </span>

      {input}

      {erros[nome] && <span className="block text-xs text-destructive">{erros[nome]}</span>}
    </label>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* TÍTULO */}
      <div>
        <h2 className="text-xl font-bold text-foreground">{tecnicoId ? "Editar Técnico" : "Cadastro de Técnico"}</h2>

        <p className="mt-1 text-sm text-muted-foreground">Preencha os dados do técnico de enfermagem.</p>
      </div>

      <form onSubmit={enviar} className="space-y-5" noValidate>
        {/* DADOS DO TÉCNICO */}
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Dados do técnico</h3>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {campo(
              "nome",
              "Nome completo",
              <input
                className={inputClass}
                placeholder="Ex.: Carla Nogueira"
                value={form.nome}
                onChange={(e) => atualizarNome(e.target.value)}
              />,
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
                placeholder="Ex.: COREN-RS 123456"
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

        {/* ENDEREÇO */}
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h3 className="mb-5 text-base font-semibold text-foreground">Endereço</h3>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
            <div>
              {campo(
                "cep",
                "CEP",
                <input
                  className={inputClass}
                  inputMode="numeric"
                  maxLength={9}
                  placeholder="00000-000"
                  value={form.cep}
                  onChange={(e) => atualizar("cep", mascaraCEP(e.target.value))}
                />,
              )}
            </div>

            <div className="md:col-span-2">
              {campo(
                "endereco",
                "Endereço",
                <input
                  className={inputClass}
                  placeholder="Rua, avenida..."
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
                placeholder="Apto., casa..."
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
                placeholder="RS"
                value={form.estado}
                onChange={(e) => atualizar("estado", formatarEstado(e.target.value))}
              />,
            )}
          </div>
        </section>

        {/* ACESSO */}
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-foreground">Acesso ao sistema</h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Credenciais utilizadas pelo técnico para acessar o sistema.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {campo(
              "usuario",
              "Usuário",
              <input
                className={inputClass}
                autoComplete="username"
                placeholder="nome.sobrenome"
                value={form.usuario}
                onChange={(e) => atualizar("usuario", e.target.value.toLowerCase().replace(/\s+/g, "."))}
              />,
            )}

            {campo(
              "senha",
              "Senha",
              <div className="relative">
                <input
                  className={`${inputClass} pr-11`}
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Mínimo de 6 caracteres"
                  value={form.senha}
                  onChange={(e) => atualizar("senha", e.target.value)}
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha((atual) => !atual)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>,
            )}
          </div>
        </section>

        {/* BOTÕES */}
        <div className="flex justify-end gap-3 pb-4">
          <button
            type="button"
            onClick={cancelar}
            className="rounded-lg border border-input bg-card px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {tecnicoId ? "Salvar alterações" : "Salvar Técnico"}
          </button>
        </div>
      </form>
    </div>
  );
}
