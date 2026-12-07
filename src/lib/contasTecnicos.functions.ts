import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const PROJETO = "zelocare-4b2b7";

const ADMIN_UID = "ujUV7cr9KVZrmt4UFU993UrsUOk2";

const API_KEY_PUBLICA =
  "AIzaSyBwPoLGgvhRlSHm7TwfHuL9R6OGsb8XV5k";

const DOMINIO_INTERNO = "zelocare.local";

const API_AUTH = "https://identitytoolkit.googleapis.com/v1";

/* =========================
   VALIDAÇÃO DOS DADOS
========================= */

const entrada = z.object({
  idToken: z.string().min(10),
  acao: z.literal("criar"),

  tecnicoId: z
    .string()
    .min(1)
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/),

  usuario: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^zch_[a-z0-9_]+(?:\.[a-z0-9_]+)*$/,
      "Usuário inválido.",
    )
    .max(64),

  senha: z.string().min(8).max(100),

  nome: z.string().trim().min(1).max(200),
});

type ContaServico = {
  client_email: string;
  private_key: string;
  project_id: string;
};

/* =========================
   CODIFICAÇÃO JWT
========================= */

function b64url(dados: ArrayBuffer | string) {
  const bytes =
    typeof dados === "string"
      ? new TextEncoder().encode(dados)
      : new Uint8Array(dados);

  let texto = "";

  bytes.forEach((byte) => {
    texto += String.fromCharCode(byte);
  });

  return btoa(texto)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/* =========================
   VALIDAR ADMINISTRADORA
========================= */

async function verificarAdministradora(
  idToken: string,
) {
  const resposta = await fetch(
    `${API_AUTH}/accounts:lookup?key=${API_KEY_PUBLICA}`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({ idToken }),
    },
  );

  if (!resposta.ok) {
    throw new Error("NAO_AUTENTICADO");
  }

  const dados = (await resposta.json()) as {
    users?: {
      localId?: string;
      disabled?: boolean;
    }[];
  };

  const usuario = dados.users?.[0];

  if (
    !usuario ||
    usuario.localId !== ADMIN_UID ||
    usuario.disabled
  ) {
    throw new Error("SEM_PERMISSAO");
  }
}

/* =========================
   VERIFICAR CADASTRO
========================= */

async function verificarCadastro(
  idToken: string,
  tecnicoId: string,
  usuario: string,
) {
  const resposta = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/tecnicos/${encodeURIComponent(tecnicoId)}`,
    {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    },
  );

  if (!resposta.ok) {
    throw new Error("TECNICO_NAO_ENCONTRADO");
  }

  const cadastro = (await resposta.json()) as {
    updateTime?: string;
    fields?: {
      authUid?: { stringValue?: string };
      usuario?: { stringValue?: string };
    };
  };

  if (cadastro.fields?.authUid?.stringValue) {
    throw new Error("ACESSO_EXISTENTE");
  }

  if (cadastro.fields?.usuario?.stringValue !== usuario) {
    throw new Error("USUARIO_DIVERGENTE");
  }
  if (!cadastro.updateTime) throw new Error("FALHA_ASSOCIACAO");
  return cadastro.updateTime;
}

/* =========================
   TOKEN ADMINISTRATIVO
========================= */

async function tokenAdministrativo() {
  const bruto =
    process.env["FIREBASE_SERVICE_ACCOUNT"];

  if (!bruto) {
    throw new Error("CONFIG");
  }

  let conta: ContaServico;

  try {
    conta = JSON.parse(bruto) as ContaServico;
  } catch {
    throw new Error("CONFIG");
  }

  if (
    !conta.client_email ||
    !conta.private_key ||
    conta.project_id !== PROJETO
  ) {
    throw new Error("CONFIG");
  }

  const pem = conta.private_key
    .replace(/-----[^-]+-----/g, "")
    .replace(/\s+/g, "");

  const der = Uint8Array.from(
    atob(pem),
    (caractere) => caractere.charCodeAt(0),
  );

  const chave = await crypto.subtle.importKey(
    "pkcs8",
    der,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const agora = Math.floor(Date.now() / 1000);

  const cabecalho = b64url(
    JSON.stringify({
      alg: "RS256",
      typ: "JWT",
    }),
  );

  const conteudo = b64url(
    JSON.stringify({
      iss: conta.client_email,

      scope:
        "https://www.googleapis.com/auth/identitytoolkit",

      aud: "https://oauth2.googleapis.com/token",

      iat: agora,
      exp: agora + 3600,
    }),
  );

  const corpo = `${cabecalho}.${conteudo}`;

  const assinatura = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    chave,
    new TextEncoder().encode(corpo),
  );

  const jwt = `${corpo}.${b64url(assinatura)}`;

  const resposta = await fetch(
    "https://oauth2.googleapis.com/token",
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded",
      },

      body: new URLSearchParams({
        grant_type:
          "urn:ietf:params:oauth:grant-type:jwt-bearer",

        assertion: jwt,
      }),
    },
  );

  if (!resposta.ok) {
    throw new Error("CONFIG");
  }

  const dados = (await resposta.json()) as {
    access_token?: string;
  };

  if (!dados.access_token) {
    throw new Error("CONFIG");
  }

  return dados.access_token;
}

/* =========================
   API DO FIREBASE AUTH
========================= */

async function chamarFirebase(
  token: string,
  endereco: string,
  corpo: object,
) {
  const resposta = await fetch(endereco, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },

    body: JSON.stringify(corpo),
  });

  const dados = (await resposta
    .json()
    .catch(() => ({}))) as {
    localId?: string;

    error?: {
      message?: string;
    };
  };

  if (!resposta.ok) {
    const mensagem = dados.error?.message ?? "";

    if (
      mensagem.includes("EMAIL_EXISTS") ||
      mensagem.includes("DUPLICATE_EMAIL")
    ) {
      throw new Error("USUARIO_EXISTE");
    }

    if (
      mensagem.includes("WEAK_PASSWORD") ||
      mensagem.includes("PASSWORD_DOES_NOT_MEET_REQUIREMENTS")
    ) {
      throw new Error("SENHA_INVALIDA");
    }

    if (mensagem.includes("INVALID_EMAIL")) {
      throw new Error("USUARIO_INVALIDO");
    }

    throw new Error("FALHA_AUTH");
  }

  return dados;
}

/* =========================
   MENSAGENS DE ERRO
========================= */

const mensagens: Record<string, string> = {
  CONFIG:
    "As credenciais administrativas do Firebase ainda não estão configuradas corretamente.",

  NAO_AUTENTICADO:
    "Sua sessão expirou. Entre novamente.",

  SEM_PERMISSAO:
    "Somente a administradora pode criar contas de técnicos.",

  TECNICO_NAO_ENCONTRADO:
    "Não foi possível localizar o cadastro do técnico.",

  ACESSO_EXISTENTE:
    "Este técnico já possui uma conta de acesso.",

  USUARIO_DIVERGENTE:
    "Salve o usuário no cadastro antes de gerar o acesso.",

  USUARIO_EXISTE:
    "Este usuário já está em uso.",

  USUARIO_INVALIDO:
    "O nome de usuário informado é inválido.",

  SENHA_INVALIDA:
    "A senha não atende aos requisitos de segurança.",

  FALHA_AUTH:
    "Não foi possível criar a conta no Firebase Authentication.",

  FALHA_ASSOCIACAO:
    "Não foi possível concluir a configuração da conta.",
};

/* =========================
   CRIAR CONTA DO TÉCNICO
========================= */

export const gerenciarContaTecnico =
  createServerFn({ method: "POST" })
    .inputValidator((dados) =>
      entrada.parse(dados),
    )
    .handler(
      async ({
        data,
      }): Promise<
        | { ok: true; uid: string }
        | { ok: false; erro: string }
      > => {
        let uidCriado: string | undefined;
        let token: string | undefined;
        let associacaoIniciada = false;

        try {
          await verificarAdministradora(
            data.idToken,
          );

          const versao = await verificarCadastro(
            data.idToken,
            data.tecnicoId,
            data.usuario,
          );

          token = await tokenAdministrativo();

          const emailInterno =
            `${data.usuario}@${DOMINIO_INTERNO}`;

          /* Criar usuário inicialmente desativado. */

          const criado = await chamarFirebase(
            token,

            `${API_AUTH}/accounts:signUp?key=${API_KEY_PUBLICA}`,

            {
              targetProjectId: PROJETO,

              email: emailInterno,

              password: data.senha,

              displayName: data.nome,

              disabled: true,
            },
          );

          if (!criado.localId) {
            throw new Error("FALHA_AUTH");
          }

          uidCriado = criado.localId;

          if (uidCriado === ADMIN_UID) {
            throw new Error("SEM_PERMISSAO");
          }

          /* Definir as permissões do técnico. */

          await chamarFirebase(
            token,

            `${API_AUTH}/projects/${PROJETO}/accounts:update`,

            {
              localId: uidCriado,

              customAttributes: JSON.stringify({
                papel: "tecnico",
                tecnicoId: data.tecnicoId,
              }),

              disableUser: true,
            },
          );

          // Atualizar somente authUid, usando o token da administradora.
          // A precondição impede sobrescrever um cadastro alterado em paralelo.
          const parametros = new URLSearchParams({
            "updateMask.fieldPaths": "authUid",
            "currentDocument.updateTime": versao,
          });
          associacaoIniciada = true;
          const associacao = await fetch(
            `https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/tecnicos/${encodeURIComponent(data.tecnicoId)}?${parametros}`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${data.idToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ fields: { authUid: { stringValue: uidCriado } } }),
            },
          );
          if (!associacao.ok) throw new Error("FALHA_ASSOCIACAO");

          await chamarFirebase(token, `${API_AUTH}/projects/${PROJETO}/accounts:update`, {
            localId: uidCriado,
            disableUser: false,
          });

          return {
            ok: true,
            uid: uidCriado,
          };
        } catch (erro) {
          if (associacaoIniciada) {
            return { ok: false, erro: "A conta pode ter sido criada ou associada, mas a conclusão não foi confirmada. Confira o Authentication e o cadastro antes de tentar novamente." };
          }
          /*
            Se a criação falhar após gerar uma conta,
            tentar remover exclusivamente a conta
            recém-criada nesta operação.
          */

          if (
            token &&
            uidCriado &&
            uidCriado !== ADMIN_UID
          ) {
            try {
              await chamarFirebase(
                token,

                `${API_AUTH}/projects/${PROJETO}/accounts:delete`,

                {
                  localId: uidCriado,
                },
              );
            } catch {
              return {
                ok: false,

                erro:
                  "A configuração falhou e uma conta desativada pode ter permanecido no Firebase. Verifique antes de tentar novamente.",
              };
            }
          }

          const codigo =
            erro instanceof Error
              ? erro.message
              : "";

          return {
            ok: false,

            erro:
              mensagens[codigo] ??
              "Não foi possível concluir a criação da conta.",
          };
        }
      },
    );
