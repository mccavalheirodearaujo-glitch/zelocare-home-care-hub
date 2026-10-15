import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Scale, HeartHandshake, Stethoscope, Plus, Cake } from "lucide-react";
import { listarPacientes, listarPacientesFirestore } from "@/lib/pacientes";
import { listarTecnicos, listarTecnicosFirestore } from "@/lib/tecnicos";
import { combinarPorNome } from "@/lib/ordenacao";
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
      { property: "og:description", content: "Resumo dos atendimentos e da equipe da ZeloCare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [counts, setCounts] = useState({
    processosJudiciais: 0,
    particulares: 0,
    tecnicos: 0,
  });

  const [proximosAniversariantes, setProximosAniversariantes] = useState<ReturnType<typeof listarTecnicos>>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const [pacientesRemotos, tecnicosRemotos] = await Promise.all([listarPacientesFirestore(), listarTecnicosFirestore()]);
        if (!ativo) return;
        atualizarHome(combinarPorNome(listarPacientes(), pacientesRemotos), combinarPorNome(listarTecnicos(), tecnicosRemotos));
      } catch {
        if (!ativo) return;
        atualizarHome(listarPacientes(), listarTecnicos());
        setErro("Não foi possível carregar os dados da nuvem. Os números podem estar incompletos. Atualize a página para tentar novamente.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    void carregar();
    return () => { ativo = false; };
  }, []);

  function atualizarHome(pacientes: ReturnType<typeof listarPacientes>, tecnicos: ReturnType<typeof listarTecnicos>) {

    setCounts({
      processosJudiciais: pacientes.filter((paciente) => paciente.tipoAtendimento === "Processo Judicial").length,

      particulares: pacientes.filter((paciente) => paciente.tipoAtendimento === "Particular").length,

      tecnicos: tecnicos.length,
    });

    const hoje = new Date();

    const aniversariantes = [...tecnicos]
      .filter((tecnico) => tecnico.nascimento)
      .sort((a, b) => {
        const [diaA = 1, mesA = 1] = a.nascimento.split("/").map(Number);

        const [diaB = 1, mesB = 1] = b.nascimento.split("/").map(Number);

        const aniversarioA = proximaDataAniversario(diaA, mesA, hoje);

        const aniversarioB = proximaDataAniversario(diaB, mesB, hoje);

        return aniversarioA.getTime() - aniversarioB.getTime();
      })
      .slice(0, 3);

    setProximosAniversariantes(aniversariantes);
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
      {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando resumo da clínica...</p>}
      {erro && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{erro}</p>}
      {/* RESUMO */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {cards.map(({ label, valor, icon: Icon }) => (
          <div
            key={label}
            className="
              flex
              min-w-0
              items-center
              gap-4
              rounded-xl
              border
              border-border
              bg-card
              p-5
              shadow-sm
            "
          >
            <div
              className="
                flex
                h-12
                w-12
                shrink-0
                items-center
                justify-center
                rounded-xl
                bg-accent
                text-primary
              "
            >
              <Icon className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground">{carregando ? "—" : valor}</p>

              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* AÇÕES RÁPIDAS */}
      <div className="flex flex-wrap gap-3">
        {atalhos.map(({ label, to }) => (
          <Button asChild className="h-auto shadow-none"><Link
            key={label}
            to={to}
            className="
              inline-flex
              items-center
              gap-2
              rounded-lg
              bg-primary
              px-4
              py-2.5
              text-sm
              font-semibold
              text-primary-foreground
              transition
              hover:opacity-90
            "
          >
            <Plus className="h-4 w-4" />

            {label}
          </Link></Button>
        ))}
      </div>

      {/* ANIVERSARIANTES */}
      <section
        className="
          rounded-xl
          border
          border-border
          bg-card
          shadow-sm
        "
      >
        <div
          className="
            flex
            items-center
            gap-3
            border-b
            border-border
            px-6
            py-4
          "
        >
          <div
            className="
              flex
              h-9
              w-9
              items-center
              justify-center
              rounded-lg
              bg-accent
              text-primary
            "
          >
            <Cake className="h-5 w-5" />
          </div>

          <h3 className="font-semibold text-foreground">Próximos aniversariantes</h3>
        </div>

        <div className="p-5">
          {proximosAniversariantes.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {proximosAniversariantes.map((tecnico) => {
                const [dia, mes] = tecnico.nascimento.split("/").map(Number);

                return (
                  <div
                    key={tecnico.id}
                    className="
                      flex
                      items-center
                      justify-between
                      gap-4
                      rounded-lg
                      border
                      border-border
                      px-4
                      py-3
                    "
                  >
                    <p
                      className="
                        truncate
                        text-sm
                        font-medium
                        text-foreground
                      "
                    >
                      {tecnico.nome}
                    </p>

                    <div
                      className="
                        shrink-0
                        rounded-lg
                        bg-accent
                        px-3
                        py-1.5
                        text-sm
                        font-semibold
                        text-primary
                      "
                    >
                      {String(dia).padStart(2, "0")}/{String(mes).padStart(2, "0")}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-5 text-center">
              <p className="text-sm text-muted-foreground">Nenhum aniversário cadastrado.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function proximaDataAniversario(dia: number, mes: number, hoje: Date) {
  let aniversario = new Date(hoje.getFullYear(), mes - 1, dia);

  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

  if (aniversario < inicioHoje) {
    aniversario = new Date(hoje.getFullYear() + 1, mes - 1, dia);
  }

  return aniversario;
}
