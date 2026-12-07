
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { ordenarPorNome } from "@/lib/ordenacao";
import {
  gravarRegistroComVinculos,
  excluirRegistroComVinculos,
} from "@/lib/vinculos";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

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
  authUid?: string | undefined;
};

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

const CHAVE = "zelocare:tecnicos";
const MENSAGEM = "zelocare:tecnicos-mensagem";
const CHAVE_VINCULOS = "zelocare:vinculos-tecnico-paciente";

const colecaoTecnicos = collection(db, "tecnicos");

/* =========================
   PERMISSÕES DE ACESSO
========================= */

function exigirAdministradora(): void {
  if (auth.currentUser?.uid !== ADMIN_UID) {
    throw new Error(
      "Somente a administradora pode gerenciar técnicos.",
    );
  }
}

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
    doc(colecaoTecnicos, tecnicoId),
  );

  if (
    !cadastro.exists() ||
    cadastro.data()['authUid'] !== usuario.uid
  ) {
    throw new Error(
      "Cadastro do técnico não autorizado.",
    );
  }

  return {
    papel: "tecnico",
    uid: usuario.uid,
    tecnicoId,
  };
}

/* =========================
   FUNÇÕES AUXILIARES
========================= */

function ler(chave: string): any[] {
  if (typeof window === "undefined") {
    return [];
  }

  if (auth.currentUser?.uid !== ADMIN_UID) {
    return [];
  }

  try {
    return JSON.parse(
      window.localStorage.getItem(chave) ?? "[]",
    );
  } catch {
    return [];
  }
}

export function gerarUsuarioTecnico(
  nome: string,
): string {
  const nomeFormatado = nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/[^a-z0-9\s.]/g, "")
    .replace(/\s+/g, ".")
    .replace(/\.+/g, ".")
    .replace(/^\.+|\.+$/g, "");

  return nomeFormatado
    ? `zch_${nomeFormatado}`
    : "";
}

function normalizar(
  tecnico: TecnicoLegado,
): Tecnico {
  const usuarioLegado =
    tecnico.email?.split("@")[0] ??
    gerarUsuarioTecnico(tecnico.nome);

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

    // Senhas são gerenciadas pelo Firebase Auth.
    senha: "",

    authUid: tecnico.authUid ?? undefined,
  };
}

/* =========================
   FUNÇÕES LEGADAS
========================= */

function salvos(): Tecnico[] {
  return (ler(CHAVE) as TecnicoLegado[]).map(
    normalizar,
  );
}

export function listarTecnicos(): Tecnico[] {
  return ordenarPorNome(salvos());
}

export function buscarTecnico(
  id: string,
): Tecnico | undefined {
  return listarTecnicos().find(
    (tecnico) => tecnico.id === id,
  );
}

export function salvarTecnico(
  tecnico: Omit<Tecnico, "id">,
): Tecnico {
  exigirAdministradora();

  const novo: Tecnico = {
    ...tecnico,
    id: `t-${Date.now()}`,
    senha: "",
  };

  const atuais = salvos();

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify([...atuais, novo]),
  );

  return novo;
}

export function atualizarTecnico(
  tecnico: Tecnico,
) {
  exigirAdministradora();

  const atuais = salvos();

  const dadosSeguros = {
    ...tecnico,
    senha: "",
  };

  const existeNosSalvos = atuais.some(
    (item) => item.id === tecnico.id,
  );

  const atualizados = existeNosSalvos
    ? atuais.map((item) =>
        item.id === tecnico.id
          ? dadosSeguros
          : item,
      )
    : [...atuais, dadosSeguros];

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify(atualizados),
  );
}

export function excluirTecnico(id: string) {
  exigirAdministradora();

  const atuais = salvos().filter(
    (tecnico) => tecnico.id !== id,
  );

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify(atuais),
  );

  removerVinculosDoTecnico(id);
}

/* =========================
   MENSAGENS DO SISTEMA
========================= */

export function definirMensagemTecnicos(
  texto: string,
) {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(
    MENSAGEM,
    texto,
  );
}

export function consumirMensagemTecnicos() {
  if (typeof window === "undefined") return "";

  const texto =
    window.sessionStorage.getItem(MENSAGEM) ?? "";

  window.sessionStorage.removeItem(MENSAGEM);

  return texto;
}

/* =========================
   VÍNCULOS LEGADOS
========================= */

export function listarVinculosTecnicoPaciente(): VinculoTecnicoPaciente[] {
  if (typeof window === "undefined") return [];

  if (auth.currentUser?.uid !== ADMIN_UID) {
    return [];
  }

  try {
    const bruto =
      window.localStorage.getItem(CHAVE_VINCULOS);

    return bruto
      ? (JSON.parse(bruto) as VinculoTecnicoPaciente[])
      : [];
  } catch {
    return [];
  }
}

export function vincularTecnicoPaciente(
  tecnicoId: string,
  pacienteId: string,
): VinculoTecnicoPaciente {
  exigirAdministradora();

  const atuais = listarVinculosTecnicoPaciente();

  const existente = atuais.find(
    (vinculo) =>
      vinculo.tecnicoId === tecnicoId &&
      vinculo.pacienteId === pacienteId,
  );

  if (existente) return existente;

  const novo: VinculoTecnicoPaciente = {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tecnicoId,
    pacienteId,
  };

  window.localStorage.setItem(
    CHAVE_VINCULOS,
    JSON.stringify([...atuais, novo]),
  );

  return novo;
}

export function desvincularTecnicoPaciente(
  tecnicoId: string,
  pacienteId: string,
): void {
  exigirAdministradora();

  const restantes =
    listarVinculosTecnicoPaciente().filter(
      (vinculo) =>
        !(
          vinculo.tecnicoId === tecnicoId &&
          vinculo.pacienteId === pacienteId
        ),
    );

  window.localStorage.setItem(
    CHAVE_VINCULOS,
    JSON.stringify(restantes),
  );
}

export function listarPacientesDoTecnico(
  tecnicoId: string,
): string[] {
  return listarVinculosTecnicoPaciente()
    .filter(
      (vinculo) => vinculo.tecnicoId === tecnicoId,
    )
    .map((vinculo) => vinculo.pacienteId);
}

export function listarTecnicosDoPaciente(
  pacienteId: string,
): string[] {
  return listarVinculosTecnicoPaciente()
    .filter(
      (vinculo) => vinculo.pacienteId === pacienteId,
    )
    .map((vinculo) => vinculo.tecnicoId);
}

export function tecnicoEstaVinculadoAoPaciente(
  tecnicoId: string,
  pacienteId: string,
): boolean {
  return listarVinculosTecnicoPaciente().some(
    (vinculo) =>
      vinculo.tecnicoId === tecnicoId &&
      vinculo.pacienteId === pacienteId,
  );
}

export function removerVinculosDoTecnico(
  tecnicoId: string,
): void {
  if (typeof window === "undefined") return;

  exigirAdministradora();

  const restantes =
    listarVinculosTecnicoPaciente().filter(
      (vinculo) => vinculo.tecnicoId !== tecnicoId,
    );

  window.localStorage.setItem(
    CHAVE_VINCULOS,
    JSON.stringify(restantes),
  );
}

export function removerVinculosDoPaciente(
  pacienteId: string,
): void {
  if (typeof window === "undefined") return;

  exigirAdministradora();

  const restantes =
    listarVinculosTecnicoPaciente().filter(
      (vinculo) => vinculo.pacienteId !== pacienteId,
    );

  window.localStorage.setItem(
    CHAVE_VINCULOS,
    JSON.stringify(restantes),
  );
}

/* =========================
   PREPARAR DADOS FIRESTORE
========================= */

// Nunca enviar senhas ao Firestore.
function dadosPublicos(
  tecnico: Omit<Tecnico, "id"> | Tecnico,
) {
  const {
    senha: _senha,
    authUid: _authUid,
    ...dados
  } = tecnico;

  return Object.fromEntries(
    Object.entries(dados).filter(
      ([, valor]) => valor !== undefined,
    ),
  );
}

/* =========================
   CADASTRAR TÉCNICO
========================= */

export async function salvarTecnicoFirestore(
  tecnico: Omit<Tecnico, "id">,
  pacientes?: readonly string[],
): Promise<Tecnico> {
  exigirAdministradora();

  const referencia = doc(colecaoTecnicos);

  const novo: Tecnico = {
    ...tecnico,
    id: referencia.id,
    senha: "",
    authUid: undefined,
  };

  await gravarRegistroComVinculos(
    referencia,
    dadosPublicos(novo),
    "tecnicoId",
    pacientes,
  );

  return novo;
}

/* =========================
   LISTAR TÉCNICOS
========================= */

export async function listarTecnicosFirestore(): Promise<Tecnico[]> {
  const acesso = await obterAcesso();

  if (acesso.papel === "administradora") {
    const resultado = await getDocs(
      colecaoTecnicos,
    );

    return ordenarPorNome(
      resultado.docs.map((documento) =>
        normalizar({
          ...documento.data(),
          id: documento.id,
        } as TecnicoLegado),
      ),
    );
  }

  const resultado = await getDoc(
    doc(colecaoTecnicos, acesso.tecnicoId),
  );

  if (
    !resultado.exists() ||
    resultado.data()['authUid'] !== acesso.uid
  ) {
    throw new Error(
      "Cadastro do técnico não autorizado.",
    );
  }

  return [
    normalizar({
      ...resultado.data(),
      id: resultado.id,
    } as TecnicoLegado),
  ];
}

/* =========================
   BUSCAR TÉCNICO
========================= */

export async function buscarTecnicoFirestore(
  id: string,
): Promise<Tecnico | undefined> {
  const acesso = await obterAcesso();

  if (
    acesso.papel === "tecnico" &&
    acesso.tecnicoId !== id
  ) {
    throw new Error(
      "Você não possui acesso a este cadastro.",
    );
  }

  const resultado = await getDoc(
    doc(colecaoTecnicos, id),
  );

  if (!resultado.exists()) {
    return undefined;
  }

  if (
    acesso.papel === "tecnico" &&
    resultado.data()['authUid'] !== acesso.uid
  ) {
    throw new Error(
      "Cadastro do técnico não autorizado.",
    );
  }

  return normalizar({
    ...resultado.data(),
    id: resultado.id,
  } as TecnicoLegado);
}

/* =========================
   TÉCNICO CONECTADO
========================= */

export async function obterTecnicoLogadoFirestore(): Promise<Tecnico | undefined> {
  const acesso = await obterAcesso();

  if (acesso.papel === "administradora") {
    return undefined;
  }

  const resultado = await getDoc(
    doc(colecaoTecnicos, acesso.tecnicoId),
  );

  if (
    !resultado.exists() ||
    resultado.data()['authUid'] !== acesso.uid
  ) {
    throw new Error(
      "Cadastro do técnico não autorizado.",
    );
  }

  return normalizar({
    ...resultado.data(),
    id: resultado.id,
  } as TecnicoLegado);
}

/* =========================
   ATUALIZAR TÉCNICO
========================= */

export async function atualizarTecnicoFirestore(
  tecnico: Tecnico,
  pacientes?: readonly string[],
): Promise<void> {
  exigirAdministradora();

  const referencia = doc(
    colecaoTecnicos,
    tecnico.id,
  );

  const existente = await getDoc(referencia);

  if (!existente.exists()) {
    throw new Error("Técnico não encontrado.");
  }

  const cadastroAtual = existente.data();

  if (
    cadastroAtual['authUid'] &&
    cadastroAtual['usuario'] !== tecnico['usuario']
  ) {
    throw new Error(
      "O usuário de uma conta ativa não pode ser alterado diretamente.",
    );
  }

  await gravarRegistroComVinculos(
    referencia,
    dadosPublicos(tecnico),
    "tecnicoId",
    pacientes,
  );
}

/* =========================
   EXCLUIR TÉCNICO
========================= */

export async function excluirTecnicoFirestore(
  id: string,
): Promise<void> {
  exigirAdministradora();

  await excluirRegistroComVinculos(
    doc(colecaoTecnicos, id),
    "tecnicoId",
  );
}

/* =========================
   ASSOCIAR CONTA DE ACESSO
========================= */

export async function associarContaTecnicoFirestore(
  tecnicoId: string,
  authUid: string,
  usuario: string,
): Promise<void> {
  exigirAdministradora();

  if (
    !tecnicoId.trim() ||
    !authUid.trim() ||
    !usuario.trim() ||
    authUid === ADMIN_UID
  ) {
    throw new Error("Dados de acesso inválidos.");
  }

  const referencia = doc(
    colecaoTecnicos,
    tecnicoId,
  );

  const existente = await getDoc(referencia);

  if (!existente.exists()) {
    throw new Error("Técnico não encontrado.");
  }

  const cadastro = existente.data();

  if (
    cadastro['authUid'] &&
    cadastro['authUid'] !== authUid
  ) {
    throw new Error(
      "Este técnico já possui uma conta de acesso associada.",
    );
  }

  if (cadastro['usuario'] !== usuario) {
    throw new Error(
      "O usuário informado não corresponde ao cadastro.",
    );
  }

  await updateDoc(referencia, {
    authUid,
    usuario,
  });
}
