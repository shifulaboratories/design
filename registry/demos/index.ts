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
import AppSidebarDemo from "./app-sidebar";
import PageHeaderDemo from "./page-header";
import SettingsPanelDemo from "./settings-panel";
import EmptyStateDemo from "./empty-state";
import NotificationListDemo from "./notification-list";
import AreaChartDemo from "./area-chart";
import BarChartDemo from "./bar-chart";
import LineChartDemo from "./line-chart";
import SparklineDemo from "./sparkline";
import DataGridDemo from "./data-grid";
import DonutBreakdownDemo from "./donut-breakdown";
import ConversionFunnelDemo from "./conversion-funnel";
import ActivityHeatmapDemo from "./activity-heatmap";
import PlanUsageDemo from "./plan-usage";
import BillingHistoryDemo from "./billing-history";
import TeamMembersDemo from "./team-members";
import IntegrationGridDemo from "./integration-grid";
import OnboardingChecklistDemo from "./onboarding-checklist";
import PricingTableDemo from "./pricing-table";
import CaseStudyDemo from "./case-study";
import LogoWallDemo from "./logo-wall";
import RoiCalculatorDemo from "./roi-calculator";
import BookCallDemo from "./book-call";
import DataChatDemo from "./data-chat";
import AgentTrackerDemo from "./agent-tracker";
import DocumentReviewDemo from "./document-review";
import AutomationRuleDemo from "./automation-rule";
import RunHealthDemo from "./run-health";
import HoursSavedDemo from "./hours-saved";
import IntegrationRecipesDemo from "./integration-recipes";
import ApprovalQueueDemo from "./approval-queue";
import SopChecklistDemo from "./sop-checklist";
import BookingCalendarDemo from "./booking-calendar";
import InvoiceTableDemo from "./invoice-table";
import TeamCapacityDemo from "./team-capacity";
import ClientPortalDemo from "./client-portal";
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

import IssueRowsDemo from "./issue-rows";
import ShortcutListDemo from "./shortcut-list";
import BalanceCardDemo from "./balance-card";
import TransactionTableDemo from "./transaction-table";
import ChapterHeaderDemo from "./chapter-header";
import BigQuoteDemo from "./big-quote";
import FloatingDockDemo from "./floating-dock";
import ToastStackDemo from "./toast-stack";
import ServicePickerDemo from "./service-picker";
import VisitTrackerDemo from "./visit-tracker";
import AppShellDemo from "./app-shell";
import AppTopbarDemo from "./app-topbar";
import BreadcrumbsDemo from "./breadcrumbs";
import TabsDemo from "./tabs";
import DropdownMenuDemo from "./dropdown-menu";
import TooltipDemo from "./tooltip";
import DialogDemo from "./dialog";
import DrawerDemo from "./drawer";
import CommandDialogDemo from "./command-dialog";
import SettingsLayoutDemo from "./settings-layout";
import AuthFormDemo from "./auth-form";
import AuthSplitDemo from "./auth-split";
import AnnouncementBarDemo from "./announcement-bar";
import MegaNavDemo from "./mega-nav";
import MegaFooterDemo from "./mega-footer";
import HeroProductDemo from "./hero-product";
import HeroCenteredDemo from "./hero-centered";
import FeatureRowsDemo from "./feature-rows";
import FeatureTabsDemo from "./feature-tabs";
import FaqGridDemo from "./faq-grid";
import StatsBandDemo from "./stats-band";
import CtaCenteredDemo from "./cta-centered";
import TeamGridDemo from "./team-grid";
import ArticleCardsDemo from "./article-cards";
import NewsletterSignupDemo from "./newsletter-signup";
import ContactSectionDemo from "./contact-section";
import FormFieldDemo from "./form-field";
import TextFieldDemo from "./text-field";
import SelectDemo from "./select";
import ChoiceGroupDemo from "./choice-group";
import ComboboxDemo from "./combobox";
import DatePickerDemo from "./date-picker";
import FileUploadDemo from "./file-upload";
import ValidationSummaryDemo from "./validation-summary";
import MultiStepFormDemo from "./multi-step-form";
import LeadIntakeFormDemo from "./lead-intake-form";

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
  "app-sidebar": AppSidebarDemo,
  "page-header": PageHeaderDemo,
  "settings-panel": SettingsPanelDemo,
  "empty-state": EmptyStateDemo,
  "notification-list": NotificationListDemo,
  "area-chart": AreaChartDemo,
  "bar-chart": BarChartDemo,
  "line-chart": LineChartDemo,
  sparkline: SparklineDemo,
  "data-grid": DataGridDemo,
  "donut-breakdown": DonutBreakdownDemo,
  "conversion-funnel": ConversionFunnelDemo,
  "activity-heatmap": ActivityHeatmapDemo,
  "plan-usage": PlanUsageDemo,
  "billing-history": BillingHistoryDemo,
  "team-members": TeamMembersDemo,
  "integration-grid": IntegrationGridDemo,
  "onboarding-checklist": OnboardingChecklistDemo,
  "pricing-table": PricingTableDemo,
  "case-study": CaseStudyDemo,
  "logo-wall": LogoWallDemo,
  "roi-calculator": RoiCalculatorDemo,
  "book-call": BookCallDemo,
  "data-chat": DataChatDemo,
  "agent-tracker": AgentTrackerDemo,
  "document-review": DocumentReviewDemo,
  "automation-rule": AutomationRuleDemo,
  "run-health": RunHealthDemo,
  "hours-saved": HoursSavedDemo,
  "integration-recipes": IntegrationRecipesDemo,
  "approval-queue": ApprovalQueueDemo,
  "sop-checklist": SopChecklistDemo,
  "booking-calendar": BookingCalendarDemo,
  "invoice-table": InvoiceTableDemo,
  "team-capacity": TeamCapacityDemo,
  "client-portal": ClientPortalDemo,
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
  "issue-rows": IssueRowsDemo,
  "shortcut-list": ShortcutListDemo,
  "balance-card": BalanceCardDemo,
  "transaction-table": TransactionTableDemo,
  "chapter-header": ChapterHeaderDemo,
  "big-quote": BigQuoteDemo,
  "floating-dock": FloatingDockDemo,
  "toast-stack": ToastStackDemo,
  "service-picker": ServicePickerDemo,
  "visit-tracker": VisitTrackerDemo,
  "app-shell": AppShellDemo,
  "app-topbar": AppTopbarDemo,
  "breadcrumbs": BreadcrumbsDemo,
  "tabs": TabsDemo,
  "dropdown-menu": DropdownMenuDemo,
  "tooltip": TooltipDemo,
  "dialog": DialogDemo,
  "drawer": DrawerDemo,
  "command-dialog": CommandDialogDemo,
  "settings-layout": SettingsLayoutDemo,
  "auth-form": AuthFormDemo,
  "auth-split": AuthSplitDemo,
  "announcement-bar": AnnouncementBarDemo,
  "mega-nav": MegaNavDemo,
  "mega-footer": MegaFooterDemo,
  "hero-product": HeroProductDemo,
  "hero-centered": HeroCenteredDemo,
  "feature-rows": FeatureRowsDemo,
  "feature-tabs": FeatureTabsDemo,
  "faq-grid": FaqGridDemo,
  "stats-band": StatsBandDemo,
  "cta-centered": CtaCenteredDemo,
  "team-grid": TeamGridDemo,
  "article-cards": ArticleCardsDemo,
  "newsletter-signup": NewsletterSignupDemo,
  "contact-section": ContactSectionDemo,
  "form-field": FormFieldDemo,
  "text-field": TextFieldDemo,
  "select": SelectDemo,
  "choice-group": ChoiceGroupDemo,
  "combobox": ComboboxDemo,
  "date-picker": DatePickerDemo,
  "file-upload": FileUploadDemo,
  "validation-summary": ValidationSummaryDemo,
  "multi-step-form": MultiStepFormDemo,
  "lead-intake-form": LeadIntakeFormDemo,
};
