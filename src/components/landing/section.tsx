import { cn } from "@/lib/utils";

export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-8", className)}>
      {children}
    </div>
  );
}

/** Accent words in a heading: serif italic with the ember gradient. */
export function Accent({ children }: { children: React.ReactNode }) {
  return (
    <span className="lp-serif lp-ember-text pr-[0.06em] italic tracking-[-0.01em]">
      {children}
    </span>
  );
}

export function SectionHeading({
  id,
  index,
  eyebrow,
  title,
  children,
  className,
  align = "left",
}: {
  id: string;
  index?: string;
  eyebrow?: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={cn(
        "max-w-3xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "mb-6 flex items-center gap-3 font-mono text-[11.5px] tracking-[0.14em] text-white/45 uppercase",
            align === "center" && "justify-center",
          )}
        >
          {index ? (
            <span className="text-[var(--lp-ember)]">{index}</span>
          ) : null}
          <span className="h-px w-8 bg-white/15" />
          {eyebrow}
        </p>
      ) : null}
      <h2
        id={id}
        className="text-balance text-[clamp(2.25rem,5vw,4.25rem)] leading-[1] font-semibold tracking-[-0.04em] text-white"
      >
        {title}
      </h2>
      {children ? (
        <div className="mt-6 max-w-xl text-pretty text-[17px] leading-relaxed text-white/50 [.text-center_&]:mx-auto">
          {children}
        </div>
      ) : null}
    </div>
  );
}
