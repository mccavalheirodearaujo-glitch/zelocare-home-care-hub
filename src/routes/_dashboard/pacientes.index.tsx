import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  CalendarDays,
  CreditCard,
  Eye,
  FileDown,
  HeartPulse,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";

import {
  listarPacientes,
  pacientesFicticios,
  excluirPaciente,
  consumirMensagemPacientes,
  type Paciente,
} from "@/lib/pacientes";

import {
  listarTecnicos,
  listarTecnicosDoPaciente,
  type Tecnico,
} from "@/lib/tecnicos";

export const Route = createFileRoute("/_dashboard/pacientes/")({
  head: () => ({
    meta: [
      { title: "Pacientes — ZeloCare" },
      {
        name: "description",
        content: "Gestão de pacientes da clínica de Home Care.",
      },
      {
        property: "og:title",
        content: "Pacientes — ZeloCare",
      },
      {
        property: "og:description",
        content: "Gestão de pacientes da clínica de Home Care.",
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

  component: PacientesPage,
});

function PacientesPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>(pacientesFicticios);

  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);

  const [confirmando, setConfirmando] = useState<Paciente | null>(null);

  const [visualizando, setVisualizando] = useState<Paciente | null>(null);

  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");

  const [idsTecnicosVinculados, setIdsTecnicosVinculados] = useState<string[]>([]);

  useEffect(() => {
    setPacientes(listarPacientes());
    setTecnicos(listarTecnicos());
    setMensagem(consumirMensagemPacientes());

    const receberMensagem = (evento: Event) => {
      const mensagemEvento = (evento as CustomEvent<string>).detail;

      setMensagem(mensagemEvento);
    };

    window.addEventListener("zelocare:pacientes-mensagem", receberMensagem);

    return () => window.removeEventListener("zelocare:pacientes-mensagem", receberMensagem);
  }, []);

  /* =========================
