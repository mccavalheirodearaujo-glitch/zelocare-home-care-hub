
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

export type Vinculo = {
  id: string;
  tecnicoId: string;
  pacienteId: string;
};

type Campo = "pacienteId" | "tecnicoId";

const colecao = collection(db, "vinculos");

/* =========================
   VERIFICAR ADMINISTRADORA
========================= */

function exigirAdministradora(): void {
  if (auth.currentUser?.uid !== ADMIN_UID) {
    throw new Error(
      "Somente a administradora pode alterar vínculos.",
    );
  }
}

/* =========================
   LISTAR VÍNCULOS
========================= */

export async function listarVinculosFirestore(): Promise<Vinculo[]> {
  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("Sessão não autenticada.");
  }

  if (usuario.uid === ADMIN_UID) {
    const resultado = await getDocs(colecao);

    return resultado.docs.map(
      (item) =>
        ({
          ...item.data(),
          id: item.id,
        }) as Vinculo,
    );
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
    throw new Error(
      "Cadastro do técnico não autorizado.",
    );
  }

  const resultado = await getDocs(
    query(
      colecao,
      where("tecnicoId", "==", tecnicoId),
    ),
  );

  return resultado.docs.map(
    (item) =>
      ({
        ...item.data(),
        id: item.id,
      }) as Vinculo,
  );
}

/* =========================
   SALVAR REGISTRO E VÍNCULOS
========================= */

export async function gravarRegistroComVinculos(
  referencia: DocumentReference,
  dados: Record<string, unknown>,
  campo: Campo,
  selecionados?: readonly string[],
): Promise<void> {
  exigirAdministradora();

  const lote = writeBatch(db);

  lote.set(referencia, dados, { merge: true });

  if (selecionados !== undefined) {
    const existentes = await getDocs(
      query(
        colecao,
        where(campo, "==", referencia.id),
      ),
    );

    existentes.docs.forEach((item) =>
      lote.delete(item.ref),
    );

    for (const outroId of new Set(selecionados)) {
      const pacienteId =
        campo === "pacienteId"
          ? referencia.id
          : outroId;

      const tecnicoId =
        campo === "tecnicoId"
          ? referencia.id
          : outroId;

      const id =
        `${encodeURIComponent(tecnicoId)}_${encodeURIComponent(pacienteId)}`;

      lote.set(doc(colecao, id), {
        tecnicoId,
        pacienteId,
      });
    }
  }

  await lote.commit();
}

/* =========================
   EXCLUIR REGISTRO E VÍNCULOS
========================= */

export async function excluirRegistroComVinculos(
  referencia: DocumentReference,
  campo: Campo,
): Promise<void> {
  exigirAdministradora();

  const existentes = await getDocs(
    query(
      colecao,
      where(campo, "==", referencia.id),
    ),
  );

  const lote = writeBatch(db);

  existentes.docs.forEach((item) =>
    lote.delete(item.ref),
  );

  lote.delete(referencia);

  await lote.commit();
}
