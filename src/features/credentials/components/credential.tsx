"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import z from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { CredentialType } from "@/generated/prisma";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import {
  useCreateCredential,
  useSuspenseCredential,
  useUpdateCredential,
} from "../hooks/use-credentials";
import { credentialMeta } from "../lib/credential-meta";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(CredentialType),
  value: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

const credentialTypeOptions = Object.entries(credentialMeta).map(
  ([value, meta]) => ({
    value: value as CredentialType,
    label: meta.label,
    logo: meta.logo,
  }),
);

interface CredentialFormProps {
  initialData?: {
    id?: string;
    name: string;
    type: CredentialType;
    value: string;
  };
}

export const CredentialForm = ({ initialData }: CredentialFormProps) => {
  const router = useRouter();
  const createCredential = useCreateCredential();
  const updateCredential = useUpdateCredential();
  const { handleError, modal } = useUpgradeModal();

  const isEdit = !!initialData?.id;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initialData || {
      name: "",
      type: CredentialType.OPENAI,
      value: "",
    },
  });

  const selectedType = form.watch("type");
  const meta =
    credentialMeta[selectedType] ?? credentialMeta[CredentialType.OPENAI];
  const [parts, setParts] = useState<Record<string, string>>({});
  const [partError, setPartError] = useState<string | null>(null);

  const onSubmit = async (formValues: FormValues) => {
    const values = { ...formValues };
    setPartError(null);
    if (meta.fields) {
      const filled = meta.fields.filter((f) => parts[f.name]?.trim());
      const missing = meta.fields.filter(
        (f) => !f.optional && !parts[f.name]?.trim(),
      );
      if (filled.length === 0 && isEdit) {
        values.value = "";
      } else if (missing.length > 0) {
        setPartError(
          isEdit
            ? "To change it, fill in every required field again"
            : "Fill in every required field",
        );
        return;
      } else {
        values.value = JSON.stringify(
          Object.fromEntries(filled.map((f) => [f.name, parts[f.name].trim()])),
        );
      }
    }
    if (!isEdit && !values.value.trim()) {
      form.setError("value", { message: "This field is required" });
      return;
    }
    if (values.value && values.type === CredentialType.GOOGLE_SERVICE_ACCOUNT) {
      try {
        const parsed = JSON.parse(values.value);
        if (!parsed.client_email || !parsed.private_key) throw new Error();
      } catch {
        form.setError("value", {
          message:
            "Paste the whole JSON key file (it has client_email and private_key)",
        });
        return;
      }
    }

    if (isEdit && initialData?.id) {
      await updateCredential.mutateAsync({
        id: initialData.id,
        ...values,
      });
    } else {
      await createCredential.mutateAsync(values, {
        onSuccess: (data) => {
          router.push(`/credentials/${data.id}`);
        },
        onError: (error) => {
          handleError(error);
        },
      });
    }
  };

  return (
    <>
      {modal}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>
            {isEdit ? "Edit Credential" : "Create Credential"}
          </CardTitle>
          <CardDescription>
            {isEdit
              ? "Update your API key or credential details"
              : "Add a new API key or credential to your account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="My API key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {credentialTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center gap-2">
                              <Image
                                src={option.logo}
                                alt={option.label}
                                width={16}
                                height={16}
                              />
                              {option.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {meta.fields ? (
                <div className="space-y-4">
                  {meta.fields.map((f) => (
                    <div key={f.name} className="space-y-2">
                      <label
                        htmlFor={`cred-${f.name}`}
                        className="text-sm font-medium"
                      >
                        {f.label}
                        {f.optional && (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            (optional)
                          </span>
                        )}
                      </label>
                      <Input
                        id={`cred-${f.name}`}
                        type={f.secret ? "password" : "text"}
                        autoComplete="off"
                        placeholder={f.placeholder}
                        value={parts[f.name] ?? ""}
                        onChange={(e) =>
                          setParts((p) => ({ ...p, [f.name]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                  {isEdit && (
                    <p className="text-sm text-muted-foreground">
                      Saved and encrypted. Leave empty to keep it, or fill in
                      the required fields to replace it.
                    </p>
                  )}
                  {meta.help && (
                    <p className="text-sm text-muted-foreground">{meta.help}</p>
                  )}
                  {partError && (
                    <p className="text-sm text-destructive">{partError}</p>
                  )}
                </div>
              ) : (
                <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{meta.valueLabel}</FormLabel>
                      <FormControl>
                        {meta.multiline ? (
                          <Textarea
                            placeholder={meta.placeholder}
                            className="min-h-36 font-mono text-xs"
                            spellCheck={false}
                            {...field}
                          />
                        ) : (
                          <Input
                            type="password"
                            placeholder={meta.placeholder}
                            autoComplete="off"
                            {...field}
                          />
                        )}
                      </FormControl>
                      {isEdit && (
                        <FormDescription>
                          Saved and encrypted. Leave empty to keep it, or paste
                          a new one to replace it.
                        </FormDescription>
                      )}
                      {meta.help && (
                        <FormDescription>{meta.help}</FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={
                    createCredential.isPending || updateCredential.isPending
                  }
                >
                  {isEdit ? "Update" : "Create"}
                </Button>
                <Button type="button" variant="outline" asChild>
                  <Link href="/credentials" prefetch>
                    Cancel
                  </Link>
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
};

export const CredentialView = ({ credentialId }: { credentialId: string }) => {
  const { data: credential } = useSuspenseCredential(credentialId);

  return <CredentialForm initialData={credential} />;
};
