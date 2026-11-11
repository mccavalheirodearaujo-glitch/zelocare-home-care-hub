/** Browser-safe contracts; deployed Firestore rules must enforce the same boundaries. */
export type IdentidadeTecnico = { uid: string; tecnicoId: string };

export function identificarTecnico(
  uid: string,
  claims: Record<string, unknown>,
  cadastro: { id: string; authUid?: string },
): IdentidadeTecnico | undefined {
  if (!uid || claims["papel"] !== "tecnico") return undefined;
  const tecnicoId = claims["tecnicoId"];
  if (typeof tecnicoId !== "string" || !tecnicoId || tecnicoId !== cadastro.id || cadastro.authUid !== uid) {
    return undefined;
  }
  return { uid, tecnicoId };
}

export function podeRegistrarAtendimento(
  identidade: IdentidadeTecnico,
  pacienteId: string,
  vinculos: readonly { tecnicoId: string; pacienteId: string }[],
): boolean {
  return Boolean(identidade.uid && identidade.tecnicoId && pacienteId) && vinculos.some(
    (vinculo) => vinculo.tecnicoId === identidade.tecnicoId && vinculo.pacienteId === pacienteId,
  );
}

export function podeConsultarEvolucaoPropria(
  identidade: IdentidadeTecnico,
  evolucao: { tecnicoId: string; autorUid?: string },
): boolean {
  return Boolean(identidade.uid && identidade.tecnicoId) && evolucao.tecnicoId === identidade.tecnicoId &&
    (evolucao.autorUid === undefined || evolucao.autorUid === identidade.uid);
}

export function podeAlterarEvolucaoComoTecnico(
  identidade: IdentidadeTecnico,
  evolucao: { tecnicoId: string; autorUid?: string; status: string },
): boolean {
  return evolucao.status === "Aberta" && podeConsultarEvolucaoPropria(identidade, evolucao);
}