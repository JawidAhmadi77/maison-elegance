export default function SectionHeading({
  eyebrow,
  title,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  align?: "center" | "left";
}) {
  const alignCls = align === "center" ? "items-center text-center" : "items-start text-left";
  return (
    <div className={`flex flex-col gap-4 ${alignCls}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="font-serif text-4xl leading-tight text-ivory sm:text-5xl">{title}</h2>
      <span aria-hidden className="h-px w-16 bg-gold/70" />
    </div>
  );
}
