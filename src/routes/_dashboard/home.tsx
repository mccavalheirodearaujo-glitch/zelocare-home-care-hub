import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Scale, HeartHandshake, Stethoscope, Plus, Cake } from "lucide-react";
import { listarPacientes } from "@/lib/pacientes";
import { listarTecnicos } from "@/lib/tecnicos";

export const Route = createFileRoute("/_dashboard/home")({
  head: () => ({
    meta: [
      { title: "Dashboard — ZeloCare" },
      {
        name: "description",
        content: "Visão geral da clínica de Home Care.",
      },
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

  useEffect(() => {
    atualizarDashboard();
  }, []);

  function atualizarDashboard() {
    const pacientes = listarPacientes();
    const tecnicos = listarTecnicos();

    setCounts({
      processosJudiciais: pacientes.filter((paciente) => paciente.tipoAtendimento === "Processo Judicial").length,

      particulares: pacientes.filter((paciente) => paciente.tipoAtendimento === "Particular").length,

      tecnicos: tecnicos.length,
    });

    const hoje = new Date();

    const tecnicosOrdenados = [...tecnicos]
      .filter((tecnico) => tecnico.nascimento)
      .sort((a, b) => {
        const [diaA, mesA] = a.nascimento.split("/").map(Number);
        const [diaB, mesB] = b.nascimento.split("/").map(Number);

        const aniversarioA = proximaDataAniversario(diaA, mesA, hoje);

        const aniversarioB = proximaDataAniversario(diaB, mesB, hoje);

        return aniversarioA.getTime() - aniversarioB.getTime();
      })
      .slice(0, 5);

    setProximosAniversariantes(tecnicosOrdenados);
  }

  const cards = [
    {
      label: "Pacientes — Processo Judicial",
      valor: counts.processosJudiciais,
      icon: Scale,
    },
    {
      label: "Pacientes Particulares",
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
    <div className="space-y-6">
      {/* CARDS DE RESUMO */}
      <div
        className="
          grid
          grid-cols-1
          gap-4
          md:grid-cols-3
        "
      >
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
              <p className="text-2xl font-bold text-foreground">{valor}</p>

              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ATALHOS */}
      <div className="flex flex-wrap gap-3">
        {atalhos.map(({ label, to }) => (
          <Link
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
          </Link>
        ))}
      </div>

      {/* PRÓXIMOS ANIVERSARIANTES */}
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

          <div>
            <h3 className="font-semibold text-foreground">Próximos aniversariantes</h3>

            <p className="text-xs text-muted-foreground">Técnicos com os aniversários mais próximos</p>
          </div>
        </div>

        <div className="p-5">
          {proximosAniversariantes.length > 0 ? (
            <div
              className="
                grid
                grid-cols-1
                gap-3
                sm:grid-cols-2
                lg:grid-cols-3
              "
            >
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
                    <div className="min-w-0">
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

                      <p
                        className="
                          mt-0.5
                          text-xs
                          text-muted-foreground
                        "
                      >
                        Técnico de Enfermagem
                      </p>
                    </div>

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
            <div className="py-6 text-center">
              <Cake
                className="
                  mx-auto
                  mb-2
                  h-7
                  w-7
                  text-muted-foreground
                "
              />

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
