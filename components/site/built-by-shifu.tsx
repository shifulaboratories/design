import { buttonVariants } from "@/components/ui/button";
import { services, WORK_WITH_US_URL } from "@/lib/showcase";

/** What Shifu does for clients, and how to get in touch. */
export function BuiltByShifu() {
  return (
    <section id="built-by-shifu" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-28 md:py-40">
      <h2 className="display max-w-3xl text-5xl">Want it built for you?</h2>
      <p className="mt-6 max-w-xl text-muted">Shifu Labs builds websites, CRMs and internal tools with these same parts.</p>
      <ul className="mt-16 grid gap-10 md:grid-cols-3">
        {Object.values(services).map((s) => (
          <li key={s.title} className="flex flex-col gap-2">
            <h3 className="font-medium">{s.title}</h3>
            <p className="max-w-sm text-muted">{s.summary}</p>
          </li>
        ))}
      </ul>
      <a href={WORK_WITH_US_URL} className={buttonVariants({ size: "lg", variant: "outline", className: "mt-14 text-sm" })}>
        Email Shifu
      </a>
    </section>
  );
}
