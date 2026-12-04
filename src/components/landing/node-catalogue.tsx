import { CATALOGUE } from "./catalogue";
import { NodeGlyph } from "./node-glyph";
import { Accent, Container, SectionHeading } from "./section";

export function NodeCatalogue() {
  const total = CATALOGUE.reduce((n, g) => n + g.nodes.length, 0);
  return (
    <section
      id="nodes"
      aria-labelledby="nodes-title"
      className="relative scroll-mt-20 py-28 sm:py-36"
    >
      <Container>
        <SectionHeading
          id="nodes-title"
          index="03"
          eyebrow="The toolbox"
          title={
            <>
              {total} nodes. <Accent>Zero glue code.</Accent>
            </>
          }
        >
          Triggers start a run, actions do the work, flow control decides what
          happens next. Every text field takes variables from earlier steps.
        </SectionHeading>

        <div className="mt-16 grid gap-4 lg:grid-cols-3">
          {CATALOGUE.map((group) => (
            <div
              key={group.id}
              className="rounded-[28px] border border-white/[0.07] bg-[linear-gradient(180deg,oklch(0.185_0.007_265),oklch(0.15_0.006_265))] p-2"
            >
              <div className="flex items-baseline justify-between px-4 pt-4 pb-3">
                <h3 className="text-lg font-semibold tracking-tight text-white">
                  {group.title}
                </h3>
                <span className="font-mono text-[11px] text-white/35">
                  {String(group.nodes.length).padStart(2, "0")}
                </span>
              </div>
              <ul className="space-y-0.5">
                {group.nodes.map((node) => (
                  <li
                    key={node.name}
                    className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/[0.04]"
                  >
                    <NodeGlyph
                      icon={node.icon}
                      className="rounded-xl border-white/10 bg-white/[0.03] transition-transform group-hover:scale-105"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-white/90">
                        {node.name}
                      </p>
                      <p className="truncate text-[12.5px] text-white/45">
                        {node.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
