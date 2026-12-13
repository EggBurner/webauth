import "server-only";
import { del } from "@vercel/blob";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { audits, brandSettings, type AuditBranding } from "@/lib/db/schema";

// Pro white-label settings (/branding). The logo file lives in Vercel Blob;
// the database keeps its URL.

export const MAX_LOGO_BYTES = 1024 * 1024; // 1 MB
export const MAX_BRAND_NAME = 100;

export type BrandSettings = {
  companyName: string | null;
  logoUrl: string | null;
  accentColor: string | null;
  hideWebauth: boolean;
};

export const EMPTY_BRAND: BrandSettings = { companyName: null, logoUrl: null, accentColor: null, hideWebauth: false };

export async function getBrandSettings(userId: string): Promise<BrandSettings> {
  const [row] = await db
    .select({
      companyName: brandSettings.companyName,
      logoUrl: brandSettings.logoUrl,
      accentColor: brandSettings.accentColor,
      hideWebauth: brandSettings.hideWebauth,
    })
    .from(brandSettings)
    .where(eq(brandSettings.userId, userId))
    .limit(1);
  return row ?? EMPTY_BRAND;
}

// What gets copied into audits.branding. Null when nothing is set, so
// the report shows plain WebAuth branding.
export function brandingSnapshot(s: BrandSettings): AuditBranding | null {
  const snap: AuditBranding = {};
  if (s.companyName) snap.companyName = s.companyName;
  if (s.logoUrl) snap.logoUrl = s.logoUrl;
  if (s.accentColor) snap.accentColor = s.accentColor;
  if (s.hideWebauth) snap.hideWebauth = true;
  return Object.keys(snap).length ? snap : null;
}

// Identify the image by its first bytes, not the name or the browser's
// Content-Type. SVG is refused: it can carry script.
export function sniffImage(bytes: Uint8Array): { ext: "png" | "jpg" | "webp"; type: string } | null {
  const starts = (sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: "png", type: "image/png" };
  if (starts([0xff, 0xd8, 0xff])) return { ext: "jpg", type: "image/jpeg" };
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return { ext: "webp", type: "image/webp" };
  return null;
}

// Delete a replaced logo, unless a past audit still shows it: sent reports
// keep the logo they were made with.
export async function deleteLogoIfUnused(url: string) {
  const [used] = await db
    .select({ id: audits.id })
    .from(audits)
    .where(sql`${audits.branding}->>'logoUrl' = ${url}`)
    .limit(1);
  if (used) return;
  try {
    await del(url);
  } catch (err) {
    // An orphaned file costs almost nothing; don't fail the save over it.
    console.error("branding: couldn't delete old logo:", err);
  }
}
