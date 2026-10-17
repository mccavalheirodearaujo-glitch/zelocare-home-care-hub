import { collection, doc, getDocs, query, where, writeBatch, type DocumentReference } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type Vinculo = { id: string; tecnicoId: string; pacienteId: string };
type Campo = "pacienteId" | "tecnicoId";
const colecao = collection(db, "vinculos");

export async function listarVinculosFirestore(): Promise<Vinculo[]> {
  const resultado = await getDocs(colecao);
  return resultado.docs.map((item) => ({ ...item.data(), id: item.id }) as Vinculo);
}

/** The record and its relationships commit together, or none of them do. */
export async function gravarRegistroComVinculos(
  referencia: DocumentReference,
  dados: Record<string, unknown>,
  campo: Campo,
  selecionados?: readonly string[],
): Promise<void> {
  const lote = writeBatch(db);
  lote.set(referencia, dados, { merge: true });
  if (selecionados !== undefined) {
    const existentes = await getDocs(query(colecao, where(campo, "==", referencia.id)));
    existentes.docs.forEach((item) => lote.delete(item.ref));
    for (const outroId of new Set(selecionados)) {
      const pacienteId = campo === "pacienteId" ? referencia.id : outroId;
      const tecnicoId = campo === "tecnicoId" ? referencia.id : outroId;
      const id = `${encodeURIComponent(tecnicoId)}_${encodeURIComponent(pacienteId)}`;
      lote.set(doc(colecao, id), { tecnicoId, pacienteId });
    }
  }
  await lote.commit();
}

export async function excluirRegistroComVinculos(referencia: DocumentReference, campo: Campo): Promise<void> {
  const existentes = await getDocs(query(colecao, where(campo, "==", referencia.id)));
  const lote = writeBatch(db);
  existentes.docs.forEach((item) => lote.delete(item.ref));
  lote.delete(referencia);
  await lote.commit();
}