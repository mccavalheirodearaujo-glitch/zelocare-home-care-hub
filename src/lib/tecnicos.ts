import { collection, doc, getDoc, getDocs, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ordenarPorNome } from "@/lib/ordenacao";
import { gravarRegistroComVinculos, excluirRegistroComVinculos } from "@/lib/vinculos";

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
const MENSAGEM = "zelocare:tecnicos-mensagem";
const CHAVE_VINCULOS = "zelocare:vinculos-tecnico-paciente";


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

export function listarTecnicos(): Tecnico[] {
  return ordenarPorNome(salvos());
}

export function buscarTecnico(id: string): Tecnico | undefined {
  return listarTecnicos().find((tecnico) => tecnico.id === id);
}

export function salvarTecnico(tecnico: Omit<Tecnico, "id">): Tecnico {
  const novo: Tecnico = { ...tecnico, id: `t-${Date.now()}` };
  const atuais = salvos();
  window.localStorage.setItem(CHAVE, JSON.stringify([...atuais, novo]));
  return novo;
}

export function atualizarTecnico(tecnico: Tecnico) {
  const atuais = salvos();
  const existeNosSalvos = atuais.some((item) => item.id === tecnico.id);
  const atualizados = existeNosSalvos
    ? atuais.map((item) => (item.id === tecnico.id ? tecnico : item))
    : [...atuais, tecnico];
  window.localStorage.setItem(CHAVE, JSON.stringify(atualizados));
}

export function excluirTecnico(id: string) {
  const atuais = salvos().filter((tecnico) => tecnico.id !== id);
  window.localStorage.setItem(CHAVE, JSON.stringify(atuais));
  removerVinculosDoTecnico(id);
}

export function definirMensagemTecnicos(texto: string) {
  window.sessionStorage.setItem(MENSAGEM, texto);
}
export function consumirMensagemTecnicos() {
  const texto = window.sessionStorage.getItem(MENSAGEM) ?? "";
  window.sessionStorage.removeItem(MENSAGEM);
  return texto;
}

export function listarVinculosTecnicoPaciente(): VinculoTecnicoPaciente[] {
  if (typeof window === "undefined") return [];
  try {
    const bruto = window.localStorage.getItem(CHAVE_VINCULOS);
    return bruto ? (JSON.parse(bruto) as VinculoTecnicoPaciente[]) : [];
  } catch {
    return [];
  }
}

export function vincularTecnicoPaciente(tecnicoId: string, pacienteId: string): VinculoTecnicoPaciente {
  const atuais = listarVinculosTecnicoPaciente();
  const existente = atuais.find((vinculo) => vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId);
  if (existente) return existente;
  const novo: VinculoTecnicoPaciente = {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tecnicoId,
    pacienteId,
  };
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify([...atuais, novo]));
  return novo;
}

export function desvincularTecnicoPaciente(tecnicoId: string, pacienteId: string): void {
  const restantes = listarVinculosTecnicoPaciente().filter(
    (vinculo) => !(vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId),
  );
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

export function listarPacientesDoTecnico(tecnicoId: string): string[] {
  return listarVinculosTecnicoPaciente()
    .filter((vinculo) => vinculo.tecnicoId === tecnicoId)
    .map((vinculo) => vinculo.pacienteId);
}

export function listarTecnicosDoPaciente(pacienteId: string): string[] {
  return listarVinculosTecnicoPaciente()
    .filter((vinculo) => vinculo.pacienteId === pacienteId)
    .map((vinculo) => vinculo.tecnicoId);
}

export function tecnicoEstaVinculadoAoPaciente(tecnicoId: string, pacienteId: string): boolean {
  return listarVinculosTecnicoPaciente().some(
    (vinculo) => vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId,
  );
}

export function removerVinculosDoTecnico(tecnicoId: string): void {
  if (typeof window === "undefined") return;
  const restantes = listarVinculosTecnicoPaciente().filter((vinculo) => vinculo.tecnicoId !== tecnicoId);
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

export function removerVinculosDoPaciente(pacienteId: string): void {
  if (typeof window === "undefined") return;
  const restantes = listarVinculosTecnicoPaciente().filter((vinculo) => vinculo.pacienteId !== pacienteId);
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

/* FUNÇÕES FIRESTORE — só serão utilizadas quando adaptarmos as telas. */
const colecaoTecnicos = collection(db, "tecnicos");

// Nunca grave a senha no Firestore. O Firebase Authentication gerencia autenticação.
function dadosPublicos(tecnico: Omit<Tecnico, "id"> | Tecnico) {
  const { senha: _senha, ...dados } = tecnico;
  return Object.fromEntries(Object.entries(dados).filter(([, valor]) => valor !== undefined));
}

export async function salvarTecnicoFirestore(tecnico: Omit<Tecnico, "id">, pacientes?: readonly string[]): Promise<Tecnico> {
  const referencia = doc(colecaoTecnicos);
  const novo: Tecnico = { ...tecnico, id: referencia.id };
  await gravarRegistroComVinculos(referencia, dadosPublicos(novo), "tecnicoId", pacientes);
  return novo;
}

export async function listarTecnicosFirestore(): Promise<Tecnico[]> {
  const resultado = await getDocs(colecaoTecnicos);
  return ordenarPorNome(resultado.docs.map((documento) => ({
    ...normalizar({ ...documento.data(), id: documento.id } as TecnicoLegado),
    senha: "",
  })));
}

export async function buscarTecnicoFirestore(id: string): Promise<Tecnico | undefined> {
  const resultado = await getDoc(doc(colecaoTecnicos, id));
  return resultado.exists()
    ? { ...normalizar({ ...resultado.data(), id: resultado.id } as TecnicoLegado), senha: "" }
    : undefined;
}

export async function atualizarTecnicoFirestore(tecnico: Tecnico, pacientes?: readonly string[]): Promise<void> {
  await gravarRegistroComVinculos(doc(colecaoTecnicos, tecnico.id), dadosPublicos(tecnico), "tecnicoId", pacientes);
}

export async function excluirTecnicoFirestore(id: string): Promise<void> {
  await excluirRegistroComVinculos(doc(colecaoTecnicos, id), "tecnicoId");
}
