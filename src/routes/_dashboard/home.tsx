import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Scale, HeartHandshake, Stethoscope, Plus, Cake, Users } from "lucide-react";
import { listarPacientesFirestore, type Paciente } from "@/lib/pacientes";
import { listarTecnicosFirestore, type Tecnico } from "@/lib/tecnicos";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_dashboard/home")({
  head: () => ({
    meta: [
      { title: "Home — ZeloCare" },
      {
        name: "description",
        content: "Visão geral da clínica.",
      },
      { property: "og:title", content: "Home — ZeloCare" },
      {
        property: "og:description",
        content: "Resumo dos atendimentos e da equipe da ZeloCare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

type Aniversariante = {
  id: string;
  nome: string;
  nascimento: string;
  proximaData: Date;
};

function extrairDiaMes(nascimento: string): { dia: number; mes: number } | null {
  if (!nascimento) return null;

  const valor = nascimento.trim();

  let dia: number;
  let mes: number;
  let ano: number;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(valor)) {
    const partes = valor.split("/").map(Number);
    [dia, mes, ano] = partes;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const partes = valor.split("-").map(Number);
    [ano, mes, dia] = partes;
  } else {
    return null;
  }

  const data = new Date(ano, mes - 1, dia);

  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return null;
  }

  return { dia, mes };
}

function proximaDataAniversario(dia: number, mes: number, hoje: Date): Date {
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

  let ano = hoje.getFullYear();

  while (true) {
    const aniversario = new Date(ano, mes - 1, dia);

    // Trata também aniversários de 29 de fevereiro.
    const dataValida = aniversario.getMonth() === mes - 1 && aniversario.getDate() === dia;

    if (dataValida && aniversario >= inicioHoje) {
      return aniversario;
    }

    ano++;
  }
}

function obterProximosAniversariantes<T extends { id: string; nome: string; nascimento: string }>(
  pessoas: T[],
  hoje: Date,
): Aniversariante[] {
  return pessoas
    .map((pessoa) => {
      const data = extrairDiaMes(pessoa.nascimento);

      if (!data) return null;

      return {
        id: pessoa.id,
        nome: pessoa.nome,
        nascimento: pessoa.nascimento,
        proximaData: proximaDataAniversario(data.dia, data.mes, hoje),
      };
    })
    .filter((pessoa): pessoa is Aniversariante => pessoa !== null)
    .sort((a, b) => {
      const diferenca = a.proximaData.getTime() - b.proximaData.getTime();

      if (diferenca !== 0) return diferenca;

      return a.nome.localeCompare(b.nome, "pt-BR");
    })
    .slice(0, 3);
}

function formatarDiaMes(data: Date): string {
  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");

  return `${dia}/${mes}`;
}

function ListaAniversariantes({
  titulo,
  tipo,
  aniversariantes,
}: {
  titulo: string;
  tipo: "tecnicos" | "pacientes";
  aniversariantes: Aniversariante[];
}) {
  const Icon = tipo === "tecnicos" ? Stethoscope : Users;

  return (
    <div className="min-w-0 rounded-xl border border-border p-4">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
          <Icon className="h-5 w-5" />
        </div>

        <h4 className="font-semibold text-foreground">{titulo}</h4>
      </div>

      {aniversariantes.length > 0 ? (
        <div className="space-y-2">
          {aniversariantes.map((pessoa) => (
            <div
              key={pessoa.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border px-3 py-3"
            >
              <p className="min-w-0 truncate text-sm font-medium text-foreground" title={pessoa.nome}>
                {pessoa.nome}
              </p>

              <span className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-primary">
                {formatarDiaMes(pessoa.proximaData)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-5 text-center text-sm text-muted-foreground">Nenhum aniversário cadastrado.</p>
      )}
    </div>
  );
}

function HomePage() {
  const [counts, setCounts] = useState({
    processosJudiciais: 0,
    particulares: 0,
    tecnicos: 0,
  });

  const [aniversariantesTecnicos, setAniversariantesTecnicos] = useState<Aniversariante[]>([]);

  const [aniversariantesPacientes, setAniversariantesPacientes] = useState<Aniversariante[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const [pacientesRemotos, tecnicosRemotos] = await Promise.all([
          listarPacientesFirestore(),
          listarTecnicosFirestore(),
        ]);

        if (!ativo) return;

        atualizarHome(pacientesRemotos, tecnicosRemotos);
        setErro("");
      } catch (erroCarregamento) {
        if (!ativo) return;

        console.error("Erro ao carregar a Home:", erroCarregamento);

        setErro("Não foi possível carregar os dados do Firebase. Atualize a página para tentar novamente.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, []);

  function atualizarHome(pacientes: Paciente[], tecnicos: Tecnico[]) {
    setCounts({
      processosJudiciais: pacientes.filter((paciente) => paciente.tipoAtendimento === "Processo Judicial").length,

      particulares: pacientes.filter((paciente) => paciente.tipoAtendimento === "Particular").length,

      tecnicos: tecnicos.length,
    });

    const hoje = new Date();

    setAniversariantesTecnicos(obterProximosAniversariantes(tecnicos, hoje));

    setAniversariantesPacientes(obterProximosAniversariantes(pacientes, hoje));
  }

  const cards = [
    {
      label: "Processos Judiciais",
      valor: counts.processosJudiciais,
      icon: Scale,
    },
    {
      label: "Particulares",
      valor: counts.particulares,
      icon: HeartHandshake,
    },
    {
      label: "Técnicos",
      valor: counts.tecnicos,
      icon: Stethoscope,
    },
  ];

  const atalhos = [
    {
      label: "Novo Paciente",
      to: "/pacientes/novo" as const,
    },
    {
      label: "Novo Técnico",
      to: "/tecnicos/novo" as const,
    },
    {
      label: "Nova Evolução",
      to: "/evolucoes/nova" as const,
    },
  ];

  return (
    <div className="space-y-7">
      {carregando && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando resumo da clínica...
        </p>
      )}

      {erro && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {erro}
        </p>
      )}

      {/* RESUMO */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {cards.map(({ label, valor, icon: Icon }) => (
          <div
            key={label}
            className="flex min-w-0 items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
              <Icon className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground">{carregando || erro ? "—" : valor}</p>

              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* AÇÕES RÁPIDAS */}
      <div className="flex flex-wrap gap-3">
        {atalhos.map(({ label, to }) => (
          <Button key={label} asChild className="h-auto shadow-none">
            <Link
              to={to}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              {label}
            </Link>
          </Button>
        ))}
      </div>

      {/* PRÓXIMOS ANIVERSARIANTES */}
      <section className="rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3 border-b border-border px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
            <Cake className="h-5 w-5" />
          </div>

          <h3 className="font-semibold text-foreground">Próximos aniversariantes</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
          <ListaAniversariantes titulo="Técnicos" tipo="tecnicos" aniversariantes={aniversariantesTecnicos} />

          <ListaAniversariantes titulo="Pacientes" tipo="pacientes" aniversariantes={aniversariantesPacientes} />
        </div>
      </section>
    </div>
  );
}
