import { Polar } from "@polar-sh/sdk";

export const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN,
  // Set POLAR_SERVER=production with a production access token to take real payments
  server: process.env.POLAR_SERVER === "production" ? "production" : "sandbox",
});
