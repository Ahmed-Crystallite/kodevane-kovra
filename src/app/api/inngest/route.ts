import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { executeWorkflow, gmailPoll, scheduleTick } from "@/inngest/functions";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [executeWorkflow, scheduleTick, gmailPoll],
});
