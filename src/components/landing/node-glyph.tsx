import Image from "next/image";
import { cn } from "@/lib/utils";
import type { NodeIcon } from "./catalogue";

export function NodeGlyph({
  icon: Icon,
  className,
  size = "md",
}: {
  icon: NodeIcon;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md border bg-background/70",
        size === "sm" ? "size-6" : "size-8",
        className,
      )}
    >
      {typeof Icon === "string" ? (
        <Image
          src={Icon}
          alt=""
          width={16}
          height={16}
          className={size === "sm" ? "size-3.5" : "size-4"}
        />
      ) : (
        <Icon
          className={cn(
            "text-foreground/80",
            size === "sm" ? "size-3.5" : "size-4",
          )}
        />
      )}
    </span>
  );
}
