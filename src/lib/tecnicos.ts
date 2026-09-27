export type Tecnico = { id: string; nome: string; nascimento: string; usuario: string; senha: string };
type TecnicoLegado = Partial<Tecnico> & { id: string; nome: string; email?: string };
const CHAVE = "zelocare:tecnicos";
const EXCLUIDOS = "zelocare:tecnicos-excluidos";
const MENSAGEM = "zelocare:tecnicos-mensagem";
export const tecnicosFicticios: Tecnico[] = [
  { id: "t1", nome: "Carla Nogueira", nascimento: "14/02/1988", usuario: "carla.nogueira", senha: "zelocare123" },
  { id: "t2", nome: "Rafael Souza", nascimento: "21/06/1991", usuario: "rafael.souza", senha: "zelocare123" },
  { id: "t3", nome: "Juliana Freitas", nascimento: "08/10/1985", usuario: "juliana.freitas", senha: "zelocare123" },
  { id: "t4", nome: "Paulo Mendes", nascimento: "19/03/1990", usuario: "paulo.mendes", senha: "zelocare123" },
  { id: "t5", nome: "Fernanda Rocha", nascimento: "27/11/1987", usuario: "fernanda.rocha", senha: "zelocare123" },
];
function ler(chave: string): any[] { if (typeof window === "undefined") return []; try { return JSON.parse(window.localStorage.getItem(chave) ?? "[]"); } catch { return []; } }
function normalizar(tecnico: TecnicoLegado): Tecnico {
  const usuarioLegado = tecnico.email?.split("@")[0] ?? tecnico.nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, ".");
  return { id: tecnico.id, nome: tecnico.nome, nascimento: tecnico.nascimento ?? "", usuario: tecnico.usuario ?? usuarioLegado, senha: tecnico.senha ?? "zelocare123" };
}
function salvos(): Tecnico[] { return (ler(CHAVE) as TecnicoLegado[]).map(normalizar); }
export function listarTecnicos(): Tecnico[] { const s = salvos(); const ids = new Set(s.map((t) => t.id)); const excluidos = new Set(ler(EXCLUIDOS) as string[]); return [...s.slice().reverse(), ...tecnicosFicticios.filter((t) => !ids.has(t.id) && !excluidos.has(t.id))]; }
export function buscarTecnico(id: string) { return listarTecnicos().find((t) => t.id === id); }
export function salvarTecnico(tecnico: Omit<Tecnico, "id">) { const novo = { ...tecnico, id: `t-${Date.now()}` }; window.localStorage.setItem(CHAVE, JSON.stringify([...salvos(), novo])); return novo; }
export function atualizarTecnico(tecnico: Tecnico) { const s = salvos(); window.localStorage.setItem(CHAVE, JSON.stringify(s.some((t) => t.id === tecnico.id) ? s.map((t) => t.id === tecnico.id ? tecnico : t) : [...s, tecnico])); }
export function excluirTecnico(id: string) { window.localStorage.setItem(CHAVE, JSON.stringify(salvos().filter((t) => t.id !== id))); if (tecnicosFicticios.some((t) => t.id === id)) { const e = ler(EXCLUIDOS) as string[]; if (!e.includes(id)) window.localStorage.setItem(EXCLUIDOS, JSON.stringify([...e, id])); } }
export function definirMensagemTecnicos(texto: string) { window.sessionStorage.setItem(MENSAGEM, texto); }
export function consumirMensagemTecnicos() { const texto = window.sessionStorage.getItem(MENSAGEM) ?? ""; window.sessionStorage.removeItem(MENSAGEM); return texto; }