"use client";

import { HistoryIcon } from "lucide-react";
import {
  EmptyView,
  EntityContainer,
  EntityHeader,
  EntityItem,
  EntityList,
  EntityPagination,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import { TimeAgo } from "@/components/time";
import type { Execution } from "@/generated/prisma";
import { useSuspenseExecutions } from "../hooks/use-executions";
import { useExecutionsParams } from "../hooks/use-executions-params";
import {
  ExecutionStatusBadge,
  ExecutionStatusIcon,
  formatDuration,
} from "./execution-status";

export const ExecutionsList = () => {
  const executions = useSuspenseExecutions();

  return (
    <EntityList
      items={executions.data.items}
      getKey={(execution) => execution.id}
      renderItem={(execution) => <ExecutionItem data={execution} />}
      emptyView={<ExecutionsEmpty />}
    />
  );
};

export const ExecutionsHeader = () => {
  return (
    <EntityHeader
      title="Executions"
      description="Every run of every workflow, newest first."
    />
  );
};

export const ExecutionsPagination = () => {
  const executions = useSuspenseExecutions();
  const [params, setParams] = useExecutionsParams();

  return (
    <EntityPagination
      disabled={executions.isFetching}
      totalPages={executions.data.totalPages}
      page={executions.data.page}
      onPageChange={(page) => setParams({ ...params, page })}
    />
  );
};

export const ExecutionsContainer = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <EntityContainer
      header={<ExecutionsHeader />}
      pagination={<ExecutionsPagination />}
    >
      {children}
    </EntityContainer>
  );
};

export const ExecutionsLoading = () => {
  return <LoadingView message="Loading executions..." />;
};

export const ExecutionsError = () => {
  return <ErrorView message="Error loading executions" />;
};

export const ExecutionsEmpty = () => {
  return (
    <EmptyView
      icon={HistoryIcon}
      title="No runs yet"
      message="Run a workflow from the editor, or let a trigger fire, and its history will show up here."
    />
  );
};

export const ExecutionItem = ({
  data,
}: {
  data: Execution & {
    workflow: {
      id: string;
      name: string;
    };
  };
}) => {
  const duration = formatDuration(data.startedAt, data.completedAt);

  return (
    <EntityItem
      href={`/executions/${data.id}`}
      title={data.workflow.name}
      subtitle={
        <>
          Started <TimeAgo date={data.startedAt} />
          {duration && (
            <>
              <span className="mx-1.5 text-muted-foreground/50">·</span>
              {duration}
            </>
          )}
        </>
      }
      image={<ExecutionStatusIcon status={data.status} />}
      actions={
        <ExecutionStatusBadge
          status={data.status}
          className="hidden sm:inline-flex"
        />
      }
    />
  );
};
