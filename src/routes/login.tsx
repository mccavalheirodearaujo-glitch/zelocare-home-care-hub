import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { HeartPulse } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — ZeloCare" },
      { name: "description", content: "Acesso ao sistema integrado para gestão de clínicas de Home Care." },
      { property: "og:title", content: "Login — ZeloCare" },
      { property: "og:description", content: "Sistema integrado para gestão de clínicas de Home Care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(false);

  const entrar = (e: React.FormEvent) => {
    e.preventDefault();
    if (login.trim() && senha.trim()) {
      navigate({ to: "/home" });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl shadow-primary/10">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <HeartPulse className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">ZeloCare</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sistema integrado para gestão de clínicas de Home Care
          </p>
        </div>

        <form onSubmit={entrar} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="login" className="text-sm font-medium text-foreground">
              Login
            </label>
            <input
              id="login"
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="Digite seu login"
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="senha" className="text-sm font-medium text-foreground">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite sua senha"
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={lembrar}
              onChange={(e) => setLembrar(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-[oklch(0.55_0.13_155)]"
            />
            Lembrar acesso
          </label>

          <button
            type="submit"
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Entrar
          </button>
        </form>
      </div>
    </div>
  );
}
