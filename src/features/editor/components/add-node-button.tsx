"use client";

import { PlusIcon } from "lucide-react";
import { memo, useState } from "react";
import { NodeSelector } from "@/components/node-selector";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";

export const AddNodeButton = memo(() => {
  const [selectorOpen, setSelectorOpen] = useState(false);
  const mounted = useMounted();

  const button = (
    <Button
      onClick={() => setSelectorOpen(true)}
      variant="outline"
      className="h-9 whitespace-nowrap bg-card shadow-lg"
    >
      <PlusIcon className="size-4" />
      Add node
    </Button>
  );

  // Radix ids differ between server and client here; mount the sheet client-side
  if (!mounted) {
    return button;
  }

  return (
    <NodeSelector open={selectorOpen} onOpenChange={setSelectorOpen}>
      {button}
    </NodeSelector>
  );
});

AddNodeButton.displayName = "AddNodeButton";
