import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(__dirname, "..", "..");

/** Whether `folder` (relative to the project root) holds the synced skill `name`. */
export function hasSyncedSkill(folder: string, name: string): boolean {
  return existsSync(join(root, folder, name, "SKILL.md"));
}

/** Whether `compose.yaml` fixes the name of its Compose project, instead of leaving Compose to use the folder's. */
export function fixesComposeProjectName(): boolean {
  return /^name:/m.test(readFileSync(join(root, "compose.yaml"), "utf8"));
}
