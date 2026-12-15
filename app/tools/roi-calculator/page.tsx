import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/page-header";
import { RoiCalculator } from "@/components/site/roi-calculator";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/tools/roi-calculator");

export default function RoiCalculatorPage() {
  return (
    <>
      <PageSchema path="/tools/roi-calculator" />
      <PageHeader
        eyebrow="Free tool · Workflow ROI"
        title="What is the busywork costing you?"
        description="Add the tasks your team repeats every week. You'll see the hours and money an automation could give back, and how quickly it would pay for itself. Nothing you type leaves this page."
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14">
        <RoiCalculator />
        <p className="max-w-3xl text-sm text-muted">
          How it works: hours a week = times a week × minutes ÷ 60. Saved hours = that × the automatable share. Money = saved
          hours × your hourly cost × working weeks, minus any tool cost. It&apos;s a sizing tool, not a promise; real
          projects rarely automate every minute. Not sure where to start? Take the{" "}
          <Link href="/tools/stack-audit" className="text-foreground underline underline-offset-4">stack audit</Link>.
        </p>
      </div>
    </>
  );
}
