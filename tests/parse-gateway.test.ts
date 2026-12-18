import { readFile } from "node:fs/promises";
import { test, expect } from "vitest";
import { windows, linux, unix } from "../src/detect/parse-gateway";
test("default routes", async () => {
  const read = (n: string) =>
      readFile("tests/fixtures/route/" + n + ".txt", "utf8"),
    gateway = "192.168.1.1";
  expect(windows(await read("windows-route-print"))).toEqual({
    gateway,
    localIp: "192.168.1.5",
  });
  expect(linux(await read("linux-proc-net-route"))).toEqual({
    gateway,
    iface: "eth2",
  });
  expect(unix(await read("macos-route-get"))).toEqual({
    gateway,
    iface: "en0",
  });
  expect(unix("default via 192.168.1.1 dev eth0")).toEqual({
    gateway,
    iface: "eth0",
  });
});
