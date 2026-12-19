/** Chooses the tutor provider from environment variables. Returns null when none is configured. */
import { AnthropicTutor } from "./anthropic";
import { OpenAICompatibleTutor } from "./openai-compatible";
import type { TutorProvider } from "./types";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Credentials stored by `ant auth login` (read automatically by the Anthropic SDK); useful in local development. */
function hasAnthropicProfile(): boolean {
  if (process.env.ANTHROPIC_PROFILE) return true;
  try {
    return existsSync(join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "anthropic"));
  } catch {
    return false;
  }
}

let override: TutorProvider | null | undefined;

/** Test hook: inject a fake provider. */
export function setTutorProviderForTests(p: TutorProvider | null | undefined) {
  override = p;
}

export function getTutorProvider(): TutorProvider | null {
  if (override !== undefined) return override;
  const provider = (process.env.AI_PROVIDER ?? "anthropic").toLowerCase();
  if (provider === "openai") {
    const key = process.env.OPENAI_API_KEY;
    if (!key && !process.env.OPENAI_BASE_URL) return null;
    return new OpenAICompatibleTutor(process.env.OPENAI_MODEL || "gpt-5-mini", key ?? "none", process.env.OPENAI_BASE_URL || undefined);
  }
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN && !hasAnthropicProfile()) return null;
  const effort = (process.env.ANTHROPIC_EFFORT as "low" | "medium" | "high" | undefined) ?? "low";
  return new AnthropicTutor(process.env.ANTHROPIC_MODEL || "claude-opus-5-5", effort);
}

export * from "./types";
