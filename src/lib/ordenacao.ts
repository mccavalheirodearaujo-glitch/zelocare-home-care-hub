const nomes = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

/** Returns a copy so ordering never mutates stored records. */
export function ordenarPorNome<T extends { nome: string }>(registros: readonly T[]): T[] {
  return [...registros].sort((a, b) => nomes.compare(a.nome ?? "", b.nome ?? ""));
}

/** Cloud records take precedence; legacy browser records remain available. */
export function combinarPorNome<T extends { id: string; nome: string }>(locais: T[], remotos: T[]): T[] {
  const mapa = new Map(locais.map((registro) => [registro.id, registro]));
  remotos.forEach((registro) => mapa.set(registro.id, registro));
  return ordenarPorNome([...mapa.values()]);
}

export function dataDoAtendimento(data: string): number | null {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data);
  if (!partes) return null;
  const dia = Number(partes[1]);
  const mes = Number(partes[2]);
  const ano = Number(partes[3]);
  const valor = new Date(ano, mes - 1, dia);
  if (valor.getFullYear() !== ano || valor.getMonth() !== mes - 1 || valor.getDate() !== dia) return null;
  return valor.getTime();
}

export function compararEvolucoes(
  a: { data: string; criadaEm: number },
  b: { data: string; criadaEm: number },
): number {
  const porData = (dataDoAtendimento(b.data) ?? 0) - (dataDoAtendimento(a.data) ?? 0);
  return porData || (b.criadaEm ?? 0) - (a.criadaEm ?? 0);
}