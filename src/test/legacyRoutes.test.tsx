import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { Route as DuoDemoRoute } from "@/routes/duo-demo";
import { Route as SoloRoute } from "@/routes/solo";

type RedirectRoute = {
  options: { beforeLoad?: (ctx: never) => unknown };
};

// The standalone pages are gone; their old addresses must still land in /booths.
function redirectOptions(route: RedirectRoute): Record<string, unknown> {
  try {
    route.options.beforeLoad?.({} as never);
  } catch (err) {
    if (isRedirect(err)) {
      return (err as Response & { options: Record<string, unknown> }).options;
    }
    throw err;
  }
  throw new Error("route did not redirect");
}

describe("Legacy booth addresses", () => {
  it("sends /solo to the Solo booth", () => {
    const options = redirectOptions(SoloRoute);
    expect(options["to"]).toBe("/booths");
    expect(options["search"]).toEqual({ mode: "solo" });
  });

  it("sends /duo-demo to the Duo booth", () => {
    const options = redirectOptions(DuoDemoRoute);
    expect(options["to"]).toBe("/booths");
    expect(options["search"]).toEqual({ mode: "duo" });
  });
});
