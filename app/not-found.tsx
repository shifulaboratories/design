import { HoverLink as Link } from "@/components/site/hover-link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-32">
      <p className="label text-accent">404</p>
      <h1 className="display text-6xl">Nothing here yet.</h1>
      <Link href="/components" className={buttonVariants()}>
        Browse components
      </Link>
    </div>
  );
}
