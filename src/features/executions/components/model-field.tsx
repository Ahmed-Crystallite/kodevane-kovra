"use client";

import type { Control, FieldValues, Path } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AI_MODELS, type AiProvider } from "../lib/ai-models";

export function ModelField<T extends FieldValues>({
  control,
  provider,
}: {
  control: Control<T>;
  provider: AiProvider;
}) {
  const listId = `nb-models-${provider}`;
  const models = AI_MODELS[provider];

  return (
    <FormField
      control={control}
      name={"model" as Path<T>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Model</FormLabel>
          <FormControl>
            <Input
              list={listId}
              placeholder={models.default}
              className="font-mono text-sm"
              autoComplete="off"
              {...field}
              value={field.value ?? ""}
            />
          </FormControl>
          <datalist id={listId}>
            {models.options.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </datalist>
          <FormDescription>
            Pick a suggestion or type any model id. Empty uses {models.default}.
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
