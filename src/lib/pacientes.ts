
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { ordenarPorNome } from "@/lib/ordenacao";
import {
  gravarRegistroComVinculos,
  excluirRegistroComVinculos,
} from "@/lib/vinculos";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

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
possuiEvolucoes?: boolean;
};

type Acesso =
  | {
      papel: "administradora";
      uid: string;
    }
  | {
      papel: "tecnico";
      uid: string;
      tecnicoId: string;
    };

/* =========================
   CHAVES DO ARMAZENAMENTO
========================= */

const CHAVE = "zelocare:pacientes";
const CHAVE_MENSAGEM = "zelocare:pacientes-mensagem";

const colecaoPacientes = collection(db, "pacientes");
const colecaoVinculos = collection(db, "vinculos");

/* =========================
   IDENTIFICAR PERFIL
========================= */

async function obterAcesso(): Promise<Acesso> {
  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("Sessão não autenticada.");
  }

  if (usuario.uid === ADMIN_UID) {
    return {
      papel: "administradora",
      uid: usuario.uid,
    };
  }

  const token = await usuario.getIdTokenResult();

  const tecnicoId = token.claims['tecnicoId'];

  if (
    token.claims['papel'] !== "tecnico" ||
    typeof tecnicoId !== "string" ||
    !tecnicoId
  ) {
    throw new Error("Conta sem autorização.");
  }

  const cadastro = await getDoc(
    doc(db, "tecnicos", tecnicoId),
  );

  if (
    !cadastro.exists() ||
    cadastro.data()['authUid'] !== usuario.uid
  ) {
    throw new Error("Cadastro do técnico não autorizado.");
  }

  return {
    papel: "tecnico",
    uid: usuario.uid,
    tecnicoId,
  };
}

function exigirAdministradora(): void {
  if (auth.currentUser?.uid !== ADMIN_UID) {
    throw new Error(
      "Somente a administradora pode gerenciar pacientes.",
    );
  }
}

/* =========================
   VERIFICAR VÍNCULO
========================= */

async function verificarVinculo(
  tecnicoId: string,
  pacienteId: string,
): Promise<boolean> {
  const vinculoId =
    `${encodeURIComponent(tecnicoId)}_${encodeURIComponent(pacienteId)}`;

  const vinculo = await getDoc(
    doc(colecaoVinculos, vinculoId),
  );

  return (
    vinculo.exists() &&
    vinculo.data()['tecnicoId'] === tecnicoId &&
    vinculo.data()['pacienteId'] === pacienteId
  );
}

/* =========================
   LOCALSTORAGE
   FUNÇÕES EXISTENTES
========================= */

export function lerPacientesSalvos(): Paciente[] {
  if (typeof window === "undefined") return [];

  if (auth.currentUser?.uid !== ADMIN_UID) {
    return [];
  }

  try {
    const bruto = window.localStorage.getItem(CHAVE);

    return bruto
      ? (JSON.parse(bruto) as Paciente[])
      : [];
  } catch {
    return [];
  }
}

export function salvarPaciente(
  paciente: Omit<Paciente, "id">,
): Paciente {
  exigirAdministradora();

  const novo: Paciente = {
    ...paciente,
    id: `p-${Date.now()}`,
  };

  const atuais = lerPacientesSalvos();

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify([...atuais, novo]),
  );

  return novo;
}

export function listarPacientes(): Paciente[] {
  return ordenarPorNome(
    lerPacientesSalvos().map(normalizarStatusPaciente),
  );
}

export function excluirPaciente(id: string): void {
  exigirAdministradora();

  const restantes = lerPacientesSalvos().filter(
    (p) => p.id !== id,
  );

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify(restantes),
  );
}

export function pacienteEhSalvo(id: string): boolean {
  return lerPacientesSalvos().some(
    (p) => p.id === id,
  );
}

export function buscarPaciente(
  id: string,
): Paciente | undefined {
  return listarPacientes().find(
    (p) => p.id === id,
  );
}

export function atualizarPaciente(
  paciente: Paciente,
): void {
  exigirAdministradora();

  const atuais = lerPacientesSalvos();

  const indice = atuais.findIndex(
    (p) => p.id === paciente.id,
  );

  const atualizados =
    indice >= 0
      ? atuais.map((p) =>
          p.id === paciente.id ? paciente : p,
        )
      : [...atuais, paciente];

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify(atualizados),
  );
}

/* =========================
   MENSAGENS
========================= */

export function definirMensagemPacientes(
  mensagem: string,
): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(
    CHAVE_MENSAGEM,
    mensagem,
  );

  window.dispatchEvent(
    new CustomEvent("zelocare:pacientes-mensagem", {
      detail: mensagem,
    }),
  );
}

export function consumirMensagemPacientes(): string {
  if (typeof window === "undefined") return "";

  const mensagem =
    window.sessionStorage.getItem(CHAVE_MENSAGEM) ?? "";

  window.sessionStorage.removeItem(CHAVE_MENSAGEM);

  return mensagem;
}

/* =========================
   FUNÇÕES AUXILIARES
========================= */

function normalizarStatusPaciente(
  paciente: Paciente,
): Paciente {
  if (
    paciente.status === "Alta" ||
    paciente.status === "Internado no Hospital"
  ) {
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
    .replace(
      /(\d{3})\.(\d{3})\.(\d{3})(\d)/,
      "$1.$2.$3-$4",
    );

export const mascaraCEP = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 8)
    .replace(/(\d{5})(\d)/, "$1-$2");

export const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);

  if (d.length <= 10) {
    return d
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }

  return d
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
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

  if (
    mes < 1 ||
    mes > 12 ||
    dia < 1 ||
    ano < 1900 ||
    ano > new Date().getFullYear()
  ) {
    return false;
  }

  const data = new Date(ano, mes - 1, dia);

  return (
    data.getFullYear() === ano &&
    data.getMonth() === mes - 1 &&
    data.getDate() === dia
  );
};

export const cpfValido = (v: string) =>
  v.replace(/\D/g, "").length === 11;

export const cepValido = (v: string) =>
  v.replace(/\D/g, "").length === 8;

export const telefoneValido = (v: string) => {
  const d = v.replace(/\D/g, "").length;

  return d === 10 || d === 11;
};

/* =========================
   CADASTRAR PACIENTE
========================= */

export async function salvarPacienteFirestore(
  paciente: Omit<Paciente, "id">,
  tecnicos?: readonly string[],
): Promise<Paciente> {
  exigirAdministradora();

  const referencia = doc(colecaoPacientes);

  const novo: Paciente = {
  ...paciente,
  id: referencia.id,
  possuiEvolucoes: false,
};

  const dados = Object.fromEntries(
    Object.entries(novo).filter(
      ([, valor]) => valor !== undefined,
    ),
  );

  await gravarRegistroComVinculos(
    referencia,
    dados,
    "pacienteId",
    tecnicos,
  );

  return novo;
}

/* =========================
   LISTAR PACIENTES
========================= */

export async function listarPacientesFirestore(): Promise<Paciente[]> {
  const acesso = await obterAcesso();

  if (acesso.papel === "administradora") {
    const resultado = await getDocs(colecaoPacientes);

    return ordenarPorNome(
      resultado.docs.map((documento) =>
        normalizarStatusPaciente({
          ...documento.data(),
          id: documento.id,
        } as Paciente),
      ),
    );
  }

  const resultadoVinculos = await getDocs(
    query(
      colecaoVinculos,
      where("tecnicoId", "==", acesso.tecnicoId),
    ),
  );

  const pacientesIds = [
    ...new Set(
      resultadoVinculos.docs
        .map((documento) => documento.data()['pacienteId'])
        .filter(
          (id): id is string =>
            typeof id === "string" && id.length > 0,
        ),
    ),
  ];

  if (pacientesIds.length === 0) {
    return [];
  }

  const documentos = await Promise.all(
    pacientesIds.map((id) =>
      getDoc(doc(colecaoPacientes, id)),
    ),
  );

  const pacientes = documentos
    .filter((documento) => documento.exists())
    .map((documento) =>
      normalizarStatusPaciente({
        ...documento.data(),
        id: documento.id,
      } as Paciente),
    );

  return ordenarPorNome(pacientes);
}

/* =========================
   BUSCAR PACIENTE
========================= */

export async function buscarPacienteFirestore(
  id: string,
): Promise<Paciente | undefined> {
  const acesso = await obterAcesso();

  if (acesso.papel === "tecnico") {
    const autorizado = await verificarVinculo(
      acesso.tecnicoId,
      id,
    );

    if (!autorizado) {
      throw new Error(
        "Você não possui acesso a este paciente.",
      );
    }
  }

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

/* =========================
   ATUALIZAR PACIENTE
========================= */

export async function atualizarPacienteFirestore(
  paciente: Paciente,
  tecnicos?: readonly string[],
): Promise<void> {
  exigirAdministradora();

  const referencia = doc(
    colecaoPacientes,
    paciente.id,
  );

  const dados = Object.fromEntries(
    Object.entries(paciente).filter(
      ([, valor]) => valor !== undefined,
    ),
  );

  await gravarRegistroComVinculos(
    referencia,
    dados,
    "pacienteId",
    tecnicos,
  );
}

/* =========================
   EXCLUIR PACIENTE
========================= */

export async function excluirPacienteFirestore(
  id: string,
): Promise<void> {
  exigirAdministradora();

  const referencia = doc(colecaoPacientes, id);

  await excluirRegistroComVinculos(
    referencia,
    "pacienteId",
  );
}
export async function inicializarHistoricoPacientesFirestore() {
  exigirAdministradora();

  const { getDocsFromServer, runTransaction } =
    await import("firebase/firestore");

  const evolucoes = await getDocsFromServer(
    collection(db, "evolucoes")
  );

  const historico = new Set<string>();

  for (const registro of evolucoes.docs) {
    const id = registro.data()["pacienteId"];

    if (typeof id !== "string" || !id.trim()) {
      throw new Error("Existe uma evolução sem paciente válido.");
    }

    historico.add(id);
  }

  const pacientes = await getDocsFromServer(
    collection(db, "pacientes")
  );

  for (const paciente of pacientes.docs) {
    await runTransaction(db, async (transacao) => {
      const atual = await transacao.get(paciente.ref);

      if (!atual.exists()) return;

      if (atual.data()["possuiEvolucoes"] === true) return;

      transacao.update(paciente.ref, {
        possuiEvolucoes: historico.has(paciente.id),
      });
    });
  }

  return {
    pacientesVerificados: pacientes.size,
    evolucoesVerificadas: evolucoes.size,
  };
}