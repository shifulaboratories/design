import { Eyebrow } from "@/components/site/eyebrow";

export function PageHeader({ eyebrow, title, description, children }: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-14 md:py-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="display max-w-4xl text-4xl md:text-6xl">{title}</h1>
        {description && <p className="max-w-2xl text-base leading-relaxed text-muted">{description}</p>}
        {children}
      </div>
    </div>
  );
}
