export type DryRunScenario = "success" | "fb_fail" | "ig_fail" | "total_fail";

export function isStudioDryRunRequested(): boolean {
  const raw = process.env.STUDIO_DRY_RUN?.trim().toLowerCase();
  return raw === "1" || raw === "true";
}

export function isProductionEnvironment(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  );
}

/**
 * Safety guard: refuses dry-run mode if enabled in a production environment.
 */
export function assertStudioDryRunSafe(): void {
  if (isStudioDryRunRequested() && isProductionEnvironment()) {
    throw new Error(
      "STUDIO_DRY_RUN tidak boleh aktif di lingkungan production."
    );
  }
}

export function isStudioDryRunActive(): boolean {
  assertStudioDryRunSafe();
  return isStudioDryRunRequested();
}

export function parseDryRunScenario(caption?: string): DryRunScenario {
  const lower = (caption ?? "").toLowerCase();
  if (lower.includes("[uji-gagal-total]")) return "total_fail";
  if (lower.includes("[uji-fb-gagal]")) return "fb_fail";
  if (lower.includes("[uji-ig-gagal]")) return "ig_fail";
  if (lower.includes("[uji-sukses]")) return "success";
  return "success";
}
