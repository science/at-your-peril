/**
 * API keys for the paid tiers. The player brings both (docs/design/command-system.md, "Who holds
 * the Jev key"). For development they live in credentials/env.production, which is gitignored.
 * The file's CLAUDE_API and TYPESAFE_API entries (or the SDKs' own names) are copied into the
 * environment variables the SDKs read. Values are never printed or returned.
 */
import { existsSync, readFileSync } from "node:fs";

export const KEYS_FILE = "credentials/env.production";

const NAMES: Record<string, string> = {
  CLAUDE_API: "ANTHROPIC_API_KEY",
  ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY",
  TYPESAFE_API: "TYPESAFE_API_KEY",
  TYPESAFE_API_KEY: "TYPESAFE_API_KEY",
};

/** Load keys from the file into the environment, unless already set. Says which are present. */
export function loadKeys(file = KEYS_FILE): { anthropic: boolean; typesafe: boolean } {
  if (existsSync(file)) {
    for (const raw of readFileSync(file, "utf8").split("\n")) {
      const line = raw.trim().replace(/^export\s+/, "");
      const i = line.indexOf("=");
      if (line.startsWith("#") || i < 0) continue;
      const name = NAMES[line.slice(0, i).trim()];
      const value = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (name && value && !process.env[name]) process.env[name] = value;
    }
  }
  return { anthropic: !!process.env.ANTHROPIC_API_KEY, typesafe: !!process.env.TYPESAFE_API_KEY };
}
