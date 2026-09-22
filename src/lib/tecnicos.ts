import { mascaraCPF, mascaraData, mascaraTelefone } from "@/lib/pacientes";

export type Tecnico = {
  id: string;
  nome: string;
  cpf: string;
  nascimento: string;
  coren: string;
  telefone: string;
  email: string;
  status: "Ativo" | "Inativo";
};

const CHAVE = "zelocare:tecnicos";
const CHAVE_EXCLUIDOS = "zelocare:tecnicos-excluidos";
const CHAVE_MENSAGEM = "zelocare:tecnicos-mensagem";

export const tecnicosFicticios: Tecnico[] = [
  { id: "t1", nome: "Carla Nogueira", cpf: "123.456.789-01", nascimento: "14/02/1988", coren: "COREN-CE 123.456", telefone: "(85) 99999-1001", email: "carla@zelocare.com", status: "Ativo" },
  { id: "t2", nome: "Rafael Souza", cpf: "234.567.890-12", nascimento: "21/06/1991", coren: "COREN-CE 234.567", telefone: "(85) 99999-1002", email: "rafael@zelocare.com", status: "Ativo" },
  { id: "t3", nome: "Juliana Freitas", cpf: "345.678.901-23", nascimento: "08/10/1985", coren: "COREN-CE 345.678", telefone: "(85) 99999-1003", email: "juliana@zelocare.com", status: "Ativo" },
  { id: "t4", nome: "Paulo Mendes", cpf: "456.789.012-34", nascimento: "19/03/1990", coren: "COREN-CE 456.789", telefone: "(85) 99999-1004", email: "paulo@zelocare.com", status: "Ativo" },
  { id: "t5", nome: "Fernanda Rocha", cpf: "567.890.123-45", nascimento: "27/11/1987", coren: "COREN-CE 567.890", telefone: "(85) 99999-1005", email: "fernanda@zelocare.com", status: "Inativo" },
];

function lerSalvos(): Tecnico[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE) ?? "[]") as Tecnico[];
  } catch {
    return [];
  }
}

function lerExcluidos(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE_EXCLUIDOS) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function listarTecnicos(): Tecnico[] {
  const salvos = lerSalvos();
  const idsSalvos = new Set(salvos.map((tecnico) => tecnico.id));
  const excluidos = new Set(lerExcluidos());
  return [...salvos.slice().reverse(), ...tecnicosFicticios.filter((tecnico) => !idsSalvos.has(tecnico.id) && !excluidos.has(tecnico.id))];
}

export function buscarTecnico(id: string): Tecnico | undefined {
  return listarTecnicos().find((tecnico) => tecnico.id === id);
}

export function salvarTecnico(tecnico: Omit<Tecnico, "id">): Tecnico {
  const novo = { ...tecnico, id: `t-${Date.now()}` };
  window.localStorage.setItem(CHAVE, JSON.stringify([...lerSalvos(), novo]));
  return novo;
}

export function atualizarTecnico(tecnico: Tecnico): void {
  const atuais = lerSalvos();
  const existe = atuais.some((item) => item.id === tecnico.id);
  window.localStorage.setItem(CHAVE, JSON.stringify(existe ? atuais.map((item) => item.id === tecnico.id ? tecnico : item) : [...atuais, tecnico]));
}

export function excluirTecnico(id: string): void {
  window.localStorage.setItem(CHAVE, JSON.stringify(lerSalvos().filter((tecnico) => tecnico.id !== id)));
  if (tecnicosFicticios.some((tecnico) => tecnico.id === id)) {
    const excluidos = lerExcluidos();
    if (!excluidos.includes(id)) window.localStorage.setItem(CHAVE_EXCLUIDOS, JSON.stringify([...excluidos, id]));
  }
}

export function definirMensagemTecnicos(mensagem: string): void {
  if (typeof window !== "undefined") window.sessionStorage.setItem(CHAVE_MENSAGEM, mensagem);
}

export function consumirMensagemTecnicos(): string {
  if (typeof window === "undefined") return "";
  const mensagem = window.sessionStorage.getItem(CHAVE_MENSAGEM) ?? "";
  window.sessionStorage.removeItem(CHAVE_MENSAGEM);
  return mensagem;
}

export { mascaraCPF, mascaraData, mascaraTelefone };