import { Eyebrow } from "@/components/ui/eyebrow";

export function PageHeader({ eyebrow, title, description, children }: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 pt-16 pb-6 md:pt-24">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="display max-w-4xl text-4xl md:text-6xl">{title}</h1>
        {description && <p className="max-w-2xl text-base leading-relaxed text-muted">{description}</p>}
        {children}
      </div>
    </div>
  );
}
