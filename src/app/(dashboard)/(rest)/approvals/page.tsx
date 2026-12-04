import { ApprovalsView } from "@/features/approvals/components/approvals";
import { requireAuth } from "@/lib/auth-utils";

export const metadata = { title: "Approvals" };

const Page = async () => {
  await requireAuth();
  return <ApprovalsView />;
};

export default Page;
