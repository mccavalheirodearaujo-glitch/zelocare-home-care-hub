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

const CHAVE = "zelocare:pacientes";

export const pacientesFicticios: Paciente[] = [
  { id: "f1", nome: "João Pereira", cpf: "123.456.789-00", nascimento: "12/03/1948", endereco: "Rua das Flores", numero: "120", bairro: "Centro", cidade: "Fortaleza", uf: "CE", cep: "60000-000", tipoAtendimento: "Processo Judicial", responsavel: "Ana Pereira", telefoneResponsavel: "(85) 99999-0001", status: "Ativo" },
  { id: "f2", nome: "Maria Silva", cpf: "987.654.321-00", nascimento: "05/07/1955", endereco: "Av. Brasil", numero: "45", bairro: "Parque Soledade", cidade: "Caucaia", uf: "CE", cep: "61600-000", tipoAtendimento: "Particular", responsavel: "Carlos Silva", telefoneResponsavel: "(85) 99999-0002", status: "Ativo" },
  { id: "f3", nome: "Antônio Costa", cpf: "456.789.123-00", nascimento: "23/11/1940", endereco: "Rua São Paulo", numero: "800", bairro: "Aldeota", cidade: "Fortaleza", uf: "CE", cep: "60150-000", tipoAtendimento: "Particular", responsavel: "Marta Costa", telefoneResponsavel: "(85) 99999-0003", status: "Ativo" },
  { id: "f4", nome: "Francisca Lima", cpf: "321.654.987-00", nascimento: "30/01/1962", endereco: "Rua Ceará", numero: "12", bairro: "Pajuçara", cidade: "Maracanaú", uf: "CE", cep: "61900-000", tipoAtendimento: "Processo Judicial", responsavel: "Pedro Lima", telefoneResponsavel: "(85) 99999-0004", status: "Ativo" },
  { id: "f5", nome: "José Almeida", cpf: "654.321.987-00", nascimento: "18/09/1950", endereco: "Rua Bahia", numero: "301", bairro: "Messejana", cidade: "Fortaleza", uf: "CE", cep: "60840-000", tipoAtendimento: "Particular", responsavel: "Luiza Almeida", telefoneResponsavel: "(85) 99999-0005", status: "Alta" },
  { id: "f6", nome: "Rita Souza", cpf: "789.123.456-00", nascimento: "02/05/1945", endereco: "Rua do Sol", numero: "77", bairro: "Centro", cidade: "Eusébio", uf: "CE", cep: "61760-000", tipoAtendimento: "Processo Judicial", responsavel: "Hugo Souza", telefoneResponsavel: "(85) 99999-0006", status: "Ativo" },
];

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
  const novo: Paciente = { ...paciente, id: `p-${Date.now()}` };
  const atuais = lerPacientesSalvos();
  window.localStorage.setItem(CHAVE, JSON.stringify([...atuais, novo]));
  return novo;
}

export function listarPacientes(): Paciente[] {
  return [...lerPacientesSalvos().reverse(), ...pacientesFicticios];
}

export function excluirPaciente(id: string): void {
  const restantes = lerPacientesSalvos().filter((p) => p.id !== id);
  window.localStorage.setItem(CHAVE, JSON.stringify(restantes));
}

export function pacienteEhSalvo(id: string): boolean {
  return lerPacientesSalvos().some((p) => p.id === id);
}

// ---- Máscaras ----
export const mascaraCPF = (v: string) =>
  v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");

export const mascaraCEP = (v: string) =>
  v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");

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
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

export const dataNascimentoValida = (v: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  if (!m) return false;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = Number(m[3]);
  if (mes < 1 || mes > 12 || dia < 1 || ano < 1900 || ano > new Date().getFullYear()) return false;
  const data = new Date(ano, mes - 1, dia);
  return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
};

export const cpfValido = (v: string) => v.replace(/\D/g, "").length === 11;
export const cepValido = (v: string) => v.replace(/\D/g, "").length === 8;
export const telefoneValido = (v: string) => {
  const d = v.replace(/\D/g, "").length;
  return d === 10 || d === 11;
};
