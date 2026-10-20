import type { Evolucao } from "@/lib/evolucoes";
import { buscarPacienteFirestore } from "@/lib/pacientes";
import { buscarTecnicoFirestore, type Tecnico } from "@/lib/tecnicos";
import { dataDoAtendimento } from "@/lib/ordenacao";

/*
  Gera relatórios A4 de evoluções a partir dos registros do Firestore.
  Somente leitura: nenhum dado é alterado. Técnicos ainda não possuem
  assinatura cadastrada, por isso é impressa uma área para assinatura manual.
*/

const VERDE: [number, number, number] = [30, 130, 85];
const CINZA: [number, number, number] = [100, 110, 105];
const MARGEM = 18;

type Pdf = InstanceType<typeof import("jspdf").jsPDF>;

function desenharCabecalho(pdf: Pdf): number {
  const largura = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(...VERDE);
  pdf.rect(0, 0, largura, 4, "F");
  pdf.setTextColor(...VERDE);
  pdf.setFont("helvetica", "bold").setFontSize(15).text("Zelo e Cuidado", MARGEM, 16);
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(...CINZA);
  pdf.text("ZeloCare — Sistema de Gerenciamento para Serviços de Home Care", MARGEM, 21);
  pdf.setDrawColor(...VERDE).setLineWidth(0.4).line(MARGEM, 25, largura - MARGEM, 25);
  return 33;
}

function desenharRodapes(pdf: Pdf) {
  const largura = pdf.internal.pageSize.getWidth();
  const altura = pdf.internal.pageSize.getHeight();
  const total = pdf.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    pdf.setPage(p);
    pdf.setDrawColor(200, 210, 205).setLineWidth(0.2).line(MARGEM, altura - 14, largura - MARGEM, altura - 14);
    pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(...CINZA);
    pdf.text("ZeloCare — Zelo e Cuidado", MARGEM, altura - 9);
    pdf.text(`Página ${p} de ${total}`, largura - MARGEM, altura - 9, { align: "right" });
  }
}

/* Relatório em tabela (Pacientes e Técnicos), com o mesmo padrão visual. */
export async function gerarPdfTabela(
  titulo: string,
  colunas: { titulo: string; largura: number }[],
  linhas: string[][],
  arquivo: string,
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const largura = pdf.internal.pageSize.getWidth();
  const limite = pdf.internal.pageSize.getHeight() - 22;
  const util = largura - MARGEM * 2;
  const soma = colunas.reduce((t, c) => t + c.largura, 0);
  const ws = colunas.map((c) => (c.largura / soma) * util);
  let y = desenharCabecalho(pdf);
  pdf.setFont("helvetica", "bold").setFontSize(14).setTextColor(20, 20, 20).text(titulo, MARGEM, y);
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(...CINZA);
  pdf.text(`${linhas.length} registro(s) — emitido em ${new Date().toLocaleString("pt-BR")}`, MARGEM, y + 6);
  y += 13;
  const cabecalhoTabela = () => {
    pdf.setFillColor(...VERDE).rect(MARGEM, y - 5, util, 8, "F");
    pdf.setFont("helvetica", "bold").setFontSize(9).setTextColor(255, 255, 255);
    let x = MARGEM + 2;
    colunas.forEach((c, i) => {
      pdf.text(c.titulo, x, y);
      x += ws[i]!;
    });
    y += 7;
  };
  cabecalhoTabela();
  linhas.forEach((linha, n) => {
    pdf.setFont("helvetica", "normal").setFontSize(9);
    const partes = linha.map((v, i) => pdf.splitTextToSize(v || "—", ws[i]! - 4) as string[]);
    const h = Math.max(...partes.map((p) => p.length)) * 4.5 + 3;
    if (y + h > limite) {
      pdf.addPage();
      y = desenharCabecalho(pdf);
      cabecalhoTabela();
    }
    if (n % 2) pdf.setFillColor(242, 248, 245).rect(MARGEM, y - 4, util, h, "F");
    pdf.setTextColor(20, 20, 20);
    let x = MARGEM + 2;
    partes.forEach((p, i) => {
      pdf.text(p, x, y);
      x += ws[i]!;
    });
    y += h;
  });
  desenharRodapes(pdf);
  pdf.save(`zelocare_${arquivo}_${new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")}.pdf`);
}

function cronologico(a: Evolucao, b: Evolucao) {
  return (dataDoAtendimento(a.data) ?? 0) - (dataDoAtendimento(b.data) ?? 0) || (a.criadaEm ?? 0) - (b.criadaEm ?? 0);
}

export async function gerarPdfEvolucoes(evolucoes: Evolucao[], periodo?: { inicio: string; fim: string }) {
  if (!evolucoes.length) throw new Error("SEM_EVOLUCOES");
  const pacienteId = evolucoes[0]!.pacienteId;
  const lista = evolucoes.filter((e) => e.pacienteId === pacienteId).sort(cronologico);
  const paciente = await buscarPacienteFirestore(pacienteId);
  const idsTecnicos = [...new Set(lista.map((e) => e.tecnicoId))];
  const tecnicos = new Map<string, Tecnico | undefined>();
  await Promise.all(idsTecnicos.map(async (id) => tecnicos.set(id, await buscarTecnicoFirestore(id))));

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const largura = pdf.internal.pageSize.getWidth();
  const altura = pdf.internal.pageSize.getHeight();
  const util = largura - MARGEM * 2;
  const limite = altura - 22;
  const titulo = periodo ? "Relatório de Evoluções por Período" : "Relatório de Evolução";
  let y = 0;

  const cabecalho = () => {
    y = desenharCabecalho(pdf);
  };
  const garantir = (espaco: number) => {
    if (y + espaco > limite) {
      pdf.addPage();
      cabecalho();
    }
  };
  const linhaCampo = (rotulo: string, valor: string, x: number, larg: number) => {
    pdf.setFont("helvetica", "bold").setFontSize(8).setTextColor(...CINZA).text(rotulo.toUpperCase(), x, y);
    pdf.setFont("helvetica", "normal").setFontSize(10.5).setTextColor(20, 20, 20);
    const linhas = pdf.splitTextToSize(valor || "—", larg) as string[];
    pdf.text(linhas, x, y + 5);
    return 5 + linhas.length * 5;
  };
  const par = (a: [string, string], b: [string, string]) => {
    garantir(16);
    const metade = util / 2 - 3;
    const h = Math.max(linhaCampo(a[0], a[1], MARGEM, metade), linhaCampo(b[0], b[1], MARGEM + util / 2 + 3, metade));
    y += h + 3;
  };

  cabecalho();
  pdf.setFont("helvetica", "bold").setFontSize(14).setTextColor(20, 20, 20).text(titulo, MARGEM, y);
  y += 9;
  par(["Paciente", paciente?.nome ?? lista[0]!.paciente], ["CPF", paciente?.cpf ?? ""]);
  if (periodo) par(["Data inicial", periodo.inicio], ["Data final", periodo.fim]);
  if (periodo) par(["Total de evoluções", String(lista.length)], ["Emitido em", new Date().toLocaleDateString("pt-BR")]);

  lista.forEach((ev, i) => {
    const tecnico = tecnicos.get(ev.tecnicoId);
    const nomeTecnico = tecnico?.nome ?? ev.tecnico;
    const coren = tecnico?.coren ?? "";
    garantir(40);
    y += 2;
    pdf.setFillColor(232, 245, 238).rect(MARGEM, y - 5, util, 8, "F");
    pdf.setFont("helvetica", "bold").setFontSize(10.5).setTextColor(...VERDE);
    pdf.text(periodo ? `Evolução ${i + 1} de ${lista.length}` : "Dados da evolução", MARGEM + 2, y);
    y += 9;
    par(["Data", ev.data], ["Turno", ev.turno]);
    par(["Técnico responsável", nomeTecnico], ["COREN", coren]);
    par(["Status", ev.status], ["Registrada em", ev.criadaEm ? new Date(ev.criadaEm).toLocaleString("pt-BR") : ""]);

    garantir(14);
    pdf.setFont("helvetica", "bold").setFontSize(8).setTextColor(...CINZA).text("DESCRIÇÃO DA EVOLUÇÃO", MARGEM, y);
    y += 5;
    pdf.setFont("helvetica", "normal").setFontSize(10.5).setTextColor(20, 20, 20);
    for (const linha of pdf.splitTextToSize(ev.descricao || "—", util) as string[]) {
      garantir(6);
      pdf.text(linha, MARGEM, y);
      y += 5;
    }

    garantir(30);
    y += 14;
    const xa = MARGEM + util / 2 - 40;
    pdf.setDrawColor(60, 60, 60).setLineWidth(0.3).line(xa, y, xa + 80, y);
    pdf.setFontSize(9).setTextColor(20, 20, 20).text(nomeTecnico, xa + 40, y + 5, { align: "center" });
    pdf.setTextColor(...CINZA).text(`COREN: ${coren || "não informado"} — Assinatura do profissional`, xa + 40, y + 10, {
      align: "center",
    });
    y += 18;
    if (i < lista.length - 1) {
      pdf.setDrawColor(200, 210, 205).setLineWidth(0.2).line(MARGEM, y, largura - MARGEM, y);
      y += 8;
    }
  });

  desenharRodapes(pdf);

  const nome = (paciente?.nome ?? "paciente").normalize("NFD").replace(/[^\w]+/g, "_").toLowerCase();
  const sufixo = periodo ? `${periodo.inicio}_a_${periodo.fim}`.replace(/\//g, "-") : lista[0]!.data.replace(/\//g, "-");
  pdf.save(`zelocare_evolucoes_${nome}_${sufixo}.pdf`);
}
