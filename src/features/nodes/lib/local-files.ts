export const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

/** Reading the server's disk is only allowed when you run the app on your own machine. */
export const localFilesAllowed = () => process.env.ALLOW_LOCAL_FILES === "true";
