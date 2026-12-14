import type { ComponentType } from "react";
import ThinkingIndicator from "./thinking-indicator";
import ReasoningTrace from "./reasoning-trace";
import TaskRows from "./task-rows";
import ToolCalls from "./tool-calls";
import ApprovalCard from "./approval-card";
import PromptComposer from "./prompt-composer";
import RecommendationCard from "./recommendation-card";
import ActivityFeed from "./activity-feed";
import Avatar from "./avatar";
import Badge from "./badge";
import Button from "./button";
import Card from "./card";
import CtaBanner from "./cta-banner";
import DataTable from "./data-table";
import Eyebrow from "./eyebrow";
import Faq from "./faq";
import FeatureGrid from "./feature-grid";
import Hero from "./hero";
import IndexList from "./index-list";
import Input from "./input";
import KanbanBoard from "./kanban-board";
import LogoCloud from "./logo-cloud";
import Navbar from "./navbar";
import Pricing from "./pricing";
import Progress from "./progress";
import SegmentedControl from "./segmented-control";
import SiteFooter from "./site-footer";
import StatCard from "./stat-card";
import Steps from "./steps";
import Switch from "./switch";
import Testimonial from "./testimonial";
import TrustChips from "./trust-chips";
import TileButtonDemo from "./tile-button";
import AppFrameDemo from "./app-frame";
import MetricTileDemo from "./metric-tile";
import PipelineBoardDemo from "./pipeline-board";
import EntityListDemo from "./entity-list";
import TaskQueueDemo from "./task-queue";
import CitedAnswerDemo from "./cited-answer";
import CommandSearchDemo from "./command-search";
import AssuranceChipsDemo from "./assurance-chips";
import WeekTimelineDemo from "./week-timeline";
import FloatingNavDemo from "./floating-nav";
import SplitHeroDemo from "./split-hero";
import BentoFeaturesDemo from "./bento-features";
import CompareTableDemo from "./compare-table";
import TestimonialWallDemo from "./testimonial-wall";
import ContactRecordDemo from "./contact-record";
import CompanyProfileDemo from "./company-profile";
import LeadScoreChipDemo from "./lead-score-chip";
import DealPipelineDemo from "./deal-pipeline";
import DealStageTimelineDemo from "./deal-stage-timeline";
import CrmActivityFeedDemo from "./crm-activity-feed";
import InboxDemo from "./inbox";
import LeadCaptureFormDemo from "./lead-capture-form";
import WorkflowBuilderDemo from "./workflow-builder";
import AutomationRunLogDemo from "./automation-run-log";
import SyncStatusDemo from "./sync-status";

export const demos: Record<string, ComponentType> = {
  "activity-feed": ActivityFeed,
  avatar: Avatar,
  badge: Badge,
  button: Button,
  card: Card,
  "cta-banner": CtaBanner,
  "data-table": DataTable,
  eyebrow: Eyebrow,
  faq: Faq,
  "feature-grid": FeatureGrid,
  hero: Hero,
  "index-list": IndexList,
  input: Input,
  "kanban-board": KanbanBoard,
  "logo-cloud": LogoCloud,
  navbar: Navbar,
  pricing: Pricing,
  progress: Progress,
  "segmented-control": SegmentedControl,
  "site-footer": SiteFooter,
  "stat-card": StatCard,
  steps: Steps,
  switch: Switch,
  testimonial: Testimonial,
  "trust-chips": TrustChips,
  "thinking-indicator": ThinkingIndicator,
  "reasoning-trace": ReasoningTrace,
  "task-rows": TaskRows,
  "tool-calls": ToolCalls,
  "approval-card": ApprovalCard,
  "prompt-composer": PromptComposer,
  "recommendation-card": RecommendationCard,
  "tile-button": TileButtonDemo,
  "app-frame": AppFrameDemo,
  "metric-tile": MetricTileDemo,
  "pipeline-board": PipelineBoardDemo,
  "entity-list": EntityListDemo,
  "task-queue": TaskQueueDemo,
  "cited-answer": CitedAnswerDemo,
  "command-search": CommandSearchDemo,
  "assurance-chips": AssuranceChipsDemo,
  "week-timeline": WeekTimelineDemo,
  "floating-nav": FloatingNavDemo,
  "split-hero": SplitHeroDemo,
  "bento-features": BentoFeaturesDemo,
  "compare-table": CompareTableDemo,
  "testimonial-wall": TestimonialWallDemo,
  "contact-record": ContactRecordDemo,
  "company-profile": CompanyProfileDemo,
  "lead-score-chip": LeadScoreChipDemo,
  "deal-pipeline": DealPipelineDemo,
  "deal-stage-timeline": DealStageTimelineDemo,
  "crm-activity-feed": CrmActivityFeedDemo,
  "inbox": InboxDemo,
  "lead-capture-form": LeadCaptureFormDemo,
  "workflow-builder": WorkflowBuilderDemo,
  "automation-run-log": AutomationRunLogDemo,
  "sync-status": SyncStatusDemo,
};
