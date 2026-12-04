import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import type { NodeExecutor } from "@/features/executions/types";
import { localFilesAllowed, MIME_BY_EXT } from "../lib/local-files";
import { fail, requireVariableName, withNodeStatus } from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type FolderData = {
  variableName?: string;
  folder?: string;
  recursive?: boolean;
  limit?: number | string;
};

export const readFolderExecutor: NodeExecutor<FolderData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Read folder", data.variableName);
    if (!localFilesAllowed()) {
      fail(
        "Read folder",
        "Local files are off. Set ALLOW_LOCAL_FILES=true in .env (only on your own computer).",
      );
    }
    if (!data.folder?.trim()) fail("Read folder", "Folder path is required");

    return step.run(`read-folder-${nodeId}`, async () => {
      const root = path.resolve(renderTemplate(data.folder, context).trim());
      const limit = Math.min(Number(data.limit) || 100, 500);
      const files: {
        name: string;
        path: string;
        mediaType: string;
        size: number;
        modifiedAt: string;
      }[] = [];

      const walk = async (dir: string) => {
        let entries: import("node:fs").Dirent[];
        try {
          entries = await readdir(dir, { withFileTypes: true });
        } catch {
          return fail("Read folder", `Cannot open folder: ${dir}`);
        }
        for (const entry of entries) {
          if (files.length >= limit) return;
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (data.recursive) await walk(full);
            continue;
          }
          const mediaType = MIME_BY_EXT[path.extname(entry.name).toLowerCase()];
          if (!mediaType) continue;
          const info = await stat(full);
          files.push({
            name: entry.name,
            path: full,
            mediaType,
            size: info.size,
            modifiedAt: info.mtime.toISOString(),
          });
        }
      };
      await walk(root);
      files.sort((a, b) => a.name.localeCompare(b.name));

      return {
        ...context,
        [variableName]: { folder: root, count: files.length, files },
      };
    });
  });
};
