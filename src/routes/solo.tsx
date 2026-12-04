import { createFileRoute, redirect } from "@tanstack/react-router";

// Old address kept alive: the Solo photobooth now lives inside /booths.
export const Route = createFileRoute("/solo")({
  beforeLoad: () => {
    throw redirect({ to: "/booths", search: { mode: "solo" } });
  },
});
