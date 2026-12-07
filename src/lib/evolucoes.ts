
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  type Timestamp,
  type FieldValue,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import {
  compararEvolucoes,
  dataDoAtendimento,
} from "@/lib/ordenacao";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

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
  autorUid?: string;
  registradaEm?: Timestamp;
  atualizadaEm?: Timestamp;
  concluidaEm?: Timestamp | null;
  foto?: string | undefined;
  fotos?: string[];
  assinatura?: string | null;
  coren?: string;
};

type Acesso =
  | { papel: "administradora"; uid: string }
  | { papel: "tecnico"; uid: string; tecnicoId: string };

const CHAVE = "zelocare:evolucoes";
const CHAVE_MENSAGEM = "zelocare:evolucoes-mensagem";

const colecaoEvolucoes = collection(db, "evolucoes");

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

/* =========================
   VERIFICAR VÍNCULO
========================= */

async function verificarVinculo(
  tecnicoId: string,
  pacienteId: string,
): Promise<void> {
  const vinculoId =
    `${encodeURIComponent(tecnicoId)}_${encodeURIComponent(pacienteId)}`;

  const vinculo = await getDoc(
    doc(db, "vinculos", vinculoId),
  );

  if (
    !vinculo.exists() ||
    vinculo.data()['tecnicoId'] !== tecnicoId ||
    vinculo.data()['pacienteId'] !== pacienteId
  ) {
    throw new Error(
      "Este paciente não está vinculado ao técnico.",
    );
  }
}

/* =========================
   FUNÇÕES LOCAIS EXISTENTES
========================= */

function lerSalvas(): Evolucao[] {
  if (typeof window === "undefined") return [];

  try {
    return JSON.parse(
      window.localStorage.getItem(CHAVE) ?? "[]",
    ) as Evolucao[];
  } catch {
    return [];
  }
}

export function listarEvolucoes(): Evolucao[] {
  return lerSalvas().sort(compararEvolucoes);
}

export function dataParaNumero(
  data: string,
): number | null {
  return dataDoAtendimento(data);
}

export function listarEvolucoesDoPaciente(
  pacienteId: string,
): Evolucao[] {
  return listarEvolucoes()
    .filter(
      (evolucao) => evolucao.pacienteId === pacienteId,
    )
    .sort(compararEvolucoes);
}

export function buscarEvolucao(
  id: string,
): Evolucao | undefined {
  return listarEvolucoes().find(
    (evolucao) => evolucao.id === id,
  );
}

export function salvarEvolucao(
  evolucao: Omit<Evolucao, "id" | "criadaEm">,
): Evolucao {
  const nova = {
    ...evolucao,
    id: `e-${Date.now()}`,
    criadaEm: Date.now(),
  };

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify([...lerSalvas(), nova]),
  );

  return nova;
}

export function atualizarEvolucao(
  evolucao: Evolucao,
): void {
  const atuais = lerSalvas();

  const existe = atuais.some(
    (item) => item.id === evolucao.id,
  );

  window.localStorage.setItem(
    CHAVE,
    JSON.stringify(
      existe
        ? atuais.map((item) =>
            item.id === evolucao.id ? evolucao : item,
          )
        : [...atuais, evolucao],
    ),
  );
}

/* =========================
   MENSAGENS
========================= */

export function definirMensagemEvolucoes(
  mensagem: string,
): void {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(
      CHAVE_MENSAGEM,
      mensagem,
    );
  }
}

export function consumirMensagemEvolucoes(): string {
  if (typeof window === "undefined") return "";

  const mensagem =
    window.sessionStorage.getItem(CHAVE_MENSAGEM) ?? "";

  window.sessionStorage.removeItem(CHAVE_MENSAGEM);

  return mensagem;
}

/* =========================
   PREPARAR DADOS
========================= */

function validarFotos(fotos: string[] = []): string[] {
  if (!Array.isArray(fotos) || fotos.length > 3 || fotos.some(f =>
    typeof f !== "string" || f.length > 180000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(f))) {
    throw new Error("Fotos inválidas. Inclua até três imagens comprimidas.");
  }
  return fotos;
}

function assinaturaDoCadastro(valor: unknown): string {
  if (typeof valor !== "string" || valor.length > 150000 || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(valor)) {
    throw new Error("Cadastre sua assinatura em Minha Assinatura antes de concluir a evolução.");
  }
  return valor;
}

function dadosParaFirestore(evolucao: Omit<Evolucao, "id" | "criadaEm"> | Evolucao) {
  const { foto: _foto, assinatura: _assinatura, coren: _coren, ...dados } = evolucao;
  return Object.fromEntries(Object.entries({ ...dados, fotos: validarFotos(dados.fotos) })
    .filter(([, valor]) => valor !== undefined));
}

/* =========================
   CRIAR EVOLUÇÃO
========================= */

export async function salvarEvolucaoFirestore(
  evolucao: Omit<Evolucao, "id" | "criadaEm">,
): Promise<Evolucao> {
  const acesso = await obterAcesso();

  let dados = { ...evolucao };
  let assinatura: string | null = null;
  let coren = "";

  if (acesso.papel === "tecnico") {
    await verificarVinculo(
      acesso.tecnicoId,
      evolucao.pacienteId,
    );

    const cadastro = await getDoc(
      doc(db, "tecnicos", acesso.tecnicoId),
    );

    const paciente = await getDoc(
      doc(db, "pacientes", evolucao.pacienteId),
    );

    if (!cadastro.exists() || !paciente.exists()) {
      throw new Error(
        "Não foi possível identificar o técnico ou o paciente.",
      );
    }

    if (evolucao.status === "Concluída") {
      assinatura = assinaturaDoCadastro(cadastro.data()["assinatura"]);
      coren = String(cadastro.data()["coren"] ?? "");
    }

    dados = {
      ...dados,
      tecnicoId: acesso.tecnicoId,
      tecnico: cadastro.data()['nome'],
      paciente: paciente.data()['nome'],
    };
  }

  const referencia = doc(colecaoEvolucoes);

  const nova: Evolucao = {
    ...dados,
    id: referencia.id,
    criadaEm: Date.now(),
    autorUid: acesso.uid,
  };

  const registro = {
    ...dadosParaFirestore(nova),
    assinatura,
    coren,
    registradaEm: serverTimestamp(),
    atualizadaEm: serverTimestamp(),
    concluidaEm: nova.status === "Concluída" ? serverTimestamp() : null,
  };

  const pacienteRef = doc(db, "pacientes", nova.pacienteId);

  if (acesso.papel === "administradora") {
    await runTransaction(db, async (transacao) => {
      const paciente = await transacao.get(pacienteRef);
      if (!paciente.exists()) throw new Error("Paciente não encontrado.");
      transacao.update(pacienteRef, { possuiEvolucoes: true });
      transacao.set(referencia, registro);
    });
  } else {
    const controle = doc(db, "controleEvolucoes", acesso.tecnicoId);
    await runTransaction(db, async (transacao) => {
      const pendencia = await transacao.get(controle);
      if (pendencia.exists() && pendencia.data()['evolucaoAbertaId'] !== "") {
        throw new Error("Você possui uma evolução em aberto. Conclua o registro anterior para iniciar uma nova evolução.");
      }
      const paciente = await transacao.get(pacienteRef);
      if (!paciente.exists()) throw new Error("Paciente não encontrado.");
      transacao.update(pacienteRef, { possuiEvolucoes: true });
      transacao.set(referencia, registro);
      if (nova.status === "Aberta") {
        transacao.set(controle, {
          tecnicoId: acesso.tecnicoId,
          evolucaoAbertaId: referencia.id,
        });
      }
    });
  }

  const salvo = await getDoc(referencia);
  return { ...salvo.data(), id: referencia.id } as Evolucao;
}

/* =========================
   LISTAR EVOLUÇÕES
========================= */

export async function listarEvolucoesFirestore(): Promise<Evolucao[]> {
  const acesso = await obterAcesso();

  if (acesso.papel === "administradora") {
    const resultado = await getDocs(colecaoEvolucoes);
    return resultado.docs
      .map((documento) => ({ ...documento.data(), id: documento.id }) as Evolucao)
      .sort(compararEvolucoes);
  }

  const vinculos = await getDocs(
    query(collection(db, "vinculos"), where("tecnicoId", "==", acesso.tecnicoId)),
  );

  const pacientesIds = [...new Set(
    vinculos.docs.map((item) => item.data()['pacienteId'])
      .filter((id): id is string => typeof id === "string" && /^[a-zA-Z0-9-]+$/.test(id)),
  )];

  const resultados = await Promise.all(
    pacientesIds.map(async (pacienteId) => {
      await verificarVinculo(acesso.tecnicoId, pacienteId);
      return getDocs(query(
        colecaoEvolucoes,
        where("pacienteId", "==", pacienteId),
        where("tecnicoId", "==", acesso.tecnicoId),
        where("autorUid", "==", acesso.uid),
      ));
    }),
  );

  if (auth.currentUser?.uid !== acesso.uid) {
    throw new Error("A sessão foi alterada.");
  }

  return resultados.flatMap((resultado) =>
    resultado.docs.map((documento) => ({ ...documento.data(), id: documento.id }) as Evolucao),
  ).sort(compararEvolucoes);
}

/* =========================
   EVOLUÇÕES DO PACIENTE
========================= */

export async function listarEvolucoesDoPacienteFirestore(
  pacienteId: string,
): Promise<Evolucao[]> {
  const acesso = await obterAcesso();

  if (acesso.papel === "tecnico") {
    await verificarVinculo(
      acesso.tecnicoId,
      pacienteId,
    );
  }

  const consulta =
    acesso.papel === "administradora"
      ? query(
          colecaoEvolucoes,
          where("pacienteId", "==", pacienteId),
        )
      : query(
          colecaoEvolucoes,
          where("pacienteId", "==", pacienteId),
          where("tecnicoId", "==", acesso.tecnicoId),
          where("autorUid", "==", acesso.uid),
        );

  const resultado = await getDocs(consulta);

  return resultado.docs
    .map(
      (item) =>
        ({
          ...item.data(),
          id: item.id,
        }) as Evolucao,
    )
    .sort(compararEvolucoes);
}

/* =========================
   BUSCAR EVOLUÇÃO
========================= */

export async function buscarEvolucaoFirestore(
  id: string,
): Promise<Evolucao | undefined> {
  const acesso = await obterAcesso();

  const resultado = await getDoc(
    doc(colecaoEvolucoes, id),
  );

  if (!resultado.exists()) {
    return undefined;
  }

  const evolucao = {
    ...resultado.data(),
    id: resultado.id,
  } as Evolucao;

  if (acesso.papel === "tecnico") {
    if (
      evolucao.tecnicoId !== acesso.tecnicoId ||
      evolucao.autorUid !== acesso.uid
    ) {
      throw new Error(
        "Você não possui acesso a esta evolução.",
      );
    }

    await verificarVinculo(
      acesso.tecnicoId,
      evolucao.pacienteId,
    );
  }

  return evolucao;
}

/* =========================
   ATUALIZAR EVOLUÇÃO
========================= */

export async function atualizarEvolucaoFirestore(
  evolucao: Evolucao,
): Promise<void> {
  const acesso = await obterAcesso();

  const referencia = doc(
    colecaoEvolucoes,
    evolucao.id,
  );

  if (acesso.papel === "administradora") {
    await runTransaction(db, async (transacao) => {
      const registro = await transacao.get(referencia);

      if (!registro.exists()) {
        throw new Error("Evolução não encontrada.");
      }

      const dados: Record<string, string | string[] | number | Timestamp | FieldValue | null> =
  dadosParaFirestore(evolucao);

      delete dados['autorUid'];
      delete dados['registradaEm'];
      delete dados['criadaEm'];
      delete dados['atualizadaEm'];
      delete dados['concluidaEm'];
      const anterior = registro.data();
      if (anterior['autorUid'] !== ADMIN_UID || anterior['status'] !== "Aberta") {
        throw new Error("Registros de técnicos devem ser concluídos pelo autor. Correções administrativas exigem um adendo.");
      }
      dados['atualizadaEm'] = serverTimestamp();
      if (anterior['status'] !== evolucao.status) {
        dados['concluidaEm'] = evolucao.status === "Concluída" ? serverTimestamp() : null;
      }

      const pacienteRef = doc(db, "pacientes", evolucao.pacienteId);
      const paciente = await transacao.get(pacienteRef);
      if (!paciente.exists()) throw new Error("Paciente não encontrado.");
      transacao.update(pacienteRef, { possuiEvolucoes: true });
      transacao.update(referencia, dados);
    });

    return;
  }

  await runTransaction(db, async (transacao) => {
    const registro = await transacao.get(referencia);

    if (!registro.exists()) {
      throw new Error("Evolução não encontrada.");
    }

    const atual = {
      ...registro.data(),
      id: registro.id,
    } as Evolucao;

    if (
      atual.tecnicoId !== acesso.tecnicoId ||
      atual.autorUid !== acesso.uid
    ) {
      throw new Error(
        "Você não pode alterar esta evolução.",
      );
    }

    if (atual.status !== "Aberta") {
      throw new Error(
        "Evoluções concluídas não podem ser alteradas pelo técnico.",
      );
    }

    const vinculoId =
      `${encodeURIComponent(acesso.tecnicoId)}_${encodeURIComponent(atual.pacienteId)}`;

    const vinculo = await transacao.get(
      doc(db, "vinculos", vinculoId),
    );

    if (
      !vinculo.exists() ||
      vinculo.data()['tecnicoId'] !== acesso['tecnicoId'] ||
      vinculo.data()['pacienteId'] !== atual['pacienteId']
    ) {
      throw new Error(
        "O paciente não está mais vinculado ao técnico.",
      );
    }

    const controle = doc(db, "controleEvolucoes", acesso.tecnicoId);
    const pendencia = await transacao.get(controle);
    if (!pendencia.exists() || pendencia.data()['evolucaoAbertaId'] !== atual.id) {
      throw new Error("Controle de evolução inconsistente. Contate a administração.");
    }
    if (evolucao.data !== atual.data || evolucao.turno !== atual.turno) {
      throw new Error("A data e o turno do atendimento não podem ser alterados.");
    }

    let assinatura: string | null = null;
    let coren = "";
    if (evolucao.status === "Concluída") {
      const cadastro = await transacao.get(doc(db, "tecnicos", acesso.tecnicoId));
      assinatura = assinaturaDoCadastro(cadastro.data()?.["assinatura"]);
      coren = String(cadastro.data()?.["coren"] ?? "");
    }
    transacao.update(referencia, {
      fotos: validarFotos(evolucao.fotos),
      assinatura,
      coren,
      descricao: evolucao.descricao,
      status: evolucao.status,
      atualizadaEm: serverTimestamp(),
      concluidaEm: evolucao.status === "Concluída" ? serverTimestamp() : null,
    });
    if (evolucao.status === "Concluída") {
      transacao.update(controle, { evolucaoAbertaId: "" });
    }
  });
}