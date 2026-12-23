import { buttonVariants } from "@/components/ui/button";
import { SilkGradient } from "@/components/ui/silk-gradient";
import { services, WORK_WITH_US_URL } from "@/lib/showcase";

/** What Shifu does for clients, and how to get in touch. */
export function BuiltByShifu() {
  return (
    <section id="built-by-shifu" className="scroll-mt-14">
      <SilkGradient className="min-h-[80svh] rounded-none">
        <div className="flex max-w-3xl flex-col items-center gap-6 text-center">
          <h2 className="display text-[clamp(2.75rem,7vw,6rem)]! text-balance">Want it built for you?</h2>
          <p className="max-w-md">Shifu Labs builds websites, CRMs and internal tools with these same parts.</p>
          <a href={WORK_WITH_US_URL} className={buttonVariants({ size: "lg", className: "text-sm" })}>
            Email Shifu
          </a>
        </div>
      </SilkGradient>
      <ul className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-3 md:py-28">
        {Object.values(services).map((s) => (
          <li key={s.title} className="flex flex-col gap-2">
            <h3 className="font-medium">{s.title}</h3>
            <p className="max-w-sm text-muted">{s.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
