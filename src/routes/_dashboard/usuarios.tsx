import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/usuarios")({
  head: () => ({
    meta: [
      { title: "Usuários — ZeloCare" },
      { name: "description", content: "Gestão de usuários do sistema ZeloCare." },
      { property: "og:title", content: "Usuários — ZeloCare" },
      { property: "og:description", content: "Gestão de usuários do sistema ZeloCare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsuariosPage,
});

const usuarios: { nome: string; email: string; perfil: string; status: string }[] = [];

function UsuariosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Usuários</h2>
      </div>
      <div className="rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-6 py-3 font-medium">Nome</th>
              <th className="px-6 py-3 font-medium">E-mail</th>
              <th className="px-6 py-3 font-medium">Perfil</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {!usuarios.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">Nenhum usuário cadastrado nesta área.</td></tr>}
            {usuarios.map((u) => (
              <tr key={u.email} className="border-b border-border last:border-0 hover:bg-muted/50">
                <td className="px-6 py-3 font-medium text-foreground">{u.nome}</td>
                <td className="px-6 py-3 text-muted-foreground">{u.email}</td>
                <td className="px-6 py-3 text-muted-foreground">{u.perfil}</td>
                <td className="px-6 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${u.status === "Ativo" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                    {u.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
