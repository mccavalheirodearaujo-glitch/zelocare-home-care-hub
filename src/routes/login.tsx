
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { HeartPulse, Eye, EyeOff } from "lucide-react";

import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";
const DOMINIO_INTERNO = "zelocare.local";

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
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrar, setLembrar] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const entrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (carregando) return;

    setErro("");

    const identificador = login.trim().toLowerCase();

    if (!identificador || !senha) {
      setErro("Preencha seu usuário ou e-mail e sua senha.");
      return;
    }

    let emailLogin: string;

    if (identificador.includes("@")) {
      emailLogin = identificador;
    } else {
      const usuarioValido =
        /^zch_[a-z0-9_]+(?:\.[a-z0-9_]+)*$/.test(
          identificador,
        );

      if (!usuarioValido) {
        setErro("Informe um usuário ou e-mail válido.");
        return;
      }

      emailLogin = `${identificador}@${DOMINIO_INTERNO}`;
    }

    setMostrarSenha(false);
    setCarregando(true);

    let autenticado = false;

    try {
      await setPersistence(
        auth,
        lembrar
          ? browserLocalPersistence
          : browserSessionPersistence,
      );

      const credencial = await signInWithEmailAndPassword(
        auth,
        emailLogin,
        senha,
      );

      autenticado = true;

      const usuario = credencial.user;

      const token = await usuario.getIdTokenResult(true);

      if (usuario.uid === ADMIN_UID) {
        setSenha("");

        await navigate({
          to: "/home",
          replace: true,
        });

        return;
      }

      const tecnicoAutorizado =
        token.claims['papel'] === "tecnico" &&
        typeof token.claims['tecnicoId'] === "string" &&
        token.claims['tecnicoId'].length > 0;

      if (tecnicoAutorizado) {
        setSenha("");

        await navigate({
          to: "/inicio-tecnico",
          replace: true,
        });

        return;
      }

      await signOut(auth);

      autenticado = false;

      setErro("Esta conta não possui autorização para acessar o ZeloCare.");
    } catch (error: unknown) {
      if (autenticado) {
        try {
          await signOut(auth);
        } catch {
          setErro("Não foi possível encerrar a sessão. Atualize a página e tente novamente.");
          return;
        }
      }

      const codigo =
        typeof error === "object" &&
        error !== null &&
        "code" in error
          ? String(error.code)
          : "";

      switch (codigo) {
        case "auth/invalid-email":
          setErro("Informe um usuário ou e-mail válido.");
          break;

        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
        case "auth/invalid-login-credentials":
          setErro("Usuário, e-mail ou senha incorretos.");
          break;

        case "auth/user-disabled":
          setErro("Sua conta está desativada. Entre em contato com a administração.");
          break;

        case "auth/too-many-requests":
          setErro("Muitas tentativas de login. Aguarde um pouco e tente novamente.");
          break;

        case "auth/network-request-failed":
          setErro("Não foi possível conectar. Verifique sua internet e tente novamente.");
          break;

        case "auth/operation-not-allowed":
          setErro("O login não está habilitado no Firebase.");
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

          <h1 className="text-3xl font-bold text-primary">
            ZeloCare
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Sistema integrado para gestão de clínicas de Home Care
          </p>
        </div>

        <form onSubmit={entrar} className="space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="login"
              className="text-sm font-medium text-foreground"
            >
              Usuário ou e-mail
            </label>

            <input
              id="login"
              type="text"
              value={login}
              onChange={(e) => {
                setLogin(e.target.value);
                setErro("");
              }}
              placeholder="Digite seu usuário ou e-mail"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={carregando}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="senha"
              className="text-sm font-medium text-foreground"
            >
              Senha
            </label>

            <div className="relative">
              <input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                value={senha}
                onChange={(e) => {
                  setSenha(e.target.value);
                  setErro("");
                }}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={carregando}
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-3 pr-12 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />

              <button
                type="button"
                onClick={() => setMostrarSenha((atual) => !atual)}
                disabled={carregando}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-50"
              >
                {mostrarSenha ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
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
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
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
