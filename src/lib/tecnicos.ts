export type Tecnico = {
  id: string;
  nome: string;
  registro: string;
  funcao: string;
  turno: string;
  status: string;
};

const CHAVE = "zelocare:tecnicos";
const CHAVE_EXCLUIDOS = "zelocare:tecnicos-excluidos";
const CHAVE_MENSAGEM = "zelocare:tecnicos-mensagem";

export const tecnicosFicticios: Tecnico[] = [
  { id: "t1", nome: "Carla Nogueira", registro: "COREN-CE 123.456", funcao: "Técnica de Enfermagem", turno: "Manhã", status: "Ativo" },
  { id: "t2", nome: "Rafael Souza", registro: "COREN-CE 234.567", funcao: "Técnico de Enfermagem", turno: "Tarde", status: "Ativo" },
  { id: "t3", nome: "Juliana Freitas", registro: "COREN-CE 345.678", funcao: "Enfermeira", turno: "Manhã", status: "Ativo" },
  { id: "t4", nome: "Paulo Mendes", registro: "COREN-CE 456.789", funcao: "Técnico de Enfermagem", turno: "Noite", status: "Ativo" },
  { id: "t5", nome: "Fernanda Rocha", registro: "COREN-CE 567.890", funcao: "Fisioterapeuta", turno: "Tarde", status: "Inativo" },
];

export function lerTecnicosSalvos(): Tecnico[] {
  if (typeof window === "undefined") return [];
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    return bruto ? (JSON.parse(bruto) as Tecnico[]) : [];
  } catch {
    return [];
  }
}

export function salvarTecnico(tecnico: Omit<Tecnico, "id">): Tecnico {
  const novo: Tecnico = { ...tecnico, id: `t-${Date.now()}` };
  const atuais = lerTecnicosSalvos();
  window.localStorage.setItem(CHAVE, JSON.stringify([...atuais, novo]));
  return novo;
}

export function listarTecnicos(): Tecnico[] {
  const salvos = lerTecnicosSalvos();
  const idsSalvos = new Set(salvos.map((t) => t.id));
  const idsExcluidos = lerIdsExcluidos();
  const ficticios = tecnicosFicticios.filter((t) => !idsSalvos.has(t.id) && !idsExcluidos.includes(t.id));
  return [...salvos.reverse(), ...ficticios];
}

export function excluirTecnico(id: string): void {
  const restantes = lerTecnicosSalvos().filter((t) => t.id !== id);
  window.localStorage.setItem(CHAVE, JSON.stringify(restantes));
  if (tecnicosFicticios.some((t) => t.id === id)) {
    const ids = lerIdsExcluidos();
    if (!ids.includes(id)) window.localStorage.setItem(CHAVE_EXCLUIDOS, JSON.stringify([...ids, id]));
  }
}

export function tecnicoEhSalvo(id: string): boolean {
  return lerTecnicosSalvos().some((t) => t.id === id);
}

export function buscarTecnico(id: string): Tecnico | undefined {
  return listarTecnicos().find((t) => t.id === id);
}

export function atualizarTecnico(tecnico: Tecnico): void {
  const atuais = lerTecnicosSalvos();
  const indice = atuais.findIndex((t) => t.id === tecnico.id);
  const atualizados = indice >= 0
    ? atuais.map((t) => (t.id === tecnico.id ? tecnico : t))
    : [...atuais, tecnico];
  window.localStorage.setItem(CHAVE, JSON.stringify(atualizados));
}

export function definirMensagemTecnicos(mensagem: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(CHAVE_MENSAGEM, mensagem);
  window.dispatchEvent(new CustomEvent("zelocare:tecnicos-mensagem", { detail: mensagem }));
}

export function consumirMensagemTecnicos(): string {
  if (typeof window === "undefined") return "";
  const mensagem = window.sessionStorage.getItem(CHAVE_MENSAGEM) ?? "";
  window.sessionStorage.removeItem(CHAVE_MENSAGEM);
  return mensagem;
}

function lerIdsExcluidos(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const bruto = window.localStorage.getItem(CHAVE_EXCLUIDOS);
    return bruto ? (JSON.parse(bruto) as string[]) : [];
  } catch {
    return [];
  }
}
