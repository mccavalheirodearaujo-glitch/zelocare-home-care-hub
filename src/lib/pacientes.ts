import { collection, doc, getDoc, getDocs, setDoc, deleteDoc } from "firebase/firestore";

import { db } from "@/lib/firebase";

/* =========================
   TIPO DE PACIENTE
========================= */

export type Paciente = {
  id: string;
  nome: string;
  cpf: string;
  nascimento: string;
  endereco: string;
  numero: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  tipoAtendimento: string;
  responsavel: string;
  telefoneResponsavel: string;
  status: string;
  assinatura?: string;
};

/* =========================
   CHAVES DO ARMAZENAMENTO
========================= */

const CHAVE = "zelocare:pacientes";
const CHAVE_EXCLUIDOS = "zelocare:pacientes-excluidos";
const CHAVE_MENSAGEM = "zelocare:pacientes-mensagem";

/* =========================
   PACIENTES FICTÍCIOS
========================= */

export const pacientesFicticios: Paciente[] = [
  {
    id: "f1",
    nome: "João Pereira",
    cpf: "123.456.789-00",
    nascimento: "12/03/1948",
    endereco: "Rua das Flores",
    numero: "120",
    bairro: "Centro",
    cidade: "Fortaleza",
    uf: "CE",
    cep: "60000-000",
    tipoAtendimento: "Processo Judicial",
    responsavel: "Ana Pereira",
    telefoneResponsavel: "(85) 99999-0001",
    status: "Ativo",
  },
  {
    id: "f2",
    nome: "Maria Silva",
    cpf: "987.654.321-00",
    nascimento: "05/07/1955",
    endereco: "Av. Brasil",
    numero: "45",
    bairro: "Parque Soledade",
    cidade: "Caucaia",
    uf: "CE",
    cep: "61600-000",
    tipoAtendimento: "Particular",
    responsavel: "Carlos Silva",
    telefoneResponsavel: "(85) 99999-0002",
    status: "Ativo",
  },
  {
    id: "f3",
    nome: "Antônio Costa",
    cpf: "456.789.123-00",
    nascimento: "23/11/1940",
    endereco: "Rua São Paulo",
    numero: "800",
    bairro: "Aldeota",
    cidade: "Fortaleza",
    uf: "CE",
    cep: "60150-000",
    tipoAtendimento: "Particular",
    responsavel: "Marta Costa",
    telefoneResponsavel: "(85) 99999-0003",
    status: "Ativo",
  },
  {
    id: "f4",
    nome: "Francisca Lima",
    cpf: "321.654.987-00",
    nascimento: "30/01/1962",
    endereco: "Rua Ceará",
    numero: "12",
    bairro: "Pajuçara",
    cidade: "Maracanaú",
    uf: "CE",
    cep: "61900-000",
    tipoAtendimento: "Processo Judicial",
    responsavel: "Pedro Lima",
    telefoneResponsavel: "(85) 99999-0004",
    status: "Ativo",
  },
  {
    id: "f5",
    nome: "José Almeida",
    cpf: "654.321.987-00",
    nascimento: "18/09/1950",
    endereco: "Rua Bahia",
    numero: "301",
    bairro: "Messejana",
    cidade: "Fortaleza",
    uf: "CE",
    cep: "60840-000",
    tipoAtendimento: "Particular",
    responsavel: "Luiza Almeida",
    telefoneResponsavel: "(85) 99999-0005",
    status: "Internado",
  },
  {
    id: "f6",
    nome: "Rita Souza",
    cpf: "789.123.456-00",
    nascimento: "02/05/1945",
    endereco: "Rua do Sol",
    numero: "77",
    bairro: "Centro",
    cidade: "Eusébio",
    uf: "CE",
    cep: "61760-000",
    tipoAtendimento: "Processo Judicial",
    responsavel: "Hugo Souza",
    telefoneResponsavel: "(85) 99999-0006",
    status: "Ativo",
  },
];

/* =========================
   LOCALSTORAGE
   FUNÇÕES EXISTENTES
========================= */

export function lerPacientesSalvos(): Paciente[] {
  if (typeof window === "undefined") return [];

  try {
    const bruto = window.localStorage.getItem(CHAVE);
    return bruto ? (JSON.parse(bruto) as Paciente[]) : [];
  } catch {
    return [];
  }
}

export function salvarPaciente(paciente: Omit<Paciente, "id">): Paciente {
  const novo: Paciente = {
    ...paciente,
    id: `p-${Date.now()}`,
  };

  const atuais = lerPacientesSalvos();

  window.localStorage.setItem(CHAVE, JSON.stringify([...atuais, novo]));

  return novo;
}

export function listarPacientes(): Paciente[] {
  const salvos = lerPacientesSalvos().map(normalizarStatusPaciente);

  const idsSalvos = new Set(salvos.map((p) => p.id));

  const idsExcluidos = lerIdsExcluidos();

  const ficticios = pacientesFicticios.filter((p) => !idsSalvos.has(p.id) && !idsExcluidos.includes(p.id));

  return [...salvos.reverse(), ...ficticios];
}

export function excluirPaciente(id: string): void {
  const restantes = lerPacientesSalvos().filter((p) => p.id !== id);

  window.localStorage.setItem(CHAVE, JSON.stringify(restantes));

  if (pacientesFicticios.some((p) => p.id === id)) {
    const ids = lerIdsExcluidos();

    if (!ids.includes(id)) {
      window.localStorage.setItem(CHAVE_EXCLUIDOS, JSON.stringify([...ids, id]));
    }
  }
}

export function pacienteEhSalvo(id: string): boolean {
  return lerPacientesSalvos().some((p) => p.id === id);
}

export function buscarPaciente(id: string): Paciente | undefined {
  return listarPacientes().find((p) => p.id === id);
}

export function atualizarPaciente(paciente: Paciente): void {
  const atuais = lerPacientesSalvos();

  const indice = atuais.findIndex((p) => p.id === paciente.id);

  const atualizados = indice >= 0 ? atuais.map((p) => (p.id === paciente.id ? paciente : p)) : [...atuais, paciente];

  window.localStorage.setItem(CHAVE, JSON.stringify(atualizados));
}

/* =========================
   MENSAGENS
========================= */

export function definirMensagemPacientes(mensagem: string): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(CHAVE_MENSAGEM, mensagem);

  window.dispatchEvent(
    new CustomEvent("zelocare:pacientes-mensagem", {
      detail: mensagem,
    }),
  );
}

export function consumirMensagemPacientes(): string {
  if (typeof window === "undefined") return "";

  const mensagem = window.sessionStorage.getItem(CHAVE_MENSAGEM) ?? "";

  window.sessionStorage.removeItem(CHAVE_MENSAGEM);

  return mensagem;
}

/* =========================
   FUNÇÕES AUXILIARES
========================= */

function lerIdsExcluidos(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const bruto = window.localStorage.getItem(CHAVE_EXCLUIDOS);

    return bruto ? (JSON.parse(bruto) as string[]) : [];
  } catch {
    return [];
  }
}

function normalizarStatusPaciente(paciente: Paciente): Paciente {
  if (paciente.status === "Alta" || paciente.status === "Internado no Hospital") {
    return {
      ...paciente,
      status: "Internado",
    };
  }

  if (paciente.status === "Atendimento Suspenso") {
    return {
      ...paciente,
      status: "Suspenso",
    };
  }

  return paciente;
}

/* =========================
   MÁSCARAS
========================= */

export const mascaraCPF = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");

export const mascaraCEP = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 8)
    .replace(/(\d{5})(\d)/, "$1-$2");

export const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);

  if (d.length <= 10) {
    return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  }

  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
};

export const mascaraData = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 8);

  if (d.length <= 2) return d;

  if (d.length <= 4) {
    return `${d.slice(0, 2)}/${d.slice(2)}`;
  }

  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

/* =========================
   VALIDAÇÕES
========================= */

export const dataNascimentoValida = (v: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);

  if (!m) return false;

  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = Number(m[3]);

  if (mes < 1 || mes > 12 || dia < 1 || ano < 1900 || ano > new Date().getFullYear()) {
    return false;
  }

  const data = new Date(ano, mes - 1, dia);

  return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
};

export const cpfValido = (v: string) => v.replace(/\D/g, "").length === 11;

export const cepValido = (v: string) => v.replace(/\D/g, "").length === 8;

export const telefoneValido = (v: string) => {
  const d = v.replace(/\D/g, "").length;

  return d === 10 || d === 11;
};

/* =========================
   FIREBASE FIRESTORE
   NOVAS FUNÇÕES
========================= */

const colecaoPacientes = collection(db, "pacientes");

/* CADASTRAR PACIENTE */

export async function salvarPacienteFirestore(paciente: Omit<Paciente, "id">): Promise<Paciente> {
  const referencia = doc(colecaoPacientes);

  const novo: Paciente = {
    ...paciente,
    id: referencia.id,
  };

  const dados = Object.fromEntries(Object.entries(novo).filter(([, valor]) => valor !== undefined));

  await setDoc(referencia, dados);

  return novo;
}

/* LISTAR PACIENTES */

export async function listarPacientesFirestore(): Promise<Paciente[]> {
  const resultado = await getDocs(colecaoPacientes);

  return resultado.docs.map((documento) =>
    normalizarStatusPaciente({
      ...documento.data(),
      id: documento.id,
    } as Paciente),
  );
}

/* BUSCAR PACIENTE */

export async function buscarPacienteFirestore(id: string): Promise<Paciente | undefined> {
  const referencia = doc(colecaoPacientes, id);

  const resultado = await getDoc(referencia);

  if (!resultado.exists()) {
    return undefined;
  }

  return normalizarStatusPaciente({
    ...resultado.data(),
    id: resultado.id,
  } as Paciente);
}

/* ATUALIZAR PACIENTE */

export async function atualizarPacienteFirestore(paciente: Paciente): Promise<void> {
  const referencia = doc(colecaoPacientes, paciente.id);

  const dados = Object.fromEntries(Object.entries(paciente).filter(([, valor]) => valor !== undefined));

  await setDoc(referencia, dados);
}

/* EXCLUIR PACIENTE */

export async function excluirPacienteFirestore(id: string): Promise<void> {
  const referencia = doc(colecaoPacientes, id);

  await deleteDoc(referencia);
}
