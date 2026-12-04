import { CATALOGUE } from "./catalogue";
import { NodeGlyph } from "./node-glyph";

const ALL = CATALOGUE.flatMap((g) => g.nodes);
const ROW_A = ALL.filter((_, i) => i % 2 === 0);
const ROW_B = ALL.filter((_, i) => i % 2 === 1);

const Row = ({
  items,
  reverse,
  speed,
}: {
  items: typeof ALL;
  reverse?: boolean;
  speed: string;
}) => (
  <div className="lp-marquee-wrap flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
    <ul
      className={`lp-marquee flex w-max shrink-0 gap-3 pr-3 ${reverse ? "lp-marquee-reverse" : ""}`}
      style={{ "--lp-speed": speed } as React.CSSProperties}
    >
      {[...items, ...items].map((node, i) => (
        <li
          key={`${node.name}-${i}`}
          aria-hidden={i >= items.length}
          className="flex items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.025] py-1.5 pr-4 pl-1.5"
        >
          <NodeGlyph
            icon={node.icon}
            className="size-7 rounded-full border-white/10 bg-white/[0.04]"
          />
          <span className="text-sm whitespace-nowrap text-white/75">
            {node.name}
          </span>
        </li>
      ))}
    </ul>
  </div>
);

export function Marquee() {
  return (
    <section aria-label="Built-in nodes" className="relative py-6">
      <p className="mb-8 text-center font-mono text-[11.5px] tracking-[0.14em] text-white/40 uppercase">
        {ALL.length} built-in nodes. No marketplace, no extra plans.
      </p>
      <div className="space-y-3">
        <Row items={ROW_A} speed="55s" />
        <Row items={ROW_B} speed="65s" reverse />
      </div>
    </section>
  );
}
