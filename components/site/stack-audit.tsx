"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/site/copy-button";
import { AUDIT_AREAS, AUDIT_QUESTIONS, scoreAudit, type AuditAnswers } from "@/lib/stack-audit";
import { CONSULT_URL, SERVICES } from "@/lib/site";
import { cn } from "@/lib/utils";

type PlaybookLink = { slug: string; title: string; services: string[] };

export function StackAudit({ playbooks }: { playbooks: PlaybookLink[] }) {
  const [answers, setAnswers] = React.useState<AuditAnswers>({});
  const [step, setStep] = React.useState(0);
  const total = AUDIT_QUESTIONS.length;
  const done = step >= total;

  if (done) return <Results answers={answers} playbooks={playbooks} onRestart={() => { setAnswers({}); setStep(0); }} />;

  const q = AUDIT_QUESTIONS[step];
  return (
    <div className="flex flex-col border border-border">
      <div className="flex items-center gap-4 border-b border-border p-4 md:px-8">
        <span className="label text-accent">{String(step + 1).padStart(2, "0")} / {total}</span>
        <span className="label text-muted">{AUDIT_AREAS[q.area]}</span>
        <div className="ml-auto flex h-1.5 w-32 gap-0.5 md:w-56" aria-hidden>
          {AUDIT_QUESTIONS.map((x, i) => (
            <span key={x.id} className={cn("flex-1", i < step ? "bg-accent" : i === step ? "bg-foreground" : "bg-border")} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-6 p-6 md:p-10">
        <h2 className="display max-w-3xl text-2xl md:text-4xl" id="audit-q">{q.question}</h2>
        <div role="radiogroup" aria-labelledby="audit-q" className="grid gap-2 md:grid-cols-2">
          {q.options.map((o, i) => {
            const selected = answers[q.id] === i;
            return (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setAnswers((a) => ({ ...a, [q.id]: i }));
                  setStep((s) => s + 1);
                }}
                className={cn(
                  "flex items-start gap-4 border p-4 text-left text-sm transition-colors",
                  selected ? "border-accent bg-surface" : "border-border hover:border-foreground",
                )}
              >
                <span className="label mt-0.5 text-muted">{String.fromCharCode(65 + i)}</span>
                <span>{o.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="label flex items-center gap-2 text-muted hover:text-foreground disabled:opacity-40"
          >
            <ArrowLeft className="size-3" /> Back
          </button>
          {answers[q.id] !== undefined && (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="label flex items-center gap-2 text-muted hover:text-foreground">
              Next <ArrowRight className="size-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Results({ answers, playbooks, onRestart }: { answers: AuditAnswers; playbooks: PlaybookLink[]; onRestart: () => void }) {
  const r = scoreAudit(answers);
  const related = playbooks
    .filter((p) => p.services.includes(r.weakest))
    .sort((a, b) => a.services.indexOf(r.weakest) - b.services.indexOf(r.weakest))
    .slice(0, 2);
  const summary = [
    `Stack audit: ${r.overall}/100 (${r.tier.label})`,
    ...r.areas.map((a) => `- ${a.title}: ${a.score}/100`),
    "",
    "Top fixes:",
    ...r.fixes.map((f, i) => `${i + 1}. ${f.fix}`),
  ].join("\n");

  return (
    <div className="grid gap-px border border-border bg-border lg:grid-cols-[1fr_1.4fr]">
      <div className="flex flex-col gap-8 bg-surface p-6 md:p-8">
        <div className="flex flex-col gap-2">
          <p className="label text-muted">Your score</p>
          <p className="display text-7xl tabular-nums">{r.overall}<span className="text-2xl text-muted">/100</span></p>
          <p className="text-xl font-medium">{r.tier.label}</p>
          <p className="text-sm text-muted">{r.tier.summary}</p>
        </div>
        <div className="flex flex-col gap-4">
          {r.areas.map((a) => (
            <div key={a.key} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span className={cn(a.key === r.weakest && "font-medium")}>{a.title}{a.key === r.weakest && <span className="label ml-2 text-accent">Start here</span>}</span>
                <span className="tabular-nums text-muted">{a.score}</span>
              </div>
              <div className="h-2 bg-border">
                <div className={cn("h-full", a.key === r.weakest ? "bg-accent" : "bg-foreground/60")} style={{ width: `${a.score}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRestart} className={buttonVariants({ variant: "outline" })}>
            <RotateCcw className="size-4" /> Start again
          </button>
          <CopyButton value={summary} label="Copy results" className="h-10" />
        </div>
      </div>

      <div className="flex flex-col gap-8 bg-background p-6 md:p-8">
        <div className="flex flex-col gap-4">
          <h2 className="display text-3xl">What we&apos;d fix first</h2>
          {r.fixes.length ? (
            <ol className="flex flex-col border border-border">
              {r.fixes.map((f, i) => (
                <li key={f.fix} className="flex gap-4 border-b border-border p-4 last:border-0">
                  <span className="display text-2xl text-accent">{i + 1}</span>
                  <div className="flex flex-col gap-1">
                    <span className="label text-muted">{AUDIT_AREAS[f.area]}</span>
                    <span className="text-sm">{f.fix}</span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">
              No big gaps. The next wins are small, targeted automations. The ROI calculator helps you pick which.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border border-border p-5">
          <p className="label text-accent">{SERVICES[r.weakest].title}</p>
          <p className="text-sm text-muted">{SERVICES[r.weakest].blurb} That&apos;s the work Shifu Labs does. A 30-minute call is enough to tell you what we&apos;d do first, whether or not you hire us.</p>
          <div className="flex flex-wrap gap-2">
            <a href={CONSULT_URL} className={buttonVariants({})}>
              Book a stack review <ArrowUpRight className="size-4" />
            </a>
            <Link href="/tools/roi-calculator" className={buttonVariants({ variant: "outline" })}>
              Size the time savings
            </Link>
          </div>
        </div>

        {related.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="label text-muted">See how we&apos;d approach it</p>
            {related.map((p) => (
              <Link key={p.slug} href={`/playbooks/${p.slug}`} className="group flex items-center justify-between border border-border p-4 transition-colors hover:border-foreground">
                <span className="text-sm font-medium">{p.title}</span>
                <ArrowRight className="size-4 text-muted group-hover:text-accent" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
