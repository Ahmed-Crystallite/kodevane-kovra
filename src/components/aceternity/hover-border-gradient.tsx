"use client";
import { motion, useReducedMotion } from "motion/react";
import type React from "react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Aceternity UI: Hover Border Gradient
// (https://ui.aceternity.com/components/hover-border-gradient),
// recoloured to the amber accent and made reduced-motion aware.

type Direction = "TOP" | "LEFT" | "BOTTOM" | "RIGHT";

const DIRECTIONS: Direction[] = ["TOP", "LEFT", "BOTTOM", "RIGHT"];

const movingMap: Record<Direction, string> = {
  TOP: "radial-gradient(20.7% 50% at 50% 0%, oklch(0.9 0.1 60) 0%, transparent 100%)",
  LEFT: "radial-gradient(16.6% 43.1% at 0% 50%, oklch(0.9 0.1 60) 0%, transparent 100%)",
  BOTTOM:
    "radial-gradient(20.7% 50% at 50% 100%, oklch(0.9 0.1 60) 0%, transparent 100%)",
  RIGHT:
    "radial-gradient(16.2% 41.2% at 100% 50%, oklch(0.9 0.1 60) 0%, transparent 100%)",
};

const highlight =
  "radial-gradient(75% 181% at 50% 50%, oklch(0.74 0.17 52) 0%, transparent 100%)";

export function HoverBorderGradient({
  children,
  containerClassName,
  className,
  as: Tag = "button",
  duration = 1,
  clockwise = true,
  ...props
}: React.PropsWithChildren<
  {
    as?: React.ElementType;
    containerClassName?: string;
    className?: string;
    duration?: number;
    clockwise?: boolean;
  } & React.HTMLAttributes<HTMLElement> &
    Record<string, unknown>
>) {
  const [hovered, setHovered] = useState(false);
  const [direction, setDirection] = useState<Direction>("TOP");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (hovered || reduceMotion) return;
    const interval = setInterval(() => {
      setDirection((current) => {
        const i = DIRECTIONS.indexOf(current);
        const next = clockwise
          ? (i - 1 + DIRECTIONS.length) % DIRECTIONS.length
          : (i + 1) % DIRECTIONS.length;
        return DIRECTIONS[next];
      });
    }, duration * 1000);
    return () => clearInterval(interval);
  }, [hovered, reduceMotion, clockwise, duration]);

  return (
    <Tag
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "relative flex h-min w-fit flex-col flex-nowrap content-center items-center justify-center overflow-visible rounded-full border border-foreground/10 bg-foreground/10 p-px decoration-clone transition duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        containerClassName,
      )}
      {...props}
    >
      <div
        className={cn(
          "z-10 w-auto rounded-[inherit] bg-background px-4 py-2 text-foreground",
          className,
        )}
      >
        {children}
      </div>
      <motion.div
        aria-hidden
        className="absolute inset-0 z-0 flex-none overflow-hidden rounded-[inherit]"
        style={{ filter: "blur(2px)" }}
        initial={{ background: movingMap[direction] }}
        animate={{
          background: hovered
            ? [movingMap[direction], highlight]
            : movingMap[direction],
        }}
        transition={{ ease: "linear", duration: reduceMotion ? 0 : duration }}
      />
      <div
        aria-hidden
        className="absolute inset-[2px] z-1 flex-none rounded-[inherit] bg-background"
      />
    </Tag>
  );
}
