
import type { Evolucao } from "@/lib/evolucoes";
import { buscarPacienteFirestore, type Paciente } from "@/lib/pacientes";
import { buscarTecnicoFirestore, type Tecnico } from "@/lib/tecnicos";
import { dataDoAtendimento } from "@/lib/ordenacao";

const VERDE: [number, number, number] = [30, 130, 85];
const CINZA: [number, number, number] = [100, 110, 105];
const MARGEM = 18;

type Pdf = InstanceType<typeof import("jspdf").jsPDF>;

function desenharCabecalho(pdf: Pdf): number {
  const largura = pdf.internal.pageSize.getWidth();

  pdf.setFillColor(...VERDE);
  pdf.rect(0, 0, largura, 4, "F");

  pdf.setTextColor(...VERDE);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text("Zelo e Cuidado", MARGEM, 16);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...CINZA);

  pdf.text(
    "ZeloCare — Sistema de Gerenciamento para Serviços de Home Care",
    MARGEM,
    21,
  );

  pdf.setDrawColor(...VERDE);
  pdf.setLineWidth(0.4);
  pdf.line(MARGEM, 25, largura - MARGEM, 25);

  return 33;
}

function desenharRodapes(pdf: Pdf) {
  const largura = pdf.internal.pageSize.getWidth();
  const altura = pdf.internal.pageSize.getHeight();
  const total = pdf.getNumberOfPages();

  for (let p = 1; p <= total; p++) {
    pdf.setPage(p);

    pdf.setDrawColor(200, 210, 205);
    pdf.setLineWidth(0.2);

    pdf.line(
      MARGEM,
      altura - 14,
      largura - MARGEM,
      altura - 14,
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...CINZA);

    pdf.text(
      "ZeloCare — Zelo e Cuidado",
      MARGEM,
      altura - 9,
    );

    pdf.text(
      `Página ${p} de ${total}`,
      largura - MARGEM,
      altura - 9,
      { align: "right" },
    );
  }
}

// EXPORTAÇÃO DAS LISTAS DE PACIENTES E TÉCNICOS

export async function gerarPdfTabela(
  titulo: string,
  colunas: { titulo: string; largura: number }[],
  linhas: string[][],
  arquivo: string,
) {
  const { jsPDF } = await import("jspdf");

  const pdf = new jsPDF({
    unit: "mm",
    format: "a4",
    orientation: "landscape",
  });

  const largura = pdf.internal.pageSize.getWidth();
  const limite = pdf.internal.pageSize.getHeight() - 22;
  const util = largura - MARGEM * 2;

  const soma = colunas.reduce(
    (t, c) => t + c.largura,
    0,
  );

  const ws = colunas.map(
    (c) => (c.largura / soma) * util,
  );

  let y = desenharCabecalho(pdf);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(20, 20, 20);
  pdf.text(titulo, MARGEM, y);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...CINZA);

  pdf.text(
    `${linhas.length} registro(s) — emitido em ${new Date().toLocaleString("pt-BR")}`,
    MARGEM,
    y + 6,
  );

  y += 13;

  const cabecalhoTabela = () => {
    pdf.setFillColor(...VERDE);
    pdf.rect(MARGEM, y - 5, util, 8, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(255, 255, 255);

    let x = MARGEM + 2;

    colunas.forEach((c, i) => {
      pdf.text(c.titulo, x, y);
      x += ws[i]!;
    });

    y += 7;
  };

  cabecalhoTabela();

  linhas.forEach((linha, n) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);

    const partes = linha.map(
      (v, i) =>
        pdf.splitTextToSize(
          v || "—",
          ws[i]! - 4,
        ) as string[],
    );

    const h =
      Math.max(...partes.map((p) => p.length)) * 4.5 + 3;

    if (y + h > limite) {
      pdf.addPage();
      y = desenharCabecalho(pdf);
      cabecalhoTabela();
    }

    if (n % 2) {
      pdf.setFillColor(242, 248, 245);
      pdf.rect(MARGEM, y - 4, util, h, "F");
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(20, 20, 20);

    let x = MARGEM + 2;

    partes.forEach((p, i) => {
      pdf.text(p, x, y);
      x += ws[i]!;
    });

    y += h;
  });

  desenharRodapes(pdf);

  pdf.save(
    `zelocare_${arquivo}_${new Date()
      .toLocaleDateString("pt-BR")
      .replace(/\//g, "-")}.pdf`,
  );
}

// ORDENAÇÃO CRONOLÓGICA

function cronologico(a: Evolucao, b: Evolucao) {
  return (
    (dataDoAtendimento(a.data) ?? 0) -
      (dataDoAtendimento(b.data) ?? 0) ||
    (a.criadaEm ?? 0) - (b.criadaEm ?? 0)
  );
}

// EXPORTAÇÃO DAS EVOLUÇÕES

export async function gerarPdfEvolucoes(
  evolucoes: Evolucao[],
  periodo?: { inicio: string; fim: string },
) {
  if (!evolucoes.length) {
    throw new Error("SEM_EVOLUCOES");
  }

  const pacienteId = evolucoes[0]!.pacienteId;

  const lista = evolucoes
    .filter((e) => e.pacienteId === pacienteId)
    .sort(cronologico);

  const paciente = await buscarPacienteFirestore(pacienteId);

  const idsTecnicos = [
    ...new Set(lista.map((e) => e.tecnicoId)),
  ];

  const tecnicos = new Map<string, Tecnico | undefined>();

  await Promise.all(
    idsTecnicos.map(async (id) => {
      tecnicos.set(
        id,
        await buscarTecnicoFirestore(id),
      );
    }),
  );

  const { jsPDF } = await import("jspdf");

  const pdf = new jsPDF({
    unit: "mm",
    format: "a4",
  });

  const largura = pdf.internal.pageSize.getWidth();
  const altura = pdf.internal.pageSize.getHeight();
  const util = largura - MARGEM * 2;
  const limite = altura - 22;

  const titulo = periodo
    ? "Relatório de Evoluções por Período"
    : "Relatório de Evolução";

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

  const linhaCampo = (
    rotulo: string,
    valor: string,
    x: number,
    larg: number,
  ) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...CINZA);
    pdf.text(rotulo.toUpperCase(), x, y);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10.5);
    pdf.setTextColor(20, 20, 20);

    const linhas = pdf.splitTextToSize(
      valor || "—",
      larg,
    ) as string[];

    pdf.text(linhas, x, y + 5);

    return 5 + linhas.length * 5;
  };

  const par = (
    a: [string, string],
    b: [string, string],
  ) => {
    garantir(22);

    const metade = util / 2 - 3;

    const h = Math.max(
      linhaCampo(a[0], a[1], MARGEM, metade),
      linhaCampo(
        b[0],
        b[1],
        MARGEM + util / 2 + 3,
        metade,
      ),
    );

    y += h + 3;
  };

  cabecalho();

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(20, 20, 20);
  pdf.text(titulo, MARGEM, y);

  y += 9;

  par(
    ["Paciente", paciente?.nome ?? lista[0]!.paciente],
    ["CPF", paciente?.cpf ?? ""],
  );

  if (periodo) {
    par(
      ["Data inicial", periodo.inicio],
      ["Data final", periodo.fim],
    );

    par(
      ["Total de evoluções", String(lista.length)],
      ["Emitido em", new Date().toLocaleDateString("pt-BR")],
    );
  }

  lista.forEach((ev, i) => {
    const tecnico = tecnicos.get(ev.tecnicoId);

    const nomeTecnico =
      ev.tecnico || tecnico?.nome || "";

    const coren =
      ev.coren || tecnico?.coren || "";

    garantir(85);

    y += 2;

    pdf.setFillColor(232, 245, 238);
    pdf.rect(MARGEM, y - 5, util, 8, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10.5);
    pdf.setTextColor(...VERDE);

    pdf.text(
      periodo
        ? `Evolução ${i + 1} de ${lista.length}`
        : "Dados da evolução",
      MARGEM + 2,
      y,
    );

    y += 9;

    par(
      ["Data", ev.data],
      ["Turno", ev.turno],
    );

    par(
      ["Técnico responsável", nomeTecnico],
      ["COREN", coren],
    );

    par(
      ["Status", ev.status],
      [
        "Registrada em",
        ev.registradaEm
          ? ev.registradaEm.toDate().toLocaleString("pt-BR")
          : ev.criadaEm
            ? new Date(ev.criadaEm).toLocaleString("pt-BR")
            : "",
      ],
    );

    // DESCRIÇÃO DA EVOLUÇÃO

    garantir(14);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...CINZA);

    pdf.text(
      "DESCRIÇÃO DA EVOLUÇÃO",
      MARGEM,
      y,
    );

    y += 5;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10.5);
    pdf.setTextColor(20, 20, 20);

    const linhas = pdf.splitTextToSize(
      ev.descricao || "—",
      util,
    ) as string[];

    for (const linha of linhas) {
      garantir(6);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10.5);
      pdf.setTextColor(20, 20, 20);

      pdf.text(linha, MARGEM, y);

      y += 5;
    }

    // REGISTROS FOTOGRÁFICOS

    if (ev.fotos?.length) {
      garantir(25);

      y += 5;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.setTextColor(...CINZA);

      pdf.text(
        "REGISTROS FOTOGRÁFICOS",
        MARGEM,
        y,
      );

      y += 8;

      ev.fotos.forEach((foto, indice) => {
        try {
          const propriedades =
            pdf.getImageProperties(foto);

          const escala = Math.min(
            util / propriedades.width,
            85 / propriedades.height,
          );

          const w = propriedades.width * escala;
          const h = propriedades.height * escala;

          garantir(h + 16);

          pdf.addImage(
            foto,
            propriedades.fileType,
            MARGEM + (util - w) / 2,
            y,
            w,
            h,
          );

          y += h + 5;

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(8);
          pdf.setTextColor(...CINZA);

          pdf.text(
            `Registro fotográfico ${indice + 1}`,
            largura / 2,
            y,
            { align: "center" },
          );

          y += 9;
        } catch {
          garantir(12);

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(...CINZA);

          pdf.text(
            `Imagem ${indice + 1} indisponível no PDF.`,
            MARGEM,
            y,
          );

          y += 10;
        }
      });
    }

    // ASSINATURA DO PROFISSIONAL

    garantir(55);

    const xa = MARGEM + util / 2 - 40;

    y += 5;

    let assinaturaIncluida = false;

    if (ev.status === "Concluída" && ev.assinatura) {
      try {
        const propriedades =
          pdf.getImageProperties(ev.assinatura);

        const escala = Math.min(
          70 / propriedades.width,
          22 / propriedades.height,
        );

        const w = propriedades.width * escala;
        const h = propriedades.height * escala;

        pdf.addImage(
          ev.assinatura,
          propriedades.fileType,
          largura / 2 - w / 2,
          y,
          w,
          h,
        );

        y += h + 3;
        assinaturaIncluida = true;
      } catch {
        assinaturaIncluida = false;
      }
    }

    if (!assinaturaIncluida) {
      y += 14;
    }

    pdf.setDrawColor(60, 60, 60);
    pdf.setLineWidth(0.3);
    pdf.line(xa, y, xa + 80, y);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(20, 20, 20);

    pdf.text(
      nomeTecnico,
      xa + 40,
      y + 5,
      { align: "center" },
    );

    pdf.setTextColor(...CINZA);

    pdf.text(
      `COREN: ${coren || "não informado"}`,
      xa + 40,
      y + 10,
      { align: "center" },
    );

    pdf.setFontSize(8);

    pdf.text(
      assinaturaIncluida
        ? "Assinatura cadastrada do profissional"
        : ev.status === "Aberta"
          ? "Registro aberto — aguardando conclusão"
          : ev.assinatura
            ? "Assinatura indisponível no PDF"
            : "Registro sem assinatura cadastrada",
      xa + 40,
      y + 15,
      { align: "center" },
    );

    y += 23;

    if (i < lista.length - 1) {
      garantir(10);

      pdf.setDrawColor(200, 210, 205);
      pdf.setLineWidth(0.2);

      pdf.line(
        MARGEM,
        y,
        largura - MARGEM,
        y,
      );

      y += 8;
    }
  });

  desenharRodapes(pdf);

  const nome = (
    paciente?.nome ??
    lista[0]!.paciente ??
    "paciente"
  )
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w]+/g, "_")
    .toLowerCase();

  const sufixo = periodo
    ? `${periodo.inicio}_a_${periodo.fim}`.replace(/\//g, "-")
    : lista[0]!.data.replace(/\//g, "-");

  pdf.save(
    `zelocare_evolucoes_${nome}_${sufixo}.pdf`,
  );
}
// FICHA INDIVIDUAL DO PACIENTE
export async function gerarPdfFichaPaciente(
  paciente: Paciente,
  equipe: Tecnico[],
  endereco: string,
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const util = pdf.internal.pageSize.getWidth() - MARGEM * 2;
  const limite = pdf.internal.pageSize.getHeight() - 22;
  let y = desenharCabecalho(pdf);
  const garantir = (espaco: number) => {
    if (y + espaco > limite) {
      pdf.addPage();
      y = desenharCabecalho(pdf);
    }
  };
  const secao = (titulo: string) => {
    garantir(25);
    pdf.setFillColor(232, 245, 238);
    pdf.rect(MARGEM, y - 4, util, 8, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10.5);
    pdf.setTextColor(...VERDE);
    pdf.text(titulo, MARGEM + 2, y + 1);
    y += 11;
  };
  const campo = (rotulo: string, valor: string) => {
    garantir(14);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...CINZA);
    pdf.text(rotulo.toUpperCase(), MARGEM, y);
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10.5);
    const linhas = pdf.splitTextToSize(valor || "Não informado", util) as string[];
    for (const linha of linhas) {
      garantir(6);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10.5);
      pdf.setTextColor(20, 20, 20);
      pdf.text(linha, MARGEM, y);
      y += 5;
    }
    y += 3;
  };
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(20, 20, 20);
  pdf.text("Ficha do Paciente", MARGEM, y);
  y += 6;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...CINZA);
  pdf.text(`Emitido em ${new Date().toLocaleString("pt-BR")}`, MARGEM, y);
  y += 12;
  secao("Dados do paciente");
  campo("Nome completo", paciente.nome);
  campo("CPF", paciente.cpf);
  campo("Data de nascimento", paciente.nascimento);
  secao("Atendimento");
  campo("Tipo de atendimento", paciente.tipoAtendimento);
  campo("Status", paciente.status);
  secao("Responsável");
  campo("Nome do responsável", paciente.responsavel);
  campo("Telefone", paciente.telefoneResponsavel);
  secao("Endereço");
  campo("Endereço completo", endereco);
  secao("Técnicos vinculados");
  if (!equipe.length) {
    campo("Equipe", "Nenhum técnico vinculado.");
  } else {
    for (const tecnico of [...equipe].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))) {
      campo(tecnico.coren || "COREN não informado", `Téc. Enfermagem ${tecnico.nome}`);
    }
  }
  desenharRodapes(pdf);
  const nome = paciente.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "_").toLowerCase();
  pdf.save(`zelocare_ficha_${nome}.pdf`);
}
