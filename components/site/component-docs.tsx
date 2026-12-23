import { ChevronDown } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { clipNames } from "@/lib/clips";
import { CopyButton } from "@/components/site/copy-button";
import { a11yGuidance, libsImported, relatedComponents, type ComponentDocs, type ExportDoc } from "@/lib/component-docs";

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

/** A closed-by-default row, so the page stays short until someone wants the detail. */
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <details id={id} className="group scroll-mt-24 border-b border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between py-5 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <h2 className="text-xl font-medium">{title}</h2>
        <ChevronDown aria-hidden className="size-4 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pb-8">{children}</div>
    </details>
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
                  <th scope="row" className="px-4 py-3 font-mono text-sm font-normal whitespace-nowrap">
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

/** Usage, props and accessibility notes, folded away, then a few related components. */
export function ComponentDocsView({ docs, packages }: { docs: ComponentDocs; packages: string[] }) {
  const a11y = [...(a11yGuidance[docs.name] ?? []), ...docs.a11y];
  const { uses, similar, usedBy } = relatedComponents(docs.name);
  const related = [...new Map([...uses, ...similar, ...usedBy].map((e) => [e.name, e])).values()].slice(0, 4);
  const clips = clipNames();
  const multiple = docs.exports.length > 1;

  return (
    <div className="mt-10">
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
            className="max-h-[480px] overflow-auto bg-[#101010] p-5 pr-28 text-sm"
            dangerouslySetInnerHTML={{ __html: docs.usageHtml ?? "" }}
          />
        </div>
        <p className="mt-3 text-xs text-muted">
          Packages: <code className="font-mono text-foreground">{packages.join(", ")}</code>
        </p>
        {libsImported(docs).map((lib) => (
          <p key={lib.name} className="mt-3 text-xs text-muted">
            Also needs <code className="font-mono text-foreground">{lib.path}</code>. The install command adds it. If you copy the code
            by hand, get it from{" "}
            <a
              href={`/r/${lib.name}.json`}
              className="text-foreground underline underline-offset-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              the registry
            </a>
            .
          </p>
        ))}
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

      {related.length ? (
        <section aria-labelledby="related" className="mt-14">
          <h2 id="related" className="mb-5 text-xl font-medium">
            Related
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
            {related.map((e) => (
              <ComponentCard key={e.name} name={e.name} title={e.title} clip={clips.has(e.name)} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
