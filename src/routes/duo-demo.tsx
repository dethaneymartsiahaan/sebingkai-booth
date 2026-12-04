import { createFileRoute, redirect } from "@tanstack/react-router";

// Old address kept alive: the Duo prototype now lives inside /booths.
export const Route = createFileRoute("/duo-demo")({
  beforeLoad: () => {
    throw redirect({ to: "/booths", search: { mode: "duo" } });
  },
});
