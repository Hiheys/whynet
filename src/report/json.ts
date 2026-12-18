import type { Report } from "../types";
export const json = (report: Report) => JSON.stringify(report, null, 2);
