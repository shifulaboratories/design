export function PageHeader({ title, description, children }: {
  /** No longer shown. Accepted so existing pages keep compiling; leave it out of new ones. */
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 pt-20 pb-10 md:pt-28 md:pb-14">
      <h1 className="display max-w-3xl text-5xl">{title}</h1>
      {description && <p className="max-w-xl leading-relaxed text-muted">{description}</p>}
      {children}
    </div>
  );
}
