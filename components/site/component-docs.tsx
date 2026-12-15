import { HoverLink as Link } from "@/components/site/hover-link";
import { CopyButton } from "@/components/site/copy-button";
import { a11yGuidance, relatedComponents, type ComponentDocs, type ExportDoc } from "@/lib/component-docs";
import type { RegistryEntry } from "@/registry";
import { cn } from "@/lib/utils";

const relCols: Record<number, string> = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" };

/** Renders `code` spans in the extracted prose (JSDoc and accessibility notes). */
function Prose({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={i} className="font-mono text-[0.85em] text-foreground">
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-14">
      <h2 id={id} className="display mb-5 text-2xl">
        <a href={`#${id}`} className="hover:text-accent">
          {title}
        </a>
      </h2>
      {children}
    </section>
  );
}

function PropsTable({ x, multiple }: { x: ExportDoc; multiple: boolean }) {
  const id = `props-${x.name.toLowerCase()}`;
  return (
    <div className="mt-6 first:mt-0">
      {multiple && (
        <h3 id={id} className="mb-2 font-mono text-sm">
          {`<${x.name}>`}
        </h3>
      )}
      {x.description && (
        <p className="mb-3 max-w-2xl text-sm text-muted">
          <Prose text={x.description} />
        </p>
      )}
      {x.props.length ? (
        <div className="overflow-x-auto border border-border">
          <table className="w-full min-w-[640px] text-left text-sm" aria-labelledby={multiple ? id : undefined}>
            {!multiple && <caption className="sr-only">{x.name} props</caption>}
            <thead className="bg-surface">
              <tr className="label text-muted">
                <th scope="col" className="px-4 py-2.5 font-normal">Prop</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Type</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Default</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Description</th>
              </tr>
            </thead>
            <tbody>
              {x.props.map((p) => (
                <tr key={p.name} className="border-t border-border align-top">
                  <th scope="row" className="px-4 py-3 font-mono text-[13px] font-normal whitespace-nowrap">
                    {p.name}
                    {p.required && (
                      <span className="ml-1 text-accent" title="Required">
                        *<span className="sr-only"> (required)</span>
                      </span>
                    )}
                  </th>
                  <td className="max-w-[22rem] px-4 py-3 font-mono text-xs break-words text-muted">{p.type}</td>
                  <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted">{p.default ?? "–"}</td>
                  <td className="px-4 py-3 text-muted">{p.description ? <Prose text={p.description} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">No props of its own.</p>
      )}
      {x.inherits?.length ? (
        <p className="mt-2 text-xs text-muted">
          Also takes every prop of{" "}
          {x.inherits.map((t, i) => (
            <span key={t}>
              {i > 0 && ", "}
              <code className="font-mono text-foreground">{t}</code>
            </span>
          ))}
          , passed through to the element.
        </p>
      ) : null}
    </div>
  );
}

function RelatedList({ label, items }: { label: string; items: RegistryEntry[] }) {
  if (!items.length) return null;
  return (
    <div className="bg-background p-5">
      <p className="label text-muted">{label}</p>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((e) => (
          <li key={e.name}>
            <Link href={`/components/${e.name}`} className="group block">
              <span className="text-sm group-hover:text-accent">{e.title}</span>
              <span className="mt-0.5 block text-xs text-muted">{e.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Usage, props, accessibility and related components for one component page. */
export function ComponentDocsView({ docs }: { docs: ComponentDocs }) {
  const a11y = [...(a11yGuidance[docs.name] ?? []), ...docs.a11y];
  const rel = relatedComponents(docs.name);
  const multiple = docs.exports.length > 1;

  return (
    <div>
      <Section id="usage" title="Usage">
        {docs.useWhen && (
          <p className="mb-4 max-w-2xl text-muted">
            <span className="text-foreground">Use when:</span> {docs.useWhen}
          </p>
        )}
        <div className="relative border border-border">
          <div className="absolute top-3 right-3 z-10">
            <CopyButton value={docs.usageCode ?? ""} label="Copy usage example" className="bg-[#101010]" />
          </div>
          <div
            className="max-h-[480px] overflow-auto bg-[#101010] p-5 pr-28 text-[13px]"
            dangerouslySetInnerHTML={{ __html: docs.usageHtml ?? "" }}
          />
        </div>
        {docs.helpers.length || docs.types.length ? (
          <p className="mt-3 text-xs text-muted">
            {docs.helpers.length ? (
              <>
                Helpers:{" "}
                {docs.helpers.map((h, i) => (
                  <span key={h}>
                    {i > 0 && ", "}
                    <code className="font-mono text-foreground">{h}()</code>
                  </span>
                ))}
                .{" "}
              </>
            ) : null}
            {docs.types.length ? (
              <>
                Exported types:{" "}
                {docs.types.map((t, i) => (
                  <span key={t}>
                    {i > 0 && ", "}
                    <code className="font-mono text-foreground">{t}</code>
                  </span>
                ))}
                .
              </>
            ) : null}
          </p>
        ) : null}
      </Section>

      <Section id="props" title="Props">
        {multiple && (
          <nav aria-label="Exported components" className="mb-6 flex flex-wrap gap-1.5">
            {docs.exports.map((x) => (
              <a
                key={x.name}
                href={`#props-${x.name.toLowerCase()}`}
                className="label inline-flex h-7 items-center border border-border px-2.5 text-muted transition-colors hover:border-foreground hover:text-foreground"
              >
                {x.name}
              </a>
            ))}
          </nav>
        )}
        {docs.exports.map((x) => (
          <PropsTable key={x.name} x={x} multiple={multiple} />
        ))}
        <p className="mt-3 text-xs text-muted">
          <span className="text-accent">*</span> required. Generated from the component&apos;s TypeScript types and JSDoc.
        </p>
      </Section>

      {a11y.length ? (
        <Section id="accessibility" title="Accessibility">
          <ul className="flex max-w-3xl flex-col gap-2 text-sm text-muted">
            {a11y.map((a) => (
              <li key={a} className="flex gap-3">
                <span aria-hidden className="mt-2 size-1 shrink-0 bg-accent" />
                <span>
                  <Prose text={a} />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {rel.uses.length + rel.usedBy.length + rel.similar.length ? (
        <Section id="related" title="Related components">
          <div className={cn("grid gap-px border border-border bg-border", relCols[[rel.uses, rel.usedBy, rel.similar].filter((l) => l.length).length])}>
            <RelatedList label="Uses" items={rel.uses} />
            <RelatedList label="Used by" items={rel.usedBy} />
            <RelatedList label="Similar" items={rel.similar} />
          </div>
        </Section>
      ) : null}
    </div>
  );
}
