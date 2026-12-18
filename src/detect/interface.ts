import type { Env } from "../types";
import type { Route } from "./parse-gateway";
export function active(
  all: ReturnType<Env["networkInterfaces"]>,
  route?: Route,
) {
  const rows = Object.entries(all).flatMap(([name, list]) =>
    (list ?? [])
      .filter((i) => !i.internal && i.family === "IPv4")
      .map((i) => ({ name, ipv4: i.address })),
  );
  return (
    rows.find((r) => r.ipv4 === route?.localIp || r.name === route?.iface) ??
    rows.find(
      (r) =>
        !/^(lo|docker|veth|br-|virbr|vmnet|vboxnet|utun|awdl|llw|tailscale|zt)|vEthernet|VirtualBox|VMware/i.test(
          r.name,
        ),
    )
  );
}
