export type Tecnico = {
  id: string;

  // Dados pessoais
  nome: string;
  nascimento: string;
  cpf: string;
  celular: string;
  coren: string;

  // Endereço
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;

  // Acesso ao sistema
  usuario: string;
  senha: string;
};

/*
  Relação entre técnicos e pacientes.

  Um técnico pode atender vários pacientes
  e um paciente pode possuir vários técnicos.
*/
export type VinculoTecnicoPaciente = {
  id: string;
  tecnicoId: string;
  pacienteId: string;
};

type TecnicoLegado = Partial<Tecnico> & {
  id: string;
  nome: string;
  email?: string;
};

const CHAVE = "zelocare:tecnicos";
const EXCLUIDOS = "zelocare:tecnicos-excluidos";
const MENSAGEM = "zelocare:tecnicos-mensagem";
const CHAVE_VINCULOS = "zelocare:vinculos-tecnico-paciente";

/*
  Técnicos usados inicialmente para demonstração.

  Os dados abaixo são fictícios.
*/
export const tecnicosFicticios: Tecnico[] = [
  {
    id: "t1",
    nome: "Carla Nogueira",
    nascimento: "14/02/1988",
    cpf: "123.456.789-01",
    celular: "(53) 99911-2233",
    coren: "COREN-RS 123456",
    cep: "96400-000",
    endereco: "Rua General Neto",
    numero: "245",
    complemento: "",
    bairro: "Centro",
    cidade: "Bagé",
    estado: "RS",
    usuario: "carla.nogueira",
    senha: "zelocare123",
  },
  {
    id: "t2",
    nome: "Rafael Souza",
    nascimento: "21/06/1991",
    cpf: "234.567.890-12",
    celular: "(53) 99922-3344",
    coren: "COREN-RS 234567",
    cep: "96400-000",
    endereco: "Rua Bento Gonçalves",
    numero: "410",
    complemento: "",
    bairro: "Centro",
    cidade: "Bagé",
    estado: "RS",
    usuario: "rafael.souza",
    senha: "zelocare123",
  },
  {
    id: "t3",
    nome: "Juliana Freitas",
    nascimento: "08/10/1985",
    cpf: "345.678.901-23",
    celular: "(53) 99933-4455",
    coren: "COREN-RS 345678",
    cep: "96400-000",
    endereco: "Avenida Sete de Setembro",
    numero: "780",
    complemento: "",
    bairro: "Centro",
    cidade: "Bagé",
    estado: "RS",
    usuario: "juliana.freitas",
    senha: "zelocare123",
  },
  {
    id: "t4",
    nome: "Paulo Mendes",
    nascimento: "19/03/1990",
    cpf: "456.789.012-34",
    celular: "(53) 99944-5566",
    coren: "COREN-RS 456789",
    cep: "96400-000",
    endereco: "Rua Marechal Floriano",
    numero: "320",
    complemento: "",
    bairro: "Centro",
    cidade: "Bagé",
    estado: "RS",
    usuario: "paulo.mendes",
    senha: "zelocare123",
  },
  {
    id: "t5",
    nome: "Fernanda Rocha",
    nascimento: "27/11/1987",
    cpf: "567.890.123-45",
    celular: "(53) 99955-6677",
    coren: "COREN-RS 567890",
    cep: "96400-000",
    endereco: "Rua Barão do Triunfo",
    numero: "615",
    complemento: "",
    bairro: "Centro",
    cidade: "Bagé",
    estado: "RS",
    usuario: "fernanda.rocha",
    senha: "zelocare123",
  },
];

function ler(chave: string): any[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    return JSON.parse(window.localStorage.getItem(chave) ?? "[]");
  } catch {
    return [];
  }
}

function gerarUsuario(nome: string) {
  return nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, ".");
}

/*
  Permite que técnicos cadastrados na versão antiga
  continuem funcionando mesmo sem os novos campos.
*/
function normalizar(tecnico: TecnicoLegado): Tecnico {
  const usuarioLegado = tecnico.email?.split("@")[0] ?? gerarUsuario(tecnico.nome);

  return {
    id: tecnico.id,
    nome: tecnico.nome ?? "",
    nascimento: tecnico.nascimento ?? "",
    cpf: tecnico.cpf ?? "",
    celular: tecnico.celular ?? "",
    coren: tecnico.coren ?? "",

    cep: tecnico.cep ?? "",
    endereco: tecnico.endereco ?? "",
    numero: tecnico.numero ?? "",
    complemento: tecnico.complemento ?? "",
    bairro: tecnico.bairro ?? "",
    cidade: tecnico.cidade ?? "",
    estado: tecnico.estado ?? "",

    usuario: tecnico.usuario ?? usuarioLegado,

    senha: tecnico.senha ?? "zelocare123",
  };
}

function salvos(): Tecnico[] {
  return (ler(CHAVE) as TecnicoLegado[]).map(normalizar);
}

/*
  Lista técnicos cadastrados pelo usuário +
  técnicos fictícios que ainda não foram excluídos.
*/
export function listarTecnicos(): Tecnico[] {
  const cadastrados = salvos();

  const idsCadastrados = new Set(cadastrados.map((tecnico) => tecnico.id));

  const excluidos = new Set(ler(EXCLUIDOS) as string[]);

  const ficticiosDisponiveis = tecnicosFicticios.filter(
    (tecnico) => !idsCadastrados.has(tecnico.id) && !excluidos.has(tecnico.id),
  );

  return [...cadastrados.slice().reverse(), ...ficticiosDisponiveis];
}

/*
  Busca um técnico pelo ID.
*/
export function buscarTecnico(id: string): Tecnico | undefined {
  return listarTecnicos().find((tecnico) => tecnico.id === id);
}

/*
  Cadastra um novo técnico.
*/
export function salvarTecnico(tecnico: Omit<Tecnico, "id">): Tecnico {
  const novo: Tecnico = {
    ...tecnico,
    id: `t-${Date.now()}`,
  };

  const atuais = salvos();

  window.localStorage.setItem(CHAVE, JSON.stringify([...atuais, novo]));

  return novo;
}

/*
  Atualiza um técnico existente.

  Também funciona para os técnicos fictícios:
  ao editar um deles, uma versão personalizada
  passa a ser salva no localStorage.
*/
export function atualizarTecnico(tecnico: Tecnico) {
  const atuais = salvos();

  const existeNosSalvos = atuais.some((item) => item.id === tecnico.id);

  const atualizados = existeNosSalvos
    ? atuais.map((item) => (item.id === tecnico.id ? tecnico : item))
    : [...atuais, tecnico];

  window.localStorage.setItem(CHAVE, JSON.stringify(atualizados));
}

/*
  Exclui um técnico.

  Também remove os vínculos dele com pacientes.
*/
export function excluirTecnico(id: string) {
  const atuais = salvos().filter((tecnico) => tecnico.id !== id);

  window.localStorage.setItem(CHAVE, JSON.stringify(atuais));

  if (tecnicosFicticios.some((tecnico) => tecnico.id === id)) {
    const excluidos = ler(EXCLUIDOS) as string[];

    if (!excluidos.includes(id)) {
      window.localStorage.setItem(EXCLUIDOS, JSON.stringify([...excluidos, id]));
    }
  }

  removerVinculosDoTecnico(id);
}

/*
  Mensagens exibidas depois de cadastro,
  edição ou exclusão.
*/
export function definirMensagemTecnicos(texto: string) {
  window.sessionStorage.setItem(MENSAGEM, texto);
}

export function consumirMensagemTecnicos() {
  const texto = window.sessionStorage.getItem(MENSAGEM) ?? "";

  window.sessionStorage.removeItem(MENSAGEM);

  return texto;
}

/* =========================================================
   VÍNCULOS ENTRE TÉCNICOS E PACIENTES
   ========================================================= */

/*
  Lista todos os vínculos existentes.
*/
export function listarVinculosTecnicoPaciente(): VinculoTecnicoPaciente[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const bruto = window.localStorage.getItem(CHAVE_VINCULOS);

    return bruto ? (JSON.parse(bruto) as VinculoTecnicoPaciente[]) : [];
  } catch {
    return [];
  }
}

/*
  Cria um vínculo entre um técnico e um paciente.

  Se o vínculo já existir, não cria outro.
*/
export function vincularTecnicoPaciente(tecnicoId: string, pacienteId: string): VinculoTecnicoPaciente {
  const atuais = listarVinculosTecnicoPaciente();

  const existente = atuais.find((vinculo) => vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId);

  if (existente) {
    return existente;
  }

  const novo: VinculoTecnicoPaciente = {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    tecnicoId,
    pacienteId,
  };

  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify([...atuais, novo]));

  return novo;
}

/*
  Desvincula um paciente de um técnico.

  Nenhum dos dois cadastros é excluído.
*/
export function desvincularTecnicoPaciente(tecnicoId: string, pacienteId: string): void {
  const restantes = listarVinculosTecnicoPaciente().filter(
    (vinculo) => !(vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId),
  );

  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

/*
  Retorna os IDs dos pacientes
  vinculados ao técnico informado.
*/
export function listarPacientesDoTecnico(tecnicoId: string): string[] {
  return listarVinculosTecnicoPaciente()
    .filter((vinculo) => vinculo.tecnicoId === tecnicoId)
    .map((vinculo) => vinculo.pacienteId);
}

/*
  Retorna os IDs dos técnicos
  vinculados ao paciente informado.
*/
export function listarTecnicosDoPaciente(pacienteId: string): string[] {
  return listarVinculosTecnicoPaciente()
    .filter((vinculo) => vinculo.pacienteId === pacienteId)
    .map((vinculo) => vinculo.tecnicoId);
}

/*
  Verifica se o técnico já está
  vinculado ao paciente.
*/
export function tecnicoEstaVinculadoAoPaciente(tecnicoId: string, pacienteId: string): boolean {
  return listarVinculosTecnicoPaciente().some(
    (vinculo) => vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId,
  );
}

/*
  Remove todos os vínculos de um técnico.

  Usado quando um técnico é excluído.
*/
export function removerVinculosDoTecnico(tecnicoId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const restantes = listarVinculosTecnicoPaciente().filter((vinculo) => vinculo.tecnicoId !== tecnicoId);

  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

/*
  Remove todos os vínculos de um paciente.

  Vamos usar esta função depois
  quando ajustarmos a exclusão de pacientes.
*/
export function removerVinculosDoPaciente(pacienteId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const restantes = listarVinculosTecnicoPaciente().filter((vinculo) => vinculo.pacienteId !== pacienteId);

  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}
