import type { Rule } from "../engine";
const id = "all-ok";
const rule: Rule = {
  id,
  priority: 100,
  evaluate() {
    return true ? { ruleId: id, messageKey: id, severity: "ok" } : null;
  },
};
export default rule;
