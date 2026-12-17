// ── "Our AI providers have changed" (one notice per account) ─────────────────
//
// The privacy policy promises an in-app notice of a significant change. Naming
// OpenAI and Anthropic beside Google as AI providers (December 2026) is one.
// Accounts made before the change see the notice on the dashboard until they
// dismiss it or open the policy from it, then never again. Accounts made after
// it agreed to the policy that already says so.

/** profiles.customization key; its value is the notice the account has dismissed. */
export const AI_PROVIDERS_NOTICE_KEY = "_aiProvidersNotice";
export const AI_PROVIDERS_NOTICE_ID = "2026-12-ai-providers";
/** The day the policy changed (src/app/privacy LAST_UPDATED). Move both together. */
export const AI_PROVIDERS_CHANGED_AT = "2026-12-17T00:00:00Z";

export function showsAiProvidersNotice(o: { createdAt: string | null | undefined; customization: unknown }): boolean {
  const c = (o.customization ?? {}) as Record<string, unknown>;
  if (c[AI_PROVIDERS_NOTICE_KEY] === AI_PROVIDERS_NOTICE_ID) return false;
  const created = Date.parse(o.createdAt ?? "");
  // No date: told, rather than missed.
  return !Number.isFinite(created) || created < Date.parse(AI_PROVIDERS_CHANGED_AT);
}
