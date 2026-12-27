import { test, expect } from "vitest";
import { captive } from "../src/checks/captive";
import { fake } from "./fake";
test.each([
  [200, "success ", "text/plain", "ok"],
  [200, "success", "text/html", "warn"],
  [302, "", "", "warn"],
  [200, "login", "", "warn"],
  [503, "", "", "skipped"],
] as const)("HTTP %i %s %s", async (status, body, contentType, expected) =>
  expect(
    (
      await captive(
        fake({ httpProbe: async () => ({ status, body, contentType }) }),
      )
    ).status,
  ).toBe(expected),
);
test("network failure", async () =>
  expect(
    (
      await captive(
        fake({
          httpProbe: async () => {
            throw Error();
          },
        }),
      )
    ).reason,
  ).toBe("unreachable"));
