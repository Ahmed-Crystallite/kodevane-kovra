import ky, { HTTPError } from "ky";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import {
  fail,
  getCredentialSecret,
  requireVariableName,
  withNodeStatus,
} from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type MapsData = {
  variableName?: string;
  credentialId?: string;
  query?: string;
  maxResults?: number | string;
  onlyWithoutWebsite?: boolean;
};

type Place = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  businessStatus?: string;
};

const FIELDS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.websiteUri",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.businessStatus",
  "nextPageToken",
].join(",");

/** Google Places API (New) text search, e.g. "dentists in Austin, TX". */
export const googleMapsExecutor: NodeExecutor<MapsData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Google Maps", data.variableName);
    if (!data.query?.trim()) fail("Google Maps", "Search text is required");

    return step.run(`google-maps-${nodeId}`, async () => {
      const apiKey = await getCredentialSecret(
        "Google Maps",
        data.credentialId,
        userId,
        CredentialType.GOOGLE_MAPS,
      );
      const textQuery = renderTemplate(data.query, context).trim();
      const max = Math.min(Math.max(Number(data.maxResults) || 20, 1), 60);

      const places: Place[] = [];
      let pageToken: string | undefined;
      try {
        do {
          const page = await ky
            .post("https://places.googleapis.com/v1/places:searchText", {
              headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELDS },
              json: {
                textQuery,
                pageSize: Math.min(20, max - places.length),
                ...(pageToken ? { pageToken } : {}),
              },
              timeout: 20_000,
            })
            .json<{ places?: Place[]; nextPageToken?: string }>();
          places.push(...(page.places ?? []));
          pageToken = page.nextPageToken;
        } while (pageToken && places.length < max);
      } catch (error) {
        if (error instanceof HTTPError) {
          const body = (await error.response.json().catch(() => ({}))) as {
            error?: { message?: string };
          };
          return fail(
            "Google Maps",
            body.error?.message ?? `Google returned ${error.response.status}`,
          );
        }
        throw error;
      }

      const results = places
        .filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY")
        .map((p) => ({
          placeId: p.id,
          name: p.displayName?.text ?? "",
          address: p.formattedAddress ?? "",
          website: p.websiteUri ?? "",
          hasWebsite: !!p.websiteUri,
          phone: p.internationalPhoneNumber ?? p.nationalPhoneNumber ?? "",
          rating: p.rating ?? null,
          reviews: p.userRatingCount ?? 0,
          mapsUrl: p.googleMapsUri ?? "",
        }))
        .filter((p) => (data.onlyWithoutWebsite ? !p.hasWebsite : true));

      return {
        ...context,
        [variableName]: {
          query: textQuery,
          count: results.length,
          withWebsite: results.filter((p) => p.hasWebsite).length,
          withoutWebsite: results.filter((p) => !p.hasWebsite).length,
          places: results,
        },
      };
    });
  });
};
