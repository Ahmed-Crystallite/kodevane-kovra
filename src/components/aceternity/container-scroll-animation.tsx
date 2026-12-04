"use client";
import {
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import React, { useRef } from "react";

export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode;
  children: React.ReactNode;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const rotate = useTransform(
    scrollYProgress,
    [0, 0.45],
    reduce || isMobile ? [0, 0] : [24, 0],
  );
  const scale = useTransform(
    scrollYProgress,
    [0, 0.45],
    reduce ? [1, 1] : isMobile ? [0.96, 1] : [1.04, 1],
  );
  const translate = useTransform(
    scrollYProgress,
    [0, 0.45],
    reduce ? [0, 0] : [0, -60],
  );

  return (
    <div ref={containerRef} className="relative">
      <div className="relative w-full" style={{ perspective: "1200px" }}>
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} scale={scale}>
          {children}
        </Card>
      </div>
    </div>
  );
};

export const Header = ({
  translate,
  titleComponent,
}: {
  translate: MotionValue<number>;
  titleComponent: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{ translateY: translate }}
      className="mx-auto max-w-6xl text-center"
    >
      {titleComponent}
    </motion.div>
  );
};

export const Card = ({
  rotate,
  scale,
  children,
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  children: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{ rotateX: rotate, scale, transformOrigin: "50% 0%" }}
      className="relative mx-auto mt-14 w-full max-w-6xl rounded-[22px] p-1.5 sm:mt-20 sm:rounded-[28px] sm:p-2"
    >
      {/* Frame: thin glass bezel with an ember rim light on top */}
      <div
        aria-hidden
        className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/[0.14] via-white/[0.04] to-white/[0.02] ring-1 ring-white/10"
      />
      <div
        aria-hidden
        className="absolute -top-px left-1/2 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-[oklch(0.86_0.14_85)] to-transparent"
      />
      <div
        aria-hidden
        className="absolute -inset-x-10 -top-24 -z-10 h-72 rounded-full bg-[oklch(0.74_0.17_52/0.22)] blur-[90px]"
      />
      <div className="relative overflow-hidden rounded-[16px] bg-[oklch(0.14_0.006_265)] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] sm:rounded-[21px]">
        {children}
      </div>
    </motion.div>
  );
};
