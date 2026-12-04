import type { Realtime } from "@inngest/realtime";
import { NonRetriableError } from "inngest";
import type { CredentialType } from "@/generated/prisma";
import { nodeStatusChannel } from "@/inngest/channels/node-status";
import prisma from "@/lib/db";
import { decrypt } from "@/lib/encryption";

/** Key an executor sets on the returned context to pick an output branch (e.g. IF → "true"/"false"). */
export const BRANCH_KEY = "__branch";

/** Key the Loop executor uses to hand its item list to the engine. */
export const LOOP_ITEMS_KEY = "__loopItems";

export const VARIABLE_NAME_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Publishes loading → success/error around `fn`. */
export const withNodeStatus = async <T>(
  publish: Realtime.PublishFn,
  nodeId: string,
  fn: () => Promise<T>,
): Promise<T> => {
  await publish(nodeStatusChannel().status({ nodeId, status: "loading" }));
  try {
    const result = await fn();
    await publish(nodeStatusChannel().status({ nodeId, status: "success" }));
    return result;
  } catch (error) {
    await publish(nodeStatusChannel().status({ nodeId, status: "error" }));
    throw error;
  }
};

export const fail = (node: string, message: string): never => {
  throw new NonRetriableError(`${node} node: ${message}`);
};

export const requireVariableName = (node: string, name?: string): string => {
  if (!name) {
    return fail(node, "Variable name is missing");
  }
  if (!VARIABLE_NAME_REGEX.test(name)) {
    return fail(node, `"${name}" is not a valid variable name`);
  }
  return name;
};

/** Load + decrypt a credential the user owns, checking its type. */
export const getCredentialSecret = async (
  node: string,
  credentialId: string | undefined,
  userId: string,
  type: CredentialType,
): Promise<string> => {
  if (!credentialId) {
    return fail(node, "Credential is required");
  }
  const credential = await prisma.credential.findUnique({
    where: { id: credentialId, userId },
  });
  if (!credential) {
    return fail(node, "Credential not found");
  }
  if (credential.type !== type) {
    return fail(node, `Credential must be of type ${type}`);
  }
  return decrypt(credential.value);
};
