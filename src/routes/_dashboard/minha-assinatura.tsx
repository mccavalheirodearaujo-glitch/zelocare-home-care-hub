
import { createFileRoute } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";

import {
  PenLine,
  Eraser,
  Save,
  Info,
} from "lucide-react";

import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute(
  "/_dashboard/minha-assinatura",
)({
  head: () => ({
    meta: [
      { title: "Minha Assinatura — ZeloCare" },
    ],
  }),
  component: MinhaAssinaturaPage,
});

function MinhaAssinaturaPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const desenhando = useRef(false);

  const [tecnicoId, setTecnicoId] = useState("");
  const [nome, setNome] = useState("");
  const [coren, setCoren] = useState("");
  const [assinatura, setAssinatura] = useState("");
  const [temDesenho, setTemDesenho] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const usuario = auth.currentUser;

        if (!usuario) {
          throw new Error("Sessão não autenticada.");
        }

        const token = await usuario.getIdTokenResult();
        const id = token.claims["tecnicoId"];

        if (
          token.claims["papel"] !== "tecnico" ||
          typeof id !== "string" ||
          !id
        ) {
          throw new Error("Acesso não autorizado.");
        }

        const cadastro = await getDoc(
          doc(db, "tecnicos", id),
        );

        if (
          !cadastro.exists() ||
          cadastro.data()["authUid"] !== usuario.uid
        ) {
          throw new Error("Cadastro não autorizado.");
        }

        if (!ativo) return;

        const dados = cadastro.data();

        setTecnicoId(id);
        setNome(String(dados["nome"] ?? ""));
        setCoren(String(dados["coren"] ?? ""));

        const imagem = dados["assinatura"];

        if (
          typeof imagem === "string" &&
          imagem.startsWith("data:image/png;base64,")
        ) {
          setAssinatura(imagem);
        }
      } catch (error) {
        if (!ativo) return;

        console.error(
          "Erro ao carregar assinatura:",
          error,
        );

        setErro(
          "Não foi possível carregar seu cadastro.",
        );
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, []);

  function obterCoordenadas(
    event: PointerEvent<HTMLCanvasElement>,
  ) {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();

    return {
      x:
        (event.clientX - rect.left) *
        (canvas.width / rect.width),
      y:
        (event.clientY - rect.top) *
        (canvas.height / rect.height),
    };
  }

  function iniciarDesenho(
    event: PointerEvent<HTMLCanvasElement>,
  ) {
    if (salvando || carregando || !tecnicoId) return;
    if (event.button !== 0) return;
    if (desenhando.current) return;

    const canvas = event.currentTarget;
    const contexto = canvas.getContext("2d");

    if (!contexto) return;

    event.preventDefault();

    canvas.setPointerCapture(event.pointerId);

    const { x, y } = obterCoordenadas(event);

    contexto.strokeStyle = "#172033";
    contexto.lineWidth = 3;
    contexto.lineCap = "round";
    contexto.lineJoin = "round";

    contexto.beginPath();
    contexto.moveTo(x, y);

    desenhando.current = true;

    setErro("");
    setMensagem("");
  }

  function continuarDesenho(
    event: PointerEvent<HTMLCanvasElement>,
  ) {
    if (!desenhando.current) return;

    const canvas = event.currentTarget;

    if (!canvas.hasPointerCapture(event.pointerId)) {
      return;
    }

    const contexto = canvas.getContext("2d");

    if (!contexto) return;

    event.preventDefault();

    const { x, y } = obterCoordenadas(event);

    contexto.lineTo(x, y);
    contexto.stroke();

    setTemDesenho(true);
  }

  function finalizarDesenho(
    event: PointerEvent<HTMLCanvasElement>,
  ) {
    const canvas = event.currentTarget;

    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
      desenhando.current = false;
    }
  }

  function limparCanvas() {
    const canvas = canvasRef.current;
    const contexto = canvas?.getContext("2d");

    if (canvas && contexto) {
      contexto.clearRect(
        0,
        0,
        canvas.width,
        canvas.height,
      );
    }

    desenhando.current = false;
    setTemDesenho(false);
  }

  function limpar() {
    if (salvando) return;

    limparCanvas();
    setErro("");
    setMensagem("");
  }

  async function salvarAssinatura() {
    if (salvando || !temDesenho || !tecnicoId) {
      return;
    }

    const canvas = canvasRef.current;

    if (!canvas) return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const usuario = auth.currentUser;

      if (!usuario) {
        throw new Error("Sessão não autenticada.");
      }

      const token = await usuario.getIdTokenResult();

      if (
        token.claims["papel"] !== "tecnico" ||
        token.claims["tecnicoId"] !== tecnicoId
      ) {
        throw new Error("Acesso não autorizado.");
      }

      const imagem = canvas.toDataURL("image/png");

      if (imagem.length > 150000) {
        throw new Error("Assinatura muito grande.");
      }

      await updateDoc(
        doc(db, "tecnicos", tecnicoId),
        {
          assinatura: imagem,
        },
      );

      setAssinatura(imagem);

      limparCanvas();

      setMensagem(
        "Assinatura salva com sucesso!",
      );
    } catch (error) {
      console.error(
        "Erro ao salvar assinatura:",
        error,
      );

      setErro(
        "Não foi possível salvar a assinatura. Tente novamente.",
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* CABEÇALHO */}

      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Minha Assinatura
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Cadastre sua assinatura para utilização nos
          registros de evolução.
        </p>
      </div>

      {carregando && (
        <p
          role="status"
          className="text-sm text-muted-foreground"
        >
          Carregando seu cadastro...
        </p>
      )}

      {erro && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          {erro}
        </p>
      )}

      {mensagem && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          {mensagem}
        </p>
      )}

      {!carregando && tecnicoId && (
        <>
          {/* IDENTIFICAÇÃO DO PROFISSIONAL */}

          <section className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Técnico de Enfermagem
            </p>

            <h2 className="mt-1 text-lg font-semibold text-foreground">
              {nome}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              COREN: {coren || "Não informado"}
            </p>
          </section>

          {/* ASSINATURA CADASTRADA */}

          {assinatura && (
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-foreground">
                  Assinatura cadastrada
                </h2>

                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  Cadastrada
                </span>
              </div>

              <div className="flex min-h-32 items-center justify-center rounded-lg border border-border bg-white p-3">
                <img
                  src={assinatura}
                  alt="Sua assinatura cadastrada"
                  className="max-h-40 max-w-full object-contain"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Para substituir sua assinatura, desenhe
                uma nova no campo abaixo e salve.
              </p>
            </section>
          )}

          {/* CAMPO PARA ASSINAR */}

          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                <PenLine className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold text-foreground">
                  {assinatura
                    ? "Nova assinatura"
                    : "Cadastrar assinatura"}
                </h2>

                <p className="text-xs text-muted-foreground">
                  Utilize o mouse ou o dedo para assinar.
                </p>
              </div>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="overflow-hidden rounded-lg border border-dashed border-border bg-white">
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={300}
                  aria-label="Campo para desenhar sua assinatura"
                  onPointerDown={iniciarDesenho}
                  onPointerMove={continuarDesenho}
                  onPointerUp={finalizarDesenho}
                  onPointerCancel={finalizarDesenho}
                  onLostPointerCapture={() => {
                    desenhando.current = false;
                  }}
                  className="block h-auto w-full cursor-crosshair touch-none"
                />

                <div className="mx-8 border-t border-slate-200 pb-3 pt-2 text-center text-xs text-slate-400">
                  Assinatura do profissional
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={limpar}
                  disabled={salvando || !temDesenho}
                  className="gap-2 shadow-none"
                >
                  <Eraser className="h-4 w-4" />
                  Limpar
                </Button>

                <Button
                  type="button"
                  onClick={salvarAssinatura}
                  disabled={salvando || !temDesenho}
                  className="gap-2 shadow-none"
                >
                  <Save className="h-4 w-4" />

                  {salvando
                    ? "Salvando..."
                    : "Salvar assinatura"}
                </Button>
              </div>
            </div>
          </section>

          {/* ORIENTAÇÃO */}

          <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Sobre sua assinatura
              </p>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Sua assinatura é pessoal e será utilizada
                na identificação dos seus registros de
                evolução. Não compartilhe suas credenciais
                de acesso com outros profissionais.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
