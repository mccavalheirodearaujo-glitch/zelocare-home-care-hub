function salvos(): Tecnico[] {
  return (ler(CHAVE) as TecnicoLegado[]).map(normalizar);
}

export function listarTecnicos(): Tecnico[] {
  const cadastrados = salvos();
  const idsCadastrados = new Set(cadastrados.map((tecnico) => tecnico.id));
  const excluidos = new Set(ler(EXCLUIDOS) as string[]);
  const ficticiosDisponiveis = tecnicosFicticios.filter(
    (tecnico) => !idsCadastrados.has(tecnico.id) && !excluidos.has(tecnico.id),
  );
  return [...cadastrados.slice().reverse(), ...ficticiosDisponiveis];
}

export function buscarTecnico(id: string): Tecnico | undefined {
  return listarTecnicos().find((tecnico) => tecnico.id === id);
}

export function salvarTecnico(tecnico: Omit<Tecnico, "id">): Tecnico {
  const novo: Tecnico = { ...tecnico, id: `t-${Date.now()}` };
  const atuais = salvos();
  window.localStorage.setItem(CHAVE, JSON.stringify([...atuais, novo]));
  return novo;
}

export function atualizarTecnico(tecnico: Tecnico) {
  const atuais = salvos();
  const existeNosSalvos = atuais.some((item) => item.id === tecnico.id);
  const atualizados = existeNosSalvos
    ? atuais.map((item) => (item.id === tecnico.id ? tecnico : item))
    : [...atuais, tecnico];
  window.localStorage.setItem(CHAVE, JSON.stringify(atualizados));
}

export function excluirTecnico(id: string) {
  const atuais = salvos().filter((tecnico) => tecnico.id !== id);
  window.localStorage.setItem(CHAVE, JSON.stringify(atuais));
  if (tecnicosFicticios.some((tecnico) => tecnico.id === id)) {
    const excluidos = ler(EXCLUIDOS) as string[];
    if (!excluidos.includes(id)) window.localStorage.setItem(EXCLUIDOS, JSON.stringify([...excluidos, id]));
  }
  removerVinculosDoTecnico(id);
}

export function definirMensagemTecnicos(texto: string) {
  window.sessionStorage.setItem(MENSAGEM, texto);
}
export function consumirMensagemTecnicos() {
  const texto = window.sessionStorage.getItem(MENSAGEM) ?? "";
  window.sessionStorage.removeItem(MENSAGEM);
  return texto;
}

export function listarVinculosTecnicoPaciente(): VinculoTecnicoPaciente[] {
  if (typeof window === "undefined") return [];
  try {
    const bruto = window.localStorage.getItem(CHAVE_VINCULOS);
    return bruto ? (JSON.parse(bruto) as VinculoTecnicoPaciente[]) : [];
  } catch {
    return [];
  }
}

export function vincularTecnicoPaciente(tecnicoId: string, pacienteId: string): VinculoTecnicoPaciente {
  const atuais = listarVinculosTecnicoPaciente();
  const existente = atuais.find((vinculo) => vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId);
  if (existente) return existente;
  const novo: VinculoTecnicoPaciente = {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tecnicoId,
    pacienteId,
  };
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify([...atuais, novo]));
  return novo;
}

export function desvincularTecnicoPaciente(tecnicoId: string, pacienteId: string): void {
  const restantes = listarVinculosTecnicoPaciente().filter(
    (vinculo) => !(vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId),
  );
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

export function listarPacientesDoTecnico(tecnicoId: string): string[] {
  return listarVinculosTecnicoPaciente()
    .filter((vinculo) => vinculo.tecnicoId === tecnicoId)
    .map((vinculo) => vinculo.pacienteId);
}

export function listarTecnicosDoPaciente(pacienteId: string): string[] {
  return listarVinculosTecnicoPaciente()
    .filter((vinculo) => vinculo.pacienteId === pacienteId)
    .map((vinculo) => vinculo.tecnicoId);
}

export function tecnicoEstaVinculadoAoPaciente(tecnicoId: string, pacienteId: string): boolean {
  return listarVinculosTecnicoPaciente().some(
    (vinculo) => vinculo.tecnicoId === tecnicoId && vinculo.pacienteId === pacienteId,
  );
}

export function removerVinculosDoTecnico(tecnicoId: string): void {
  if (typeof window === "undefined") return;
  const restantes = listarVinculosTecnicoPaciente().filter((vinculo) => vinculo.tecnicoId !== tecnicoId);
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

export function removerVinculosDoPaciente(pacienteId: string): void {
  if (typeof window === "undefined") return;
  const restantes = listarVinculosTecnicoPaciente().filter((vinculo) => vinculo.pacienteId !== pacienteId);
  window.localStorage.setItem(CHAVE_VINCULOS, JSON.stringify(restantes));
}

/* FUNÇÕES FIRESTORE — só serão utilizadas quando adaptarmos as telas. */
const colecaoTecnicos = collection(db, "tecnicos");

// Nunca grave a senha no Firestore. O Firebase Authentication gerencia autenticação.
function dadosPublicos(tecnico: Omit<Tecnico, "id"> | Tecnico) {
  const { senha: _senha, ...dados } = tecnico;
  return Object.fromEntries(Object.entries(dados).filter(([, valor]) => valor !== undefined));
}

export async function salvarTecnicoFirestore(tecnico: Omit<Tecnico, "id">): Promise<Tecnico> {
  const referencia = doc(colecaoTecnicos);
  const novo: Tecnico = { ...tecnico, id: referencia.id };
  await setDoc(referencia, dadosPublicos(novo));
  return novo;
}

export async function listarTecnicosFirestore(): Promise<Tecnico[]> {
  const resultado = await getDocs(colecaoTecnicos);
  return resultado.docs.map((documento) => ({
    ...normalizar({ ...documento.data(), id: documento.id } as TecnicoLegado),
    senha: "",
  }));
}

export async function buscarTecnicoFirestore(id: string): Promise<Tecnico | undefined> {
  const resultado = await getDoc(doc(colecaoTecnicos, id));
  return resultado.exists()
    ? { ...normalizar({ ...resultado.data(), id: resultado.id } as TecnicoLegado), senha: "" }
    : undefined;
}

export async function atualizarTecnicoFirestore(tecnico: Tecnico): Promise<void> {
  await setDoc(doc(colecaoTecnicos, tecnico.id), dadosPublicos(tecnico));
}

export async function excluirTecnicoFirestore(id: string): Promise<void> {
  await deleteDoc(doc(colecaoTecnicos, id));
}
