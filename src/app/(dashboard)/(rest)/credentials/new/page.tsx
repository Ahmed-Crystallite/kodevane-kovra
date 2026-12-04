import { CredentialForm } from "@/features/credentials/components/credential";
import { requireAuth } from "@/lib/auth-utils";

const Page = async () => {
  await requireAuth();

  return (
    <div className="h-full px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto w-full max-w-3xl flex flex-col gap-y-6 h-full">
        <CredentialForm />
      </div>
    </div>
  );
};

export default Page;
