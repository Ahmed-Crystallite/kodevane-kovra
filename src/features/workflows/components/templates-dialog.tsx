"use client";

import { ArrowRightIcon, LayoutTemplateIcon, Loader2Icon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getNodeMeta } from "@/features/nodes/node-meta";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { useCreateFromTemplate } from "../hooks/use-workflows";
import { WORKFLOW_TEMPLATES, type WorkflowTemplate } from "../templates";

const StepIcons = ({ template }: { template: WorkflowTemplate }) => {
  const seen = new Set<unknown>();
  const types = template.nodes
    .map((n) => n.type)
    .filter((type) => {
      const icon = getNodeMeta(type).icon;
      if (seen.has(icon)) return false;
      seen.add(icon);
      return true;
    });
  return (
    <div className="flex flex-wrap items-center gap-1">
      {types.map((type) => {
        const meta = getNodeMeta(type);
        const Icon = meta.icon;
        return (
          <span
            key={type}
            title={meta.label}
            className="flex size-7 items-center justify-center rounded-md border bg-background/60"
          >
            {typeof Icon === "string" ? (
              <Image src={Icon} alt={meta.label} width={14} height={14} />
            ) : (
              <Icon className="size-3.5 text-foreground/75" />
            )}
          </span>
        );
      })}
    </div>
  );
};

export const TemplatesDialog = ({ trigger }: { trigger?: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const router = useRouter();
  const create = useCreateFromTemplate();
  const { handleError, modal } = useUpgradeModal();

  const pick = (templateId: string) => {
    setPendingId(templateId);
    create.mutate(
      { templateId },
      {
        onSuccess: (data) => {
          setOpen(false);
          router.push(`/workflows/${data.id}`);
        },
        onError: (error) => handleError(error),
        onSettled: () => setPendingId(null),
      },
    );
  };

  return (
    <>
      {modal}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          {trigger ?? (
            <Button variant="outline" className="whitespace-nowrap">
              <LayoutTemplateIcon className="size-4" />
              Templates
            </Button>
          )}
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Start from a template</DialogTitle>
            <DialogDescription>
              A finished workflow you can edit. Add your credentials to each
              step and it&apos;s ready to run.
            </DialogDescription>
          </DialogHeader>
          <ul className="mt-1 flex flex-col gap-3">
            {WORKFLOW_TEMPLATES.map((template) => (
              <li
                key={template.id}
                className="rounded-xl border bg-card/60 p-4 transition-colors hover:border-foreground/20"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold">{template.name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {template.summary}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="shrink-0"
                    disabled={!!pendingId}
                    onClick={() => pick(template.id)}
                  >
                    {pendingId === template.id ? (
                      <Loader2Icon className="size-3.5 animate-spin" />
                    ) : (
                      <ArrowRightIcon className="size-3.5" />
                    )}
                    Use
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <StepIcons template={template} />
                  <p className="text-xs text-muted-foreground">
                    {template.nodes.length} steps · needs{" "}
                    {template.needs.join(", ")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
};
