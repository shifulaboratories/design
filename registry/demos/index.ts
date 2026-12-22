import type { ComponentType } from "react";
import ToolCalls from "./tool-calls";
import PromptComposer from "./prompt-composer";
import ActivityFeed from "./activity-feed";
import Avatar from "./avatar";
import Badge from "./badge";
import Button from "./button";
import Card from "./card";
import CtaBanner from "./cta-banner";
import Faq from "./faq";
import FeatureGrid from "./feature-grid";
import Hero from "./hero";
import Input from "./input";
import LogoCloud from "./logo-cloud";
import Navbar from "./navbar";
import Pricing from "./pricing";
import Progress from "./progress";
import SiteFooter from "./site-footer";
import StatCard from "./stat-card";
import Switch from "./switch";
import TestimonialWallDemo from "./testimonial-wall";
import BarChartDemo from "./bar-chart";
import LineChartDemo from "./line-chart";
import DataGridDemo from "./data-grid";
import ConversionFunnelDemo from "./conversion-funnel";
import IntegrationGridDemo from "./integration-grid";
import CaseStudyDemo from "./case-study";
import DataChatDemo from "./data-chat";
import ApprovalQueueDemo from "./approval-queue";
import BookingCalendarDemo from "./booking-calendar";
import InvoiceTableDemo from "./invoice-table";
import ClientPortalDemo from "./client-portal";
import ContactRecordDemo from "./contact-record";
import DealPipelineDemo from "./deal-pipeline";
import InboxDemo from "./inbox";
import LeadCaptureFormDemo from "./lead-capture-form";
import WorkflowBuilderDemo from "./workflow-builder";
import AutomationRunLogDemo from "./automation-run-log";

import ToastStackDemo from "./toast-stack";
import AppShellDemo from "./app-shell";
import TabsDemo from "./tabs";
import DropdownMenuDemo from "./dropdown-menu";
import TooltipDemo from "./tooltip";
import DialogDemo from "./dialog";
import CommandDialogDemo from "./command-dialog";
import SettingsLayoutDemo from "./settings-layout";
import AuthFormDemo from "./auth-form";
import SelectDemo from "./select";
import DatePickerDemo from "./date-picker";
import FileUploadDemo from "./file-upload";
import MultiStepFormDemo from "./multi-step-form";

export const demos: Record<string, ComponentType> = {
  "activity-feed": ActivityFeed,
  avatar: Avatar,
  badge: Badge,
  button: Button,
  card: Card,
  "cta-banner": CtaBanner,
  faq: Faq,
  "feature-grid": FeatureGrid,
  hero: Hero,
  input: Input,
  "logo-cloud": LogoCloud,
  navbar: Navbar,
  pricing: Pricing,
  progress: Progress,
  "site-footer": SiteFooter,
  "stat-card": StatCard,
  switch: Switch,
  "tool-calls": ToolCalls,
  "prompt-composer": PromptComposer,
  "testimonial-wall": TestimonialWallDemo,
  "bar-chart": BarChartDemo,
  "line-chart": LineChartDemo,
  "data-grid": DataGridDemo,
  "conversion-funnel": ConversionFunnelDemo,
  "integration-grid": IntegrationGridDemo,
  "case-study": CaseStudyDemo,
  "data-chat": DataChatDemo,
  "approval-queue": ApprovalQueueDemo,
  "booking-calendar": BookingCalendarDemo,
  "invoice-table": InvoiceTableDemo,
  "client-portal": ClientPortalDemo,
  "contact-record": ContactRecordDemo,
  "deal-pipeline": DealPipelineDemo,
  "inbox": InboxDemo,
  "lead-capture-form": LeadCaptureFormDemo,
  "workflow-builder": WorkflowBuilderDemo,
  "automation-run-log": AutomationRunLogDemo,
  "toast-stack": ToastStackDemo,
  "app-shell": AppShellDemo,
  "tabs": TabsDemo,
  "dropdown-menu": DropdownMenuDemo,
  "tooltip": TooltipDemo,
  "dialog": DialogDemo,
  "command-dialog": CommandDialogDemo,
  "settings-layout": SettingsLayoutDemo,
  "auth-form": AuthFormDemo,
  "select": SelectDemo,
  "date-picker": DatePickerDemo,
  "file-upload": FileUploadDemo,
  "multi-step-form": MultiStepFormDemo,
};
