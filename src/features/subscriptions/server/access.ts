import { getStateExternalCustomers } from "@polar-sh/sdk/2026-10/services/customers";
import { polarClient } from "@/lib/polar";

type AccessUser = { id: string; email: string; emailVerified: boolean };

export type ProAccess = {
  isPro: boolean;
  source: "complimentary" | "polar" | "none";
};

/**
 * Emails in PRO_EMAILS (comma or space separated) get Pro without a Polar
 * subscription. The list stays on the server. Only verified emails count, so
 * nobody can claim a listed address by signing up with it unverified.
 */
const complimentaryEmails = () =>
  new Set(
    (process.env.PRO_EMAILS ?? "")
      .split(/[\s,;]+/)
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );

export const hasComplimentaryPro = (user: AccessUser) =>
  user.emailVerified && complimentaryEmails().has(user.email.toLowerCase());

export const getProAccess = async (user: AccessUser): Promise<ProAccess> => {
  if (hasComplimentaryPro(user))
    return { isPro: true, source: "complimentary" };

  try {
    const state = await getStateExternalCustomers(polarClient)(user.id);
    const active = state.active_subscriptions?.length ?? 0;
    return active > 0
      ? { isPro: true, source: "polar" }
      : { isPro: false, source: "none" };
  } catch (error) {
    // No Polar customer yet, or Polar is unreachable: treat as Free
    console.error("Polar subscription check failed", error);
    return { isPro: false, source: "none" };
  }
};
