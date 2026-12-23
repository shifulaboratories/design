import { buttonVariants } from "@/components/ui/button";
import { CONTACT_URL } from "@/lib/site";

const services = [
  {
    title: "Website implementation",
    summary: "Marketing sites and product pages that load fast, read clearly and are easy for your team to edit.",
  },
  {
    title: "CRM buildouts",
    summary: "Pipelines, contact records and follow-up rules set up around how your team actually sells.",
  },
  {
    title: "Biz ops automation",
    summary: "Internal tools and automations that take the copy-paste and chasing out of everyday workflows.",
  },
];

/** What Shifu does for clients, and how to get in touch. */
export function BuiltByShifu() {
  return (
    <section id="built-by-shifu" className="scroll-mt-14">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 pt-20 text-center md:pt-28">
        <h2 className="display text-[clamp(2.5rem,7vw,5.5rem)]! text-balance">Want it built for you?</h2>
        <p className="max-w-md text-muted">Shifu Labs builds websites, CRMs and internal tools with these same parts.</p>
        <a href={CONTACT_URL} className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Email Shifu
        </a>
      </div>
      <ul className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-3 md:py-28">
        {services.map((s) => (
          <li key={s.title} className="flex flex-col gap-2">
            <h3 className="font-medium">{s.title}</h3>
            <p className="max-w-sm text-muted">{s.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
