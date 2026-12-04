"use client";

import { CheckIcon, CopyIcon, KeyRoundIcon, PlusIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCredentialsByType } from "@/features/credentials/hooks/use-credentials";
import { credentialLogos } from "@/features/credentials/lib/credential-meta";
import type { CredentialType } from "@/generated/prisma";
import {
  isFieldVisible,
  type NodeDefinition,
  type NodeField,
} from "../definitions";
import { isValidCron } from "../lib/cron";

const VARIABLE_NAME_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

type Values = Record<string, unknown>;

export const getAppUrl = () =>
  (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );

/** Values for the form: saved data, then field defaults. */
export const withDefaults = (
  definition: NodeDefinition,
  data: Values,
): Values => {
  const values: Values = { ...data };
  for (const field of definition.fields) {
    if (values[field.name] !== undefined) continue;
    if (field.type === "select") values[field.name] = field.defaultValue;
    else if (field.type === "switch")
      values[field.name] = field.defaultValue ?? false;
    else if (field.type === "timezone")
      values[field.name] = Intl.DateTimeFormat().resolvedOptions().timeZone;
    else if (field.type === "variable")
      values[field.name] = definition.variablePrefix ?? "";
    else values[field.name] = "";
  }
  return values;
};

const CopyField = ({ value, label }: { value: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <Input
        value={value}
        readOnly
        className="font-mono text-xs"
        aria-label={label}
      />
      <Button
        type="button"
        size="icon"
        variant="outline"
        className="shrink-0"
        aria-label={`Copy ${label}`}
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success("Copied");
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? (
          <CheckIcon className="size-4" />
        ) : (
          <CopyIcon className="size-4" />
        )}
      </Button>
    </div>
  );
};

const CredentialSelect = ({
  credentialType,
  value,
  onChange,
}: {
  credentialType: CredentialType;
  value: string;
  onChange: (value: string) => void;
}) => {
  const { data: credentials, isLoading } = useCredentialsByType(credentialType);

  if (!isLoading && !credentials?.length) {
    return (
      <Button
        variant="outline"
        asChild
        className="w-full justify-start text-muted-foreground"
      >
        <Link href="/credentials/new" target="_blank">
          <PlusIcon className="size-4" />
          Add a credential first
        </Link>
      </Button>
    );
  }

  return (
    <Select
      onValueChange={onChange}
      value={value || undefined}
      disabled={isLoading}
    >
      <FormControl>
        <SelectTrigger className="w-full">
          <SelectValue
            placeholder={isLoading ? "Loading…" : "Select a credential"}
          />
        </SelectTrigger>
      </FormControl>
      <SelectContent>
        {credentials?.map((credential) => (
          <SelectItem key={credential.id} value={credential.id}>
            <div className="flex items-center gap-2">
              {credentialLogos[credentialType] ? (
                <Image
                  src={credentialLogos[credentialType]}
                  alt=""
                  width={16}
                  height={16}
                />
              ) : (
                <KeyRoundIcon className="size-4" />
              )}
              {credential.name}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const validateField = (field: NodeField, value: unknown): string | true => {
  const text = typeof value === "string" ? value.trim() : value;
  if (field.required && (text === "" || text === undefined || text === null)) {
    return `${field.label} is required`;
  }
  if (
    field.type === "variable" &&
    typeof text === "string" &&
    text &&
    !VARIABLE_NAME_REGEX.test(text)
  ) {
    return "Use letters, numbers and _ only, starting with a letter";
  }
  if (
    field.type === "number" &&
    text !== "" &&
    text !== undefined &&
    !Number.isFinite(Number(text))
  ) {
    return "Must be a number";
  }
  if (
    field.name === "cron" &&
    typeof text === "string" &&
    text &&
    !isValidCron(text)
  ) {
    return "Not a valid 5-field cron expression";
  }
  if (field.type === "timezone" && typeof text === "string" && text) {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: text });
    } catch {
      return "Unknown time zone";
    }
  }
  return true;
};

interface GenericNodeDialogProps {
  definition: NodeDefinition;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: Values;
  onSubmit: (values: Values) => void;
}

export const GenericNodeDialog = ({
  definition,
  open,
  onOpenChange,
  data,
  onSubmit,
}: GenericNodeDialogProps) => {
  const params = useParams();
  const workflowId = params.workflowId as string;

  const form = useForm<Values>({
    defaultValues: withDefaults(definition, data),
  });

  useEffect(() => {
    if (open) {
      form.reset(withDefaults(definition, data));
    }
  }, [open, data, definition, form]);

  const values = useWatch({ control: form.control }) as Values;
  const timeZones = useMemo(() => {
    try {
      return Intl.supportedValuesOf("timeZone");
    } catch {
      return [];
    }
  }, []);

  const handleSubmit = (submitted: Values) => {
    const cleaned: Values = {};
    for (const field of definition.fields) {
      cleaned[field.name] =
        field.type === "number" && submitted[field.name] !== ""
          ? Number(submitted[field.name])
          : submitted[field.name];
    }
    onSubmit(cleaned);
    onOpenChange(false);
  };

  const renderControl = (
    field: NodeField,
    value: unknown,
    onChange: (v: unknown) => void,
  ) => {
    switch (field.type) {
      case "select":
        return (
          <Select
            onValueChange={onChange}
            value={String(value ?? field.defaultValue)}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {field.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "credential":
        return (
          <CredentialSelect
            credentialType={field.credentialType}
            value={String(value ?? "")}
            onChange={onChange}
          />
        );
      case "switch":
        return (
          <FormControl>
            <Switch checked={Boolean(value)} onCheckedChange={onChange} />
          </FormControl>
        );
      case "textarea":
      case "code":
      case "json":
        return (
          <FormControl>
            <Textarea
              value={String(value ?? "")}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.placeholder}
              spellCheck={field.type === "textarea"}
              className={
                field.type === "textarea"
                  ? "min-h-24 text-sm"
                  : "min-h-36 font-mono text-xs leading-relaxed"
              }
            />
          </FormControl>
        );
      case "timezone":
        return (
          <>
            <FormControl>
              <Input
                list="nb-timezones"
                value={String(value ?? "")}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Asia/Karachi"
              />
            </FormControl>
            <datalist id="nb-timezones">
              {timeZones.map((tz) => (
                <option key={tz} value={tz} />
              ))}
            </datalist>
          </>
        );
      case "webhook-url": {
        const url = `${getAppUrl()}/api/webhooks/workflow/${workflowId}?token=${String(value ?? "")}`;
        return (
          <div className="space-y-2">
            <CopyField value={url} label="webhook URL" />
            <pre className="overflow-x-auto rounded-md border bg-background/60 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {`curl -X POST "${url}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"hello":"world"}'`}
            </pre>
          </div>
        );
      }
      default:
        return (
          <FormControl>
            <Input
              type={field.type === "number" ? "number" : "text"}
              value={String(value ?? "")}
              onChange={(e) => onChange(e.target.value)}
              placeholder={
                field.placeholder ??
                (field.type === "variable"
                  ? definition.variablePrefix
                  : undefined)
              }
              className={field.type === "variable" ? "font-mono" : undefined}
            />
          </FormControl>
        );
    }
  };

  const hints = definition.hints?.(values) ?? [];
  const Icon = definition.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background/60">
              {typeof Icon === "string" ? (
                <Image src={Icon} alt="" width={20} height={20} />
              ) : (
                <Icon className="size-5 text-foreground/80" />
              )}
            </div>
            <div className="text-left">
              <DialogTitle>{definition.label}</DialogTitle>
              <DialogDescription>{definition.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="mt-2 space-y-5"
          >
            {definition.fields
              .filter((field) => isFieldVisible(field, values))
              .map((field) => (
                <FormField
                  key={field.name}
                  control={form.control}
                  name={field.name}
                  rules={{ validate: (v) => validateField(field, v) }}
                  render={({ field: control }) => (
                    <FormItem
                      className={
                        field.type === "switch"
                          ? "flex flex-row items-center justify-between gap-4 rounded-lg border px-3 py-2.5"
                          : undefined
                      }
                    >
                      <FormLabel>{field.label}</FormLabel>
                      {renderControl(field, control.value, control.onChange)}
                      {field.type === "variable" ? (
                        <FormDescription>
                          Later steps read this step's result through this name.
                        </FormDescription>
                      ) : (
                        field.description && (
                          <FormDescription>{field.description}</FormDescription>
                        )
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}

            {hints.length > 0 && (
              <div className="rounded-lg border bg-background/40 p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Use in later steps
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hints.map((hint) => (
                    <code
                      key={hint}
                      className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground/85"
                    >
                      {hint}
                    </code>
                  ))}
                </div>
              </div>
            )}

            {definition.kind === "action" && (
              <p className="text-xs text-muted-foreground">
                Text fields accept {"{{variables}}"} from earlier steps, and{" "}
                {"{{json variable}}"} for whole objects.
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
