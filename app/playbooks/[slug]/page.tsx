import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PreviewScope } from "@/components/site/preview-theme";
import { ConsultCta } from "@/components/site/consult-cta";
import { getPlaybook, playbooks } from "@/content/playbooks";
import { getEntry } from "@/registry";
import { demos } from "@/registry/demos";
import { SERVICES } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return playbooks.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/playbooks/[slug]">): Promise<Metadata> {
  const p = getPlaybook((await props.params).slug);
  return p ? pageMetadata(`/playbooks/${p.slug}`) : {};
}

function Section({ n, label, title, children }: { n: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6 border-t border-border pt-10">
      <div className="flex flex-col gap-3">
        <Eyebrow index={n}>{label}</Eyebrow>
        <h2 className="display text-3xl md:text-4xl">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default async function PlaybookPage(props: PageProps<"/playbooks/[slug]">) {
  const { slug } = await props.params;
  const p = getPlaybook(slug);
  if (!p) notFound();
  const i = playbooks.indexOf(p);
  const next = playbooks[(i + 1) % playbooks.length];
  const parts = p.components.map((name) => getEntry(name)).filter((e) => e !== undefined);

  return (
    <>
      <PageSchema path={`/playbooks/${slug}`} />
      <div className="border-b border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 md:py-20">
          <Link href="/playbooks" className="label flex items-center gap-2 text-muted hover:text-foreground">
            <ArrowLeft className="size-3" /> All playbooks
          </Link>
          <Eyebrow>Playbook · {p.business}</Eyebrow>
          <h1 className="display max-w-4xl text-4xl md:text-6xl">{p.title}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted">{p.summary}</p>
          <div className="flex flex-wrap gap-2">
            {p.services.map((s) => (
              <span key={s} className="label border border-border px-2 py-1 text-muted">{SERVICES[s].title}</span>
            ))}
          </div>
          <p className="flex max-w-2xl items-start gap-3 border border-border bg-surface p-4 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" />
            <span>
              This is a worked example of how we&apos;d approach {p.business}, not a write-up of a client project. The
              numbers below are what we&apos;d measure, not results we&apos;re claiming.
            </span>
          </p>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 py-14">
        <Section n="01" label="Starting point" title="What we'd assume going in">
          <ul className="grid gap-px border border-border bg-border md:grid-cols-3">
            {p.assumptions.map((a) => (
              <li key={a} className="bg-background p-5 text-sm leading-relaxed">{a}</li>
            ))}
          </ul>
        </Section>

        <Section n="02" label="The problem" title="Where the week leaks">
          <div className="grid gap-px border border-border bg-border md:grid-cols-3">
            {p.problems.map((x) => (
              <div key={x.title} className="flex flex-col gap-2 bg-background p-6">
                <h3 className="text-lg font-medium">{x.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{x.body}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section n="03" label="Before and after" title="The same moments, done differently">
          <div className="overflow-x-auto border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface">
                  <th className="label w-1/4 p-4 font-normal text-muted">Moment</th>
                  <th className="label w-[37.5%] p-4 font-normal text-muted">Today</th>
                  <th className="label w-[37.5%] p-4 font-normal text-accent">With the build</th>
                </tr>
              </thead>
              <tbody>
                {p.beforeAfter.map((r) => (
                  <tr key={r.moment} className="border-b border-border last:border-0 align-top">
                    <td className="p-4 font-medium">{r.moment}</td>
                    <td className="p-4 text-muted">{r.before}</td>
                    <td className="p-4">{r.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section n="04" label="The build" title="What we'd build">
          <div className="grid gap-px border border-border bg-border md:grid-cols-2">
            {p.build.map((b, j) => (
              <div key={b.title} className="flex gap-5 bg-background p-6">
                <span className="display text-3xl text-accent">{String(j + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-medium">{b.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{b.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section n="05" label="One workflow, end to end" title={p.workflow.name}>
          <ol className="flex flex-col border border-border">
            <li className="flex items-start gap-4 border-b border-border bg-surface p-4">
              <span className="label shrink-0 text-accent">When</span>
              <span className="text-sm">{p.workflow.trigger}</span>
            </li>
            {p.workflow.steps.map((s, j) => (
              <li key={s} className="flex items-start gap-4 border-b border-border p-4 last:border-0">
                <span className="label w-10 shrink-0 text-muted">{String(j + 1).padStart(2, "0")}</span>
                <span className="text-sm">{s}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section n="06" label="The stack" title="Tools we'd reach for">
          <p className="max-w-2xl text-sm text-muted">
            We pick tools after we&apos;ve seen how you work, and keep the ones you already pay for where they do the job. This is the shape, not a shopping list.
          </p>
          <dl className="grid gap-px border border-border bg-border md:grid-cols-2">
            {p.stack.map((s) => (
              <div key={s.layer} className="flex flex-col gap-1 bg-background p-6">
                <dt className="label text-muted">{s.layer}</dt>
                <dd className="text-lg font-medium">{s.pick}</dd>
                <dd className="text-sm leading-relaxed text-muted">{s.why}</dd>
              </div>
            ))}
          </dl>
        </Section>

        {parts.length > 0 && (
          <Section n="07" label="Built from the library" title="The screens, from parts you can copy">
            <p className="max-w-2xl text-sm text-muted">
              The interfaces in a build like this start from the same free components in this library. Switch the preview theme in the header to see them in another look.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              {parts.map((e) => {
                const Demo = demos[e.name];
                return (
                  <div key={e.name} className="group relative flex min-w-0 flex-col border border-border">
                    <PreviewScope className="pointer-events-none flex h-80 items-center justify-center overflow-hidden border-b border-border p-6">
                      <div className="w-full" style={{ zoom: 0.8 }} inert>
                        {Demo ? <Demo /> : null}
                      </div>
                    </PreviewScope>
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="font-medium">{e.title}</p>
                        <p className="truncate text-sm text-muted">{e.description}</p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-accent" />
                    </div>
                    <Link href={`/components/${e.name}`} className="absolute inset-0" aria-label={`${e.title} component`} />
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        <Section n="08" label="Timeline" title="How it would roll out">
          <ol className="grid gap-px border border-border bg-border md:grid-cols-3">
            {p.phases.map((ph) => (
              <li key={ph.title} className="flex flex-col gap-2 bg-background p-6">
                <span className="label text-accent">{ph.when}</span>
                <h3 className="text-lg font-medium">{ph.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{ph.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section n="09" label="How we'd know" title="What we'd measure">
          <ul className="grid gap-px border border-border bg-border md:grid-cols-2">
            {p.measures.map((m) => (
              <li key={m} className="flex items-start gap-3 bg-background p-5 text-sm">
                <span className="mt-1.5 size-1.5 shrink-0 bg-accent" />
                {m}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            Want a rough number first? The <Link href="/tools/roi-calculator" className="text-foreground underline underline-offset-4">workflow ROI calculator</Link> sizes the time a build like this could give back.
          </p>
        </Section>

        <Link href={`/playbooks/${next.slug}`} className="group flex items-center justify-between border border-border p-6 transition-colors hover:border-foreground">
          <div className="flex flex-col gap-1">
            <span className="label text-muted">Next playbook</span>
            <span className="text-lg font-medium">{next.title}</span>
          </div>
          <ArrowRight className="size-5 text-muted transition-colors group-hover:text-accent" />
        </Link>
      </div>
      <ConsultCta title={`Run ${p.business}? Let's map yours.`} />
    </>
  );
}
