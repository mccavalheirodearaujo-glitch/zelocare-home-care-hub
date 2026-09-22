import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/pacientes")({
  component: () => <Outlet />,
});
