export type Tecnico = { id: string; nome: string; cpf: string; nascimento: string; coren: string; telefone: string; email: string; status: "Ativo" | "Inativo" };
const CHAVE = "zelocare:tecnicos";
const EXCLUIDOS = "zelocare:tecnicos-excluidos";
const MENSAGEM = "zelocare:tecnicos-mensagem";
export const tecnicosFicticios: Tecnico[] = [
  { id: "t1", nome: "Carla Nogueira", cpf: "123.456.789-01", nascimento: "14/02/1988", coren: "COREN-CE 123.456", telefone: "(85) 99999-1001", email: "carla@zelocare.com", status: "Ativo" },
  { id: "t2", nome: "Rafael Souza", cpf: "234.567.890-12", nascimento: "21/06/1991", coren: "COREN-CE 234.567", telefone: "(85) 99999-1002", email: "rafael@zelocare.com", status: "Ativo" },
  { id: "t3", nome: "Juliana Freitas", cpf: "345.678.901-23", nascimento: "08/10/1985", coren: "COREN-CE 345.678", telefone: "(85) 99999-1003", email: "juliana@zelocare.com", status: "Ativo" },
  { id: "t4", nome: "Paulo Mendes", cpf: "456.789.012-34", nascimento: "19/03/1990", coren: "COREN-CE 456.789", telefone: "(85) 99999-1004", email: "paulo@zelocare.com", status: "Ativo" },
  { id: "t5", nome: "Fernanda Rocha", cpf: "567.890.123-45", nascimento: "27/11/1987", coren: "COREN-CE 567.890", telefone: "(85) 99999-1005", email: "fernanda@zelocare.com", status: "Inativo" },
];
function ler(chave: string): any[] { if (typeof window === "undefined") return []; try { return JSON.parse(window.localStorage.getItem(chave) ?? "[]"); } catch { return []; } }
function salvos(): Tecnico[] { return ler(CHAVE) as Tecnico[]; }
export function listarTecnicos(): Tecnico[] { const s = salvos(); const ids = new Set(s.map((t) => t.id)); const excluidos = new Set(ler(EXCLUIDOS) as string[]); return [...s.slice().reverse(), ...tecnicosFicticios.filter((t) => !ids.has(t.id) && !excluidos.has(t.id))]; }
export function buscarTecnico(id: string) { return listarTecnicos().find((t) => t.id === id); }
export function salvarTecnico(tecnico: Omit<Tecnico, "id">) { const novo = { ...tecnico, id: `t-${Date.now()}` }; window.localStorage.setItem(CHAVE, JSON.stringify([...salvos(), novo])); return novo; }
export function atualizarTecnico(tecnico: Tecnico) { const s = salvos(); window.localStorage.setItem(CHAVE, JSON.stringify(s.some((t) => t.id === tecnico.id) ? s.map((t) => t.id === tecnico.id ? tecnico : t) : [...s, tecnico])); }
export function excluirTecnico(id: string) { window.localStorage.setItem(CHAVE, JSON.stringify(salvos().filter((t) => t.id !== id))); if (tecnicosFicticios.some((t) => t.id === id)) { const e = ler(EXCLUIDOS) as string[]; if (!e.includes(id)) window.localStorage.setItem(EXCLUIDOS, JSON.stringify([...e, id])); } }
export function definirMensagemTecnicos(texto: string) { window.sessionStorage.setItem(MENSAGEM, texto); }
export function consumirMensagemTecnicos() { const texto = window.sessionStorage.getItem(MENSAGEM) ?? ""; window.sessionStorage.removeItem(MENSAGEM); return texto; }