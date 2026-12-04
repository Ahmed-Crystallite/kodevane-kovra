"use client";

import {
  AlertTriangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Loader2Icon,
  type LucideIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Input } from "./ui/input";

/* ---------------------------------- Header --------------------------------- */

type EntityHeaderProps = {
  title: string;
  description?: string;
  newButtonLabel?: string;
  disabled?: boolean;
  isCreating?: boolean;
  /** Extra buttons shown before the main one */
  actions?: React.ReactNode;
} & (
  | { onNew: () => void; newButtonHref?: never }
  | { newButtonHref: string; onNew?: never }
  | { onNew?: never; newButtonHref?: never }
);

export const EntityHeader = ({
  title,
  description,
  onNew,
  newButtonHref,
  newButtonLabel,
  disabled,
  isCreating,
  actions,
}: EntityHeaderProps) => {
  return (
    <div className="flex flex-row items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {actions}
        {onNew && !newButtonHref && (
          <Button
            disabled={isCreating || disabled}
            onClick={onNew}
            className="shrink-0 whitespace-nowrap"
          >
            {isCreating ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <PlusIcon className="size-4" />
            )}
            {newButtonLabel}
          </Button>
        )}
        {newButtonHref && !onNew && (
          <Button asChild className="shrink-0 whitespace-nowrap">
            <Link href={newButtonHref} prefetch>
              <PlusIcon className="size-4" />
              {newButtonLabel}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
};

/* -------------------------------- Container -------------------------------- */

type EntityContainerProps = {
  children: React.ReactNode;
  header?: React.ReactNode;
  search?: React.ReactNode;
  pagination?: React.ReactNode;
};

export const EntityContainer = ({
  children,
  header,
  search,
  pagination,
}: EntityContainerProps) => {
  return (
    <div className="h-full px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col gap-y-6">
        {header}
        <div className="flex h-full flex-col gap-y-3">
          {search && <div className="flex items-center">{search}</div>}
          {children}
        </div>
        {pagination}
      </div>
    </div>
  );
};

/* --------------------------------- Search ---------------------------------- */

interface EntitySearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const EntitySearch = ({
  value,
  onChange,
  placeholder = "Search",
}: EntitySearchProps) => {
  return (
    <div className="relative w-full sm:max-w-xs">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        className="h-9 bg-card pl-9 shadow-none"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

/* ------------------------------- Pagination -------------------------------- */

interface EntityPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export const EntityPagination = ({
  page,
  totalPages,
  onPageChange,
  disabled,
}: EntityPaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex w-full items-center justify-between gap-x-2">
      <p className="text-sm text-muted-foreground">
        Page <span className="font-medium text-foreground">{page}</span> of{" "}
        {totalPages}
      </p>
      <div className="flex items-center gap-x-2">
        <Button
          disabled={page === 1 || disabled}
          variant="outline"
          size="sm"
          className="whitespace-nowrap"
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeftIcon className="size-4" />
          Previous
        </Button>
        <Button
          disabled={page === totalPages || disabled}
          variant="outline"
          size="sm"
          className="whitespace-nowrap"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        >
          Next
          <ChevronRightIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
};

/* ------------------------------- State views ------------------------------- */

interface StateViewProps {
  message?: string;
}

export const LoadingView = ({ message }: StateViewProps) => {
  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-y-3 py-16">
      <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      {!!message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
};

export const ErrorView = ({ message }: StateViewProps) => {
  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-y-3 py-16">
      <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangleIcon className="size-5 text-destructive" />
      </div>
      {!!message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
};

interface EmptyViewProps extends StateViewProps {
  title?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onNew?: () => void;
  isCreating?: boolean;
  secondaryAction?: React.ReactNode;
}

export const EmptyView = ({
  title = "Nothing here yet",
  message,
  icon: Icon = PlusIcon,
  actionLabel = "Create",
  onNew,
  isCreating,
  secondaryAction,
}: EmptyViewProps) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/40 px-6 py-14 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-xl border bg-card shadow-sm">
        <Icon className="size-5 text-muted-foreground" />
      </div>
      <h3 className="text-base font-medium">{title}</h3>
      {!!message && (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>
      )}
      {!!onNew && (
        <Button
          className="mt-5 whitespace-nowrap"
          onClick={onNew}
          disabled={isCreating}
        >
          {isCreating ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <PlusIcon className="size-4" />
          )}
          {actionLabel}
        </Button>
      )}
      {secondaryAction && <div className="mt-2">{secondaryAction}</div>}
    </div>
  );
};

/* ---------------------------------- List ----------------------------------- */

interface EntityListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  getKey?: (item: T, index: number) => string | number;
  emptyView?: React.ReactNode;
  className?: string;
}

export function EntityList<T>({
  items,
  renderItem,
  getKey,
  emptyView,
  className,
}: EntityListProps<T>) {
  if (items.length === 0 && emptyView) {
    return <div className="flex flex-1 flex-col">{emptyView}</div>;
  }

  return (
    <div
      className={cn(
        "divide-y overflow-hidden rounded-xl border bg-card",
        className,
      )}
    >
      {items.map((item, index) => (
        <div key={getKey ? getKey(item, index) : index}>
          {renderItem(item, index)}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------- Item ----------------------------------- */

interface EntityItemProps {
  href: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  image?: React.ReactNode;
  actions?: React.ReactNode;
  onRemove?: () => void | Promise<void>;
  isRemoving?: boolean;
  removeTitle?: string;
  removeDescription?: string;
  /** Extra dropdown entries above Delete */
  menuItems?: React.ReactNode;
  className?: string;
}

export const EntityItem = ({
  href,
  title,
  subtitle,
  image,
  actions,
  onRemove,
  isRemoving,
  removeTitle = "Delete this item?",
  removeDescription = "This can't be undone.",
  menuItems,
  className,
}: EntityItemProps) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleConfirm = async () => {
    if (isRemoving || !onRemove) {
      return;
    }
    await onRemove();
    setConfirmOpen(false);
  };

  return (
    <div
      className={cn(
        "group relative flex items-center gap-x-3 px-4 py-3 transition-colors hover:bg-accent/50",
        isRemoving && "pointer-events-none opacity-50",
        className,
      )}
    >
      <Link
        href={href}
        prefetch
        className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        aria-label={typeof title === "string" ? title : undefined}
      />
      {image && <div className="shrink-0">{image}</div>}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{title}</div>
        {!!subtitle && (
          <div className="mt-0.5 truncate text-xs text-muted-foreground">
            {subtitle}
          </div>
        )}
      </div>
      {actions && (
        <div className="relative z-10 flex shrink-0 items-center gap-x-2">
          {actions}
        </div>
      )}
      {onRemove ? (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="relative z-10 size-8 shrink-0 text-muted-foreground opacity-70 group-hover:opacity-100 data-[state=open]:opacity-100"
                aria-label="More actions"
              >
                <MoreHorizontalIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {menuItems}
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setConfirmOpen(true)}
              >
                <TrashIcon className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{removeTitle}</AlertDialogTitle>
                <AlertDialogDescription>
                  {removeDescription}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={(e) => {
                    e.preventDefault();
                    handleConfirm();
                  }}
                  disabled={isRemoving}
                >
                  {isRemoving && (
                    <Loader2Icon className="size-4 animate-spin" />
                  )}
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : (
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
      )}
    </div>
  );
};

/* ------------------------------- Icon tile --------------------------------- */

export const EntityIcon = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "flex size-9 items-center justify-center rounded-lg border bg-background/60",
      className,
    )}
  >
    {children}
  </div>
);
