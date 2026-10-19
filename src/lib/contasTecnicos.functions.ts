import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/*
  Gerenciamento administrativo das contas dos técnicos no Firebase Authentication.
  Executa somente no servidor, com a conta de serviço guardada em segredo.
  A senha nunca é gravada: é enviada diretamente ao Firebase Authentication.
*/

const API_KEY_PUBLICA = "AIzaSyBwPoLGgvhRlSHm7TwfHuL9R6OGsb8XV5k";
const DOMINIO_INTERNO = "zelocare.local";

const entrada = z.object({
  idToken: z.string().min(10),
  acao: z.enum(["criar", "atualizar", "excluir"]),
  uid: z.string().optional(),
  usuario: z
    .string()
    .regex(/^zch_[a-z0-9_]{1,40}$/, "Usuário inválido")
    .optional(),
  senha: z.string().min(6).max(100).optional(),
  nome: z.string().max(200).optional(),
});

function b64url(dados: ArrayBuffer | string) {
  const bytes = typeof dados === "string" ? new TextEncoder().encode(dados) : new Uint8Array(dados);
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function tokenAdministrativo() {
  const bruto = process.env["FIREBASE_SERVICE_ACCOUNT"];
  if (!bruto) throw new Error("CONFIG");
  const conta = JSON.parse(bruto) as { client_email: string; private_key: string; project_id: string };
  const pem = conta.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const chave = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const agora = Math.floor(Date.now() / 1000);
  const corpo = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(
    JSON.stringify({
      iss: conta.client_email,
      scope: "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: agora,
      exp: agora + 3600,
    }),
  )}`;
  const assinatura = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", chave, new TextEncoder().encode(corpo));
  const resposta = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${corpo}.${b64url(assinatura)}`,
    }),
  });
  if (!resposta.ok) throw new Error("CONFIG");
  const { access_token } = (await resposta.json()) as { access_token: string };
  return { token: access_token, projeto: conta.project_id };
}

async function verificarGestora(idToken: string) {
  const resposta = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY_PUBLICA}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!resposta.ok) throw new Error("NAO_AUTENTICADO");
  const dados = (await resposta.json()) as { users?: { email?: string; emailVerified?: boolean }[] };
  const email = dados.users?.[0]?.email?.toLowerCase() ?? "";
  const permitidos = (process.env["GESTORA_EMAIL"] ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!email || email.endsWith(`@${DOMINIO_INTERNO}`) || !permitidos.includes(email)) {
    throw new Error("SEM_PERMISSAO");
  }
}

async function chamar(token: string, projeto: string, caminho: string, corpo: object) {
  const resposta = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${projeto}/${caminho}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(corpo),
  });
  const json = (await resposta.json().catch(() => ({}))) as { error?: { message?: string }; localId?: string };
  if (!resposta.ok) {
    const msg = json.error?.message ?? "";
    if (msg.includes("EMAIL_EXISTS") || msg.includes("DUPLICATE_EMAIL")) throw new Error("USUARIO_EXISTE");
    if (msg.includes("USER_NOT_FOUND")) throw new Error("CONTA_NAO_ENCONTRADA");
    console.error("Firebase Auth:", msg);
    throw new Error("FALHA_AUTH");
  }
  return json;
}

const mensagens: Record<string, string> = {
  CONFIG: "As credenciais administrativas do Firebase não estão configuradas corretamente.",
  NAO_AUTENTICADO: "Sua sessão expirou. Entre novamente.",
  SEM_PERMISSAO: "Somente a gestora pode gerenciar contas de técnicos.",
  USUARIO_EXISTE: "Este usuário já está em uso. Escolha outra identificação.",
  CONTA_NAO_ENCONTRADA: "A conta de acesso deste técnico não foi encontrada.",
  FALHA_AUTH: "O Firebase Authentication recusou a operação.",
};

export const gerenciarContaTecnico = createServerFn({ method: "POST" })
  .inputValidator((d) => entrada.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; uid?: string | undefined } | { ok: false; erro: string }> => {
    try {
      await verificarGestora(data.idToken);
      const { token, projeto } = await tokenAdministrativo();
      const atributos = JSON.stringify({ papel: "tecnico", trocarSenha: true });

      if (data.acao === "criar") {
        if (!data.usuario || !data.senha) return { ok: false, erro: "Informe usuário e senha." };
        const criado = await chamar(token, projeto, "accounts", {
          email: `${data.usuario}@${DOMINIO_INTERNO}`,
          password: data.senha,
          displayName: data.nome ?? data.usuario,
        });
        await chamar(token, projeto, "accounts:update", { localId: criado.localId, customAttributes: atributos });
        return { ok: true, uid: criado.localId };
      }

      if (!data.uid) return { ok: false, erro: "Conta do técnico não informada." };

      if (data.acao === "atualizar") {
        const mudancas: Record<string, unknown> = { localId: data.uid };
        if (data.usuario) mudancas["email"] = `${data.usuario}@${DOMINIO_INTERNO}`;
        if (data.nome) mudancas["displayName"] = data.nome;
        if (data.senha) {
          mudancas["password"] = data.senha;
          mudancas["customAttributes"] = atributos;
        }
        await chamar(token, projeto, "accounts:update", mudancas);
        return { ok: true, uid: data.uid };
      }

      await chamar(token, projeto, "accounts:delete", { localId: data.uid }).catch((e: Error) => {
        if (e.message !== "CONTA_NAO_ENCONTRADA") throw e;
      });
      return { ok: true };
    } catch (e) {
      const codigo = e instanceof Error ? e.message : "";
      return { ok: false, erro: mensagens[codigo] ?? "Não foi possível concluir a operação da conta." };
    }
  });
