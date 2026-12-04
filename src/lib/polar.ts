import { createPolarCore } from "@polar-sh/sdk/2026-10";

// Set POLAR_SERVER=production with a production access token to take real payments
export const polarClient = createPolarCore({
  accessToken: process.env.POLAR_ACCESS_TOKEN ?? "",
  environment:
    process.env.POLAR_SERVER === "production" ? "production" : "sandbox",
});
