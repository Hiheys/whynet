import { test, expect } from "vitest";
import { parse } from "../src/args";
import { shouldPause } from "../src/pause";
import pkg from "../package.json";
test.each([
  "; rm -rf /",
  "a b",
  "-n",
  "--timeout=31",
  "--timeout=0",
  "--lang=fr",
])("usage %s", (arg) => expect(parse([arg]).code).toBe(64));
test("flags", () => {
  expect(parse(["--version"]).text).toBe(pkg.version);
  expect(parse(["--help", "--lang", "pl"]).text).toContain("Pomoc");
  expect(parse(["--lang", "pl"]).lang).toBe("pl");
  expect(shouldPause(true, "win32", {})).toBe(false);
});
test.each([
  "--json --share",
  "--watch --share",
  "--watch --trace",
  "--trace --no-trace",
  "--redact",
])("incompatible %s", (args) => expect(parse(args.split(" ")).code).toBe(64));
