import { collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type Evolucao = {
  id: string;
  pacienteId: string;
  paciente: string;
  data: string;
  turno: "Manhã" | "Tarde" | "Noite";
  tecnicoId: string;
  tecnico: string;
  descricao: string;
  status: "Aberta" | "Concluída";
  criadaEm: number;
  foto?: string;
};

const CHAVE = "zelocare:evolucoes";
const CHAVE_MENSAGEM = "zelocare:evolucoes-mensagem";

export const evolucoesFicticias: Evolucao[] = [
  {
    id: "e1",
    pacienteId: "f1",
    paciente: "João Pereira",
    data: "22/09/2026",
    turno: "Manhã",
    tecnicoId: "t1",
    tecnico: "Carla Nogueira",
    descricao: "Sinais vitais estáveis e medicação administrada conforme prescrição.",
    status: "Concluída",
    criadaEm: 1790118000000,
  },
  {
    id: "e2",
    pacienteId: "f2",
    paciente: "Maria Silva",
    data: "22/09/2026",
    turno: "Tarde",
    tecnicoId: "t2",
    tecnico: "Rafael Souza",
    descricao: "Curativo realizado. Paciente colaborativa durante todo o atendimento.",
    status: "Aberta",
    criadaEm: 1790114400000,
  },
  {
    id: "e3",
    pacienteId: "f3",
    paciente: "Antônio Costa",
    data: "22/09/2026",
    turno: "Manhã",
    tecnicoId: "t3",
    tecnico: "Juliana Freitas",
    descricao: "Fisioterapia motora realizada com boa resposta do paciente.",
    status: "Concluída",
    criadaEm: 1790110800000,
  },
  {
    id: "e4",
    pacienteId: "f4",
    paciente: "Francisca Lima",
    data: "21/09/2026",
    turno: "Noite",
    tecnicoId: "t4",
    tecnico: "Paulo Mendes",
    descricao: "Registro do plantão iniciado e aguardando complementação.",
    status: "Aberta",
    criadaEm: 1790028000000,
  },
];

function lerSalvas(): Evolucao[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE) ?? "[]") as Evolucao[];
  } catch {
    return [];
  }
}

export function listarEvolucoes(): Evolucao[] {
  const salvas = lerSalvas();
  const idsSalvos = new Set(salvas.map((evolucao) => evolucao.id));
  return [...salvas, ...evolucoesFicticias.filter((evolucao) => !idsSalvos.has(evolucao.id))].sort(
    (a, b) => b.criadaEm - a.criadaEm,
  );
}

export function dataParaNumero(data: string): number | null {
  const [dia, mes, ano] = data.split("/").map(Number);
  if (!dia || !mes || !ano) return null;
  return new Date(ano, mes - 1, dia).getTime();
}

export function listarEvolucoesDoPaciente(pacienteId: string): Evolucao[] {
  return listarEvolucoes()
    .filter((evolucao) => evolucao.pacienteId === pacienteId)
    .sort((a, b) => (dataParaNumero(b.data) ?? b.criadaEm) - (dataParaNumero(a.data) ?? a.criadaEm));
}

export function buscarEvolucao(id: string): Evolucao | undefined {
  return listarEvolucoes().find((evolucao) => evolucao.id === id);
}

export function salvarEvolucao(evolucao: Omit<Evolucao, "id" | "criadaEm">): Evolucao {
  const nova = { ...evolucao, id: `e-${Date.now()}`, criadaEm: Date.now() };
  window.localStorage.setItem(CHAVE, JSON.stringify([...lerSalvas(), nova]));
  return nova;
}

export function atualizarEvolucao(evolucao: Evolucao): void {
  const atuais = lerSalvas();
  const existe = atuais.some((item) => item.id === evolucao.id);
  window.localStorage.setItem(
    CHAVE,
    JSON.stringify(existe ? atuais.map((item) => (item.id === evolucao.id ? evolucao : item)) : [...atuais, evolucao]),
  );
}

export function definirMensagemEvolucoes(mensagem: string): void {
  if (typeof window !== "undefined") window.sessionStorage.setItem(CHAVE_MENSAGEM, mensagem);
}

export function consumirMensagemEvolucoes(): string {
  if (typeof window === "undefined") return "";
  const mensagem = window.sessionStorage.getItem(CHAVE_MENSAGEM) ?? "";
  window.sessionStorage.removeItem(CHAVE_MENSAGEM);
  return mensagem;
}

// FUNÇÕES FIRESTORE: serão usadas quando adaptarmos as telas.
// Evoluções fictícias e registros do localStorage não são enviados automaticamente.
const colecaoEvolucoes = collection(db, "evolucoes");

// Fotos em Base64 não devem ser armazenadas como documentos do Firestore.
// Uma URL de foto poderá ser salva depois, quando configurarmos o armazenamento.
function dadosParaFirestore(evolucao: Omit<Evolucao, "id" | "criadaEm"> | Evolucao) {
  const { foto, ...dados } = evolucao;
  if (foto && !/^https?:\/\//i.test(foto)) {
    throw new Error(
      "A foto precisa ser enviada para um serviço de armazenamento antes de salvar a evolução no Firebase.",
    );
  }
  return foto ? { ...dados, foto } : dados;
}

export async function salvarEvolucaoFirestore(evolucao: Omit<Evolucao, "id" | "criadaEm">): Promise<Evolucao> {
  const referencia = doc(colecaoEvolucoes);
  const nova: Evolucao = { ...evolucao, id: referencia.id, criadaEm: Date.now() };
  await setDoc(referencia, dadosParaFirestore(nova));
  return nova;
}

export async function listarEvolucoesFirestore(): Promise<Evolucao[]> {
  const resultado = await getDocs(colecaoEvolucoes);
  return resultado.docs
    .map((documento) => ({ ...documento.data(), id: documento.id }) as Evolucao)
    .sort((a, b) => b.criadaEm - a.criadaEm);
}

export async function listarEvolucoesDoPacienteFirestore(pacienteId: string): Promise<Evolucao[]> {
  const evolucoes = await listarEvolucoesFirestore();
  return evolucoes
    .filter((evolucao) => evolucao.pacienteId === pacienteId)
    .sort((a, b) => (dataParaNumero(b.data) ?? b.criadaEm) - (dataParaNumero(a.data) ?? a.criadaEm));
}

export async function buscarEvolucaoFirestore(id: string): Promise<Evolucao | undefined> {
  const resultado = await getDoc(doc(colecaoEvolucoes, id));
  return resultado.exists() ? ({ ...resultado.data(), id: resultado.id } as Evolucao) : undefined;
}

export async function atualizarEvolucaoFirestore(evolucao: Evolucao): Promise<void> {
  await setDoc(doc(colecaoEvolucoes, evolucao.id), dadosParaFirestore(evolucao));
}
