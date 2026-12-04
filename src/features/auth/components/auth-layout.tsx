import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/config/brand";

export const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background p-6 md:p-10">
      {/* Dotted canvas + ember glow, echoing the workflow editor */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(oklch(0.32_0.008_265)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-12rem] h-[28rem] w-[48rem] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]"
      />
      <div className="relative z-10 flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2.5 self-center">
          <Image src={BRAND.logo} alt="" width={28} height={28} />
          <span className="text-lg font-semibold tracking-tight">
            {BRAND.name}
          </span>
        </Link>
        {children}
        <p className="text-center text-xs text-muted-foreground">
          Your personal automation workspace
        </p>
      </div>
    </div>
  );
};
