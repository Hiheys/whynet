import type { Rule } from "../engine";

const id = "route-breaks-at-hop";
const rule: Rule = {
  id,
  priority: 45,
  evaluate(c) {
    const route = c.traces?.find(
      (t) => t.status === "fail" && (t.data?.firstBadHop ?? 0) > 1,
    )?.data;
    if (!route || c.gateway.status !== "ok") return null;
    const n = route.firstBadHop! - 1;
    const ip = route.hops.find((h) => h.hop === n)?.ip ?? "?";
    return {
      ruleId: id,
      severity: "fail",
      messageKey: id,
      actionKey: n <= 2 ? "route-near" : "route-far",
      params: { n, ip },
    };
  },
};
export default rule;
