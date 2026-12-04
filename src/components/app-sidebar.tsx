"use client";

import {
  ChevronsUpDownIcon,
  CreditCardIcon,
  HistoryIcon,
  KeyRoundIcon,
  LogOutIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WorkflowIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { BRAND } from "@/config/brand";
import { usePendingApprovalCount } from "@/features/approvals/hooks/use-approvals";
import { useHasActiveSubscription } from "@/features/subscriptions/hooks/use-subscription";
import { useMounted } from "@/hooks/use-mounted";
import { authClient } from "@/lib/auth-client";

const navItems = [
  { title: "Workflows", icon: WorkflowIcon, url: "/workflows" },
  { title: "Executions", icon: HistoryIcon, url: "/executions" },
  { title: "Approvals", icon: ShieldCheckIcon, url: "/approvals" },
  { title: "Credentials", icon: KeyRoundIcon, url: "/credentials" },
];

const getInitials = (name?: string | null, email?: string | null) => {
  const source = (name || email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const UserMenu = () => {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const { hasActiveSubscription, isLoading } = useHasActiveSubscription();

  const user = session?.user;
  const initials = getInitials(user?.name, user?.email);

  const handleSignOut = () =>
    authClient.signOut({
      fetchOptions: {
        onSuccess: () => router.push("/login"),
      },
    });

  const mounted = useMounted();

  const trigger = (
    <SidebarMenuButton
      size="lg"
      tooltip={user?.name ?? "Account"}
      className="data-[state=open]:bg-sidebar-accent"
    >
      <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/15 text-xs font-semibold text-primary ring-1 ring-primary/25">
        {!user ? null : user.image ? (
          // biome-ignore lint/performance/noImgElement: remote avatar from OAuth provider
          <img src={user.image} alt="" className="size-full object-cover" />
        ) : (
          initials
        )}
      </div>
      <div className="grid min-w-0 flex-1 text-left leading-tight">
        {user ? (
          <span className="truncate text-sm font-medium text-sidebar-accent-foreground">
            {user.name}
          </span>
        ) : (
          <span className="my-0.5 h-3.5 w-24 animate-pulse rounded bg-sidebar-accent" />
        )}
        <span className="truncate text-xs text-muted-foreground">
          {!isLoading && (hasActiveSubscription ? "Pro plan" : "Free plan")}
        </span>
      </div>
      <ChevronsUpDownIcon className="ml-auto size-4 text-muted-foreground" />
    </SidebarMenuButton>
  );

  // Session data only exists on the client; mount the menu after hydration
  if (!mounted) {
    return trigger;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
      >
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{user?.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {user?.email}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {!hasActiveSubscription && !isLoading && (
          <DropdownMenuItem
            onClick={() => authClient.checkout({ slug: "pro" })}
          >
            <SparklesIcon className="size-4 text-primary" />
            Upgrade to Pro
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => authClient.customer.portal()}>
          <CreditCardIcon className="size-4" />
          Billing portal
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>
          <LogOutIcon className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const AppSidebar = () => {
  const pathname = usePathname();
  const { data: pendingCount } = usePendingApprovalCount();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip={BRAND.name}
              className="hover:bg-transparent"
            >
              <Link href="/workflows" prefetch>
                <Image
                  src={BRAND.logo}
                  alt=""
                  width={22}
                  height={22}
                  className="shrink-0"
                />
                <span className="text-[15px] font-semibold tracking-tight text-sidebar-accent-foreground">
                  {BRAND.name}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      tooltip={item.title}
                      isActive={isActive}
                      asChild
                      className="h-9 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium"
                    >
                      <Link href={item.url} prefetch>
                        <item.icon
                          className={
                            isActive ? "size-4 text-primary" : "size-4"
                          }
                        />
                        <span>{item.title}</span>
                        {item.url === "/approvals" && !!pendingCount && (
                          <span className="ml-auto rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-[18px] text-primary-foreground group-data-[collapsible=icon]:hidden">
                            {pendingCount > 99 ? "99+" : pendingCount}
                          </span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <UserMenu />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
