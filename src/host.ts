import { isIPv4 } from "node:net";
export function valid(host: string) {
  return (
    isIPv4(host) ||
    (/^[a-zA-Z0-9.-]{1,253}$/.test(host) &&
      !/^[.0-9]+$/.test(host) &&
      host
        .replace(/\.$/, "")
        .split(".")
        .every((label) =>
          /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label),
        ))
  );
}
