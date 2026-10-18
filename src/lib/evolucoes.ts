import { collection, doc, getDoc, getDocs, query, where, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { compararEvolucoes, dataDoAtendimento } from "@/lib/ordenacao";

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


function lerSalvas(): Evolucao[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE) ?? "[]") as Evolucao[];
  } catch {
    return [];
  }
}

export function listarEvolucoes(): Evolucao[] {
  return lerSalvas().sort(compararEvolucoes);
}

export function dataParaNumero(data: string): number | null {
  return dataDoAtendimento(data);
}

export function listarEvolucoesDoPaciente(pacienteId: string): Evolucao[] {
  return listarEvolucoes()
    .filter((evolucao) => evolucao.pacienteId === pacienteId)
    .sort(compararEvolucoes);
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

// Registros locais não são enviados automaticamente ao Firestore.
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
    .sort(compararEvolucoes);
}

export async function listarEvolucoesDoPacienteFirestore(pacienteId: string): Promise<Evolucao[]> {
  const resultado = await getDocs(query(colecaoEvolucoes, where("pacienteId", "==", pacienteId)));
  return resultado.docs.map((item) => ({ ...item.data(), id: item.id }) as Evolucao).sort(compararEvolucoes);
}

export async function buscarEvolucaoFirestore(id: string): Promise<Evolucao | undefined> {
  const resultado = await getDoc(doc(colecaoEvolucoes, id));
  return resultado.exists() ? ({ ...resultado.data(), id: resultado.id } as Evolucao) : undefined;
}

export async function atualizarEvolucaoFirestore(evolucao: Evolucao): Promise<void> {
  await setDoc(doc(colecaoEvolucoes, evolucao.id), dadosParaFirestore(evolucao), { merge: true });
}
