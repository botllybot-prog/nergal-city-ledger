import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("keeps demo and account mailboxes on separate routes for every branch unit", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const unit of ['registry', 'director', 'd1', 'd2', 'd3', 'd4', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']) {
      expect(router.matchRoutes(`/demo/unit/${unit}`).at(-1)?.routeId).toBe('/demo/unit/$unitId');
      expect(router.matchRoutes(`/unit/${unit}`).at(-1)?.routeId).toBe('/_authenticated/unit/$unitId');
    }
  });
});
