import { test, expect } from "vitest";
import { valid } from "../src/host";
test("host validation", () => {
  for (const h of ["example.com", "1.1.1.1", "sub-domain.example.co.uk"])
    expect(valid(h)).toBe(true);
  for (const h of ["-n", "a b", "a;ls", "a".repeat(254), "::1"])
    expect(valid(h)).toBe(false);
});
