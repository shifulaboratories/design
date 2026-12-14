import type { ComponentType } from "react";
import SettingsPage from "./settings-page";
import DashboardOverview from "./dashboard-overview";
import LandingPage from "./landing-page";
import AgentWorkspace from "./agent-workspace";
import PipelineReview from "./pipeline-review";

/** Recipe slug → the screen it renders. */
export const recipeScreens: Record<string, ComponentType> = {
  "settings-page": SettingsPage,
  "dashboard-overview": DashboardOverview,
  "landing-page": LandingPage,
  "agent-workspace": AgentWorkspace,
  "pipeline-review": PipelineReview,
};
