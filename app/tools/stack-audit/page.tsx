import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { StackAudit } from "@/components/site/stack-audit";
import { playbooks } from "@/content/playbooks";
import { AUDIT_QUESTIONS } from "@/lib/stack-audit";

export const metadata: Metadata = {
  title: "Stack audit",
  description: "Ten questions on your website, CRM and operations. Get a score and the three things we'd fix first.",
};

export default function StackAuditPage() {
  return (
    <>
      <PageHeader
        eyebrow="Free tool · Stack audit"
        title="How much of your business runs on copy and paste?"
        description={`${AUDIT_QUESTIONS.length} quick questions about your website, leads and day-to-day operations. You'll get a score for each, and the fixes we'd make first. Takes about two minutes, and your answers stay in your browser.`}
      />
      <div className="mx-auto max-w-7xl px-5 py-14">
        <StackAudit playbooks={playbooks.map(({ slug, title, services }) => ({ slug, title, services }))} />
      </div>
    </>
  );
}
