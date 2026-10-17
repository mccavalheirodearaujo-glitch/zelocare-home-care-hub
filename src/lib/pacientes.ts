import { collection, doc, getDoc, getDocs, setDoc, deleteDoc } from "firebase/firestore";

import { db } from "@/lib/firebase";
import { ordenarPorNome } from "@/lib/ordenacao";
import { gravarRegistroComVinculos, excluirRegistroComVinculos } from "@/lib/vinculos";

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
const CHAVE_MENSAGEM = "zelocare:pacientes-mensagem";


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
  return ordenarPorNome(lerPacientesSalvos().map(normalizarStatusPaciente));
}

export function excluirPaciente(id: string): void {
  const restantes = lerPacientesSalvos().filter((p) => p.id !== id);

  window.localStorage.setItem(CHAVE, JSON.stringify(restantes));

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

export async function salvarPacienteFirestore(paciente: Omit<Paciente, "id">, tecnicos?: readonly string[]): Promise<Paciente> {
  const referencia = doc(colecaoPacientes);

  const novo: Paciente = {
    ...paciente,
    id: referencia.id,
  };

  const dados = Object.fromEntries(Object.entries(novo).filter(([, valor]) => valor !== undefined));

  await gravarRegistroComVinculos(referencia, dados, "pacienteId", tecnicos);

  return novo;
}

/* LISTAR PACIENTES */

export async function listarPacientesFirestore(): Promise<Paciente[]> {
  const resultado = await getDocs(colecaoPacientes);

  return ordenarPorNome(resultado.docs.map((documento) =>
    normalizarStatusPaciente({
      ...documento.data(),
      id: documento.id,
    } as Paciente),
  ));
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

export async function atualizarPacienteFirestore(paciente: Paciente, tecnicos?: readonly string[]): Promise<void> {
  const referencia = doc(colecaoPacientes, paciente.id);

  const dados = Object.fromEntries(Object.entries(paciente).filter(([, valor]) => valor !== undefined));

  await gravarRegistroComVinculos(referencia, dados, "pacienteId", tecnicos);
}

/* EXCLUIR PACIENTE */

export async function excluirPacienteFirestore(id: string): Promise<void> {
  const referencia = doc(colecaoPacientes, id);

  await excluirRegistroComVinculos(referencia, "pacienteId");
}
