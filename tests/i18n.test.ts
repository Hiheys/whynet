import { test, expect } from "vitest";
import en from "../src/i18n/en";
import pl from "../src/i18n/pl";
import { detectLang } from "../src/i18n";
test("locale parity", () => {
  expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort());
  expect(detectLang(undefined, { LC_MESSAGES: "pl_PL", LANG: "en" })).toBe(
    "pl",
  );
});
