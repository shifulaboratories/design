import type { ComponentType } from "react";
import { CrmExample } from "./crm-example";
import { LandingExample } from "./landing-example";
import { OpsExample } from "./ops-example";

/** Example site components by showcase slug (see lib/showcase.ts). */
export const examples: Record<string, ComponentType> = {
  crm: CrmExample,
  "ops-dashboard": OpsExample,
  "landing-page": LandingExample,
};
