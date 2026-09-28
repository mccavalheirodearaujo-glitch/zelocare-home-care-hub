import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BedDouble, Stethoscope, ClipboardList, Plus, Hospital, Cake } from "lucide-react";
import { listarPacientes } from "@/lib/pacientes";
import { listarTecnicos } from "@/lib/tecnicos";
import { listarEvolucoes } from "@/lib/evolucoes";

export const Route = createFileRoute("/_dashboard/home")({
  head: () => ({
    meta: [
      { title: "Dashboard — ZeloCare" },
      { name: "description", content: "Visão geral da clínica de Home Care: pacientes, técnicos e evoluções." },
      { property: "og:title", content: "Dashboard — ZeloCare" },
      { property: "og:description", content: "Indicadores atualizados da operação da ZeloCare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

function StatusBadge({ status }: { status: string }) {
  const styles = status === "Concluída" || status === "Ativo"
    ? "bg-accent text-accent-foreground"
    : "bg-muted text-muted-foreground";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles}`}>{status}</span>;
}

function HomePage() {
  const [counts, setCounts] = useState({ ativos: 0, internados: 0, tecnicos: 0, totalEvolucoes: 0 });
  const [ultimasEvolucoes, setUltimasEvolucoes] = useState<ReturnType<typeof listarEvolucoes>>([]);
  const [aniversariantes, setAniversariantes] = useState<ReturnType<typeof listarTecnicos>>([]);
  const [hoje, setHoje] = useState({ dia: 0, mes: 0 });

  useEffect(() => {
    const p = listarPacientes();
    const t = listarTecnicos();
    const e = listarEvolucoes();
    
    setCounts({
      ativos: p.filter((paciente) => paciente.status === "Ativo").length,
      internados: p.filter((paciente) => paciente.status === "Internado").length,
      tecnicos: t.length,
      totalEvolucoes: e.length,
    });

    setUltimasEvolucoes(e.slice(0, 5));
    const agora = new Date();
    setHoje({ dia: agora.getDate(), mes: agora.getMonth() + 1 });
    setAniversariantes(t.filter((tecnico) => Number(tecnico.nascimento.split("/")[1]) === agora.getMonth() + 1).sort((a, b) => Number(a.nascimento.split("/")[0]) - Number(b.nascimento.split("/")[0])));
  }, []);

  const cards = [
    { label: "Pacientes Ativos", valor: counts.ativos, icon: BedDouble },
    { label: "Pacientes Internados", valor: counts.internados, icon: Hospital },
    { label: "Técnicos", valor: counts.tecnicos, icon: Stethoscope },
    { label: "Total de Evoluções", valor: counts.totalEvolucoes, icon: ClipboardList },
  ];

  const atalhos = [
    { label: "Novo Paciente", to: "/pacientes/novo" as const },
    { label: "Novo Técnico", to: "/tecnicos/novo" as const },
    { label: "Nova Evolução", to: "/evolucoes/nova" as const },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, valor, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{valor}</p>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        {atalhos.map(({ label, to }) => (
          <Link
            key={label}
            to={to}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </div>

      <section className="rounded-lg border border-border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3.5"><Cake className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold text-foreground">Aniversariantes</h3></div>
        <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {aniversariantes.length ? aniversariantes.map((tecnico) => {
            const dia = Number(tecnico.nascimento.split("/")[0]);
            const aniversarioHoje = dia === hoje.dia && hoje.mes === Number(tecnico.nascimento.split("/")[1]);
            return <div key={tecnico.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border px-3 py-2 ${aniversarioHoje ? "border-primary/40 bg-accent" : "border-border"}`}><span className="truncate text-sm font-medium">{tecnico.nome}</span><span className="shrink-0 text-xs text-muted-foreground">Dia {String(dia).padStart(2, "0")}{aniversarioHoje ? " · Hoje" : ""}</span></div>;
          }) : <p className="text-sm text-muted-foreground">Nenhum aniversário neste mês.</p>}
        </div>
      </section>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h3 className="text-base font-semibold text-foreground">Últimas Evoluções</h3>
          <Link to="/evolucoes" className="text-xs font-medium text-primary hover:underline">Ver todas</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-6 py-3 font-medium">Paciente</th>
                <th className="px-6 py-3 font-medium">Técnico Responsável</th>
                <th className="px-6 py-3 font-medium">Data</th>
                <th className="px-6 py-3 font-medium">Turno</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {ultimasEvolucoes.length > 0 ? (
                ultimasEvolucoes.map((e) => (
                  <tr key={e.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                     <td className="px-6 py-3 font-medium text-foreground">{e.paciente}</td>
                     <td className="px-6 py-3 text-muted-foreground">{e.tecnico}</td>
                    <td className="px-6 py-3 text-muted-foreground">{e.data}</td>
                    <td className="px-6 py-3 text-muted-foreground">{e.turno}</td>
                    <td className="px-6 py-3"><StatusBadge status={e.status} /></td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Nenhuma evolução registrada ainda.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
