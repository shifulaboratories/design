import { buttonVariants } from "@/components/ui/button";
import { CONSULT_URL } from "@/lib/site";

/** The closing "want this built?" block, for people who would rather hire Shifu. */
export function ConsultCta({
  title = "Want it built for you?",
  body = "Shifu Labs builds websites, CRMs and internal tools.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-28">
      <h2 className="display max-w-3xl text-5xl">{title}</h2>
      <p className="mt-6 max-w-xl text-muted">{body}</p>
      <a href={CONSULT_URL} className={buttonVariants({ size: "lg", className: "mt-10 text-sm" })}>
        Email Shifu
      </a>
    </section>
  );
}
