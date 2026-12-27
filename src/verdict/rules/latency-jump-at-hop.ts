import type { Rule } from "../engine";
import { average } from "../../checks/traceroute";
const id = "latency-jump-at-hop";
const rule: Rule = {
  id,
  priority: 82,
  evaluate(c) {
    const route = c.traces?.find((t) => t.data?.latencyJumpHop)?.data;
    if (!route) return null;
    const n = route.latencyJumpHop!;
    const hop = route.hops.find((h) => h.hop === n)!;
    const previous = route.hops.filter((h) => h.hop < n && h.ip).at(-1)!;
    const ms = Math.round(average(hop) - average(previous));
    return {
      ruleId: id,
      severity: "warn",
      messageKey: id,
      actionKey: n <= 2 ? "route-near" : "route-latency-far",
      params: { n, ip: hop.ip ?? "?", ms },
    };
  },
};
export default rule;
