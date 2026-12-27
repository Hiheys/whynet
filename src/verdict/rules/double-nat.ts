import type { Rule } from "../engine";
import { privateIp } from "../../private";
const id = "double-nat";
const rule: Rule = {
  id,
  priority: 95,
  evaluate(c) {
    if (
      !c.traces?.some((t) =>
        [1, 2].every((n) =>
          privateIp(t.data?.hops.find((h) => h.hop === n)?.ip ?? ""),
        ),
      )
    )
      return null;
    return {
      ruleId: id,
      severity: "info",
      messageKey: id,
      actionKey: id + ".action",
    };
  },
};
export default rule;
