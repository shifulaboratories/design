import type { ComponentType } from "react";
import AgencySite from "./agency-site";
import ClientPortal from "./client-portal";
import Crm from "./crm";
import OpsDashboard from "./ops-dashboard";

export const templatePages: Record<string, ComponentType> = {
  crm: Crm,
  "client-portal": ClientPortal,
  "ops-dashboard": OpsDashboard,
  "agency-site": AgencySite,
};
