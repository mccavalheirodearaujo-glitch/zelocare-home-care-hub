import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { HeartPulse } from "lucide-react";

import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — ZeloCare" },
      {
        name: "description",
        content: "Acesso ao sistema integrado para gestão de clínicas de Home Care.",
      },
      {
        property: "og:title",
        content: "Login — ZeloCare",
      },
      {
        property: "og:description",
        content: "Sistema integrado para gestão de clínicas de Home Care.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const entrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro("");

    if (!login.trim() || !senha.trim()) {
      setErro("Preencha seu e-mail e sua senha.");
      return;
    }

    setCarregando(true);

    try {
      await setPersistence(auth, lembrar ? browserLocalPersistence : browserSessionPersistence);

      await signInWithEmailAndPassword(auth, login.trim(), senha);

      await navigate({ to: "/home" });
    } catch (error: unknown) {
      const codigo = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";

      switch (codigo) {
        case "auth/invalid-email":
          setErro("Digite um endereço de e-mail válido.");
          break;

        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
          setErro("E-mail ou senha incorretos.");
          break;

        case "auth/too-many-requests":
          setErro("Muitas tentativas de login. Aguarde um pouco e tente novamente.");
          break;

        case "auth/network-request-failed":
          setErro("Não foi possível conectar. Verifique sua internet e tente novamente.");
          break;

        case "auth/operation-not-allowed":
          setErro("O login por e-mail e senha não está habilitado no Firebase.");
          break;

        default:
          setErro("Não foi possível entrar. Verifique seus dados e tente novamente.");
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <HeartPulse className="h-7 w-7" />
          </div>

          <h1 className="text-3xl font-bold  text-primary">ZeloCare</h1>

          <p className="mt-2 text-sm text-muted-foreground">Sistema integrado para gestão de clínicas de Home Care</p>
        </div>

        <form onSubmit={entrar} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="login" className="text-sm font-medium text-foreground">
              E-mail
            </label>

            <input
              id="login"
              type="email"
              value={login}
              onChange={(e) => {
                setLogin(e.target.value);
                setErro("");
              }}
              placeholder="Digite seu e-mail"
              autoComplete="email"
              required
              disabled={carregando}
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
              onChange={(e) => {
                setSenha(e.target.value);
                setErro("");
              }}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              required
              disabled={carregando}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={lembrar}
              onChange={(e) => setLembrar(e.target.checked)}
              disabled={carregando}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            Lembrar acesso
          </label>

          {erro && (
            <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {erro}
            </div>
          )}

          <Button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </div>
    </div>
  );
}
