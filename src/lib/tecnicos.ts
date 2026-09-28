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

type TecnicoLegado = Partial<Tecnico> & {
  id: string;
  nome: string;
  email?: string;
};

const CHAVE = "zelocare:tecnicos";
const EXCLUIDOS = "zelocare:tecnicos-excluidos";
const MENSAGEM = "zelocare:tecnicos-mensagem";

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

  Técnicos fictícios também permanecem excluídos
  após atualizar a página.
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
