"use client";

import { CopyIcon, LayoutTemplateIcon, WorkflowIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  EmptyView,
  EntityContainer,
  EntityHeader,
  EntityIcon,
  EntityItem,
  EntityList,
  EntityPagination,
  EntitySearch,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import { TimeAgo } from "@/components/time";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import type { Workflow } from "@/generated/prisma";
import { useEntitySearch } from "@/hooks/use-entity-search";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import {
  useCreateWorkflow,
  useDuplicateWorkflow,
  useRemoveWorkflow,
  useSuspenseWorkflows,
} from "../hooks/use-workflows";
import { useWorkflowsParams } from "../hooks/use-workflows-params";
import { TemplatesDialog } from "./templates-dialog";

export const WorkflowsSearch = () => {
  const [params, setParams] = useWorkflowsParams();
  const { searchValue, onSearchChange } = useEntitySearch({
    params,
    setParams,
  });

  return (
    <EntitySearch
      value={searchValue}
      onChange={onSearchChange}
      placeholder="Search workflows"
    />
  );
};

export const WorkflowsList = () => {
  const workflows = useSuspenseWorkflows();

  return (
    <EntityList
      items={workflows.data.items}
      getKey={(workflow) => workflow.id}
      renderItem={(workflow) => <WorkflowItem data={workflow} />}
      emptyView={<WorkflowsEmpty />}
    />
  );
};

export const WorkflowsHeader = ({ disabled }: { disabled?: boolean }) => {
  const router = useRouter();
  const createWorkflow = useCreateWorkflow();
  const { handleError, modal } = useUpgradeModal();

  const handleCreate = () => {
    createWorkflow.mutate(undefined, {
      onSuccess: (data) => {
        router.push(`/workflows/${data.id}`);
      },
      onError: (error) => {
        handleError(error);
      },
    });
  };

  return (
    <>
      {modal}
      <EntityHeader
        title="Workflows"
        description="Your automations, from trigger to final step."
        onNew={handleCreate}
        newButtonLabel="New workflow"
        actions={<TemplatesDialog />}
        disabled={disabled}
        isCreating={createWorkflow.isPending}
      />
    </>
  );
};

export const WorkflowsPagination = () => {
  const workflows = useSuspenseWorkflows();
  const [params, setParams] = useWorkflowsParams();

  return (
    <EntityPagination
      disabled={workflows.isFetching}
      totalPages={workflows.data.totalPages}
      page={workflows.data.page}
      onPageChange={(page) => setParams({ ...params, page })}
    />
  );
};

export const WorkflowsContainer = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <EntityContainer
      header={<WorkflowsHeader />}
      search={<WorkflowsSearch />}
      pagination={<WorkflowsPagination />}
    >
      {children}
    </EntityContainer>
  );
};

export const WorkflowsLoading = () => {
  return <LoadingView message="Loading workflows..." />;
};

export const WorkflowsError = () => {
  return <ErrorView message="Error loading workflows" />;
};

export const WorkflowsEmpty = () => {
  const router = useRouter();
  const createWorkflow = useCreateWorkflow();
  const { handleError, modal } = useUpgradeModal();

  const handleCreate = () => {
    createWorkflow.mutate(undefined, {
      onError: (error) => {
        handleError(error);
      },
      onSuccess: (data) => {
        router.push(`/workflows/${data.id}`);
      },
    });
  };

  return (
    <>
      {modal}
      <EmptyView
        icon={WorkflowIcon}
        title="No workflows yet"
        message="Connect a trigger to a few actions and let it run on its own."
        actionLabel="Create workflow"
        onNew={handleCreate}
        isCreating={createWorkflow.isPending}
        secondaryAction={
          <TemplatesDialog
            trigger={
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
              >
                <LayoutTemplateIcon className="size-4" />
                or start from a template
              </Button>
            }
          />
        }
      />
    </>
  );
};

export const WorkflowItem = ({ data }: { data: Workflow }) => {
  const removeWorkflow = useRemoveWorkflow();
  const duplicateWorkflow = useDuplicateWorkflow();
  const { handleError, modal } = useUpgradeModal();

  const handleRemove = () => {
    removeWorkflow.mutate({ id: data.id });
  };

  return (
    <>
      {modal}
      <EntityItem
        href={`/workflows/${data.id}`}
        title={data.name}
        subtitle={
          <>
            {!data.active && (
              <>
                <span className="font-medium text-warning/90">Off</span>
                <span className="mx-1.5 text-muted-foreground/50">·</span>
              </>
            )}
            Edited <TimeAgo date={data.updatedAt} />
            <span className="mx-1.5 text-muted-foreground/50">·</span>
            Created <TimeAgo date={data.createdAt} />
          </>
        }
        image={
          <EntityIcon>
            <WorkflowIcon className="size-4 text-primary" />
          </EntityIcon>
        }
        menuItems={
          <DropdownMenuItem
            disabled={duplicateWorkflow.isPending}
            onSelect={() =>
              duplicateWorkflow.mutate(
                { id: data.id },
                { onError: (error) => handleError(error) },
              )
            }
          >
            <CopyIcon className="size-4" />
            Duplicate
          </DropdownMenuItem>
        }
        onRemove={handleRemove}
        isRemoving={removeWorkflow.isPending}
        removeTitle={`Delete "${data.name}"?`}
        removeDescription="The workflow, its nodes and its execution history will be permanently deleted."
      />
    </>
  );
};
