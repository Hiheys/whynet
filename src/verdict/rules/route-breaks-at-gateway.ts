import type { Rule } from "../engine";

const id = "route-breaks-at-gateway";
const rule: Rule = {
  id,
  priority: 46,
  evaluate(c) {
    if (
      !c.traces?.some((t) => t.status === "fail" && t.data?.firstBadHop === 1)
    )
      return null;
    return {
      ruleId: id,
      severity: "fail",
      messageKey: id,
      actionKey: id + ".action",
    };
  },
};
export default rule;
