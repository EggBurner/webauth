import { put } from "@vercel/blob";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { brandSettings } from "@/lib/db/schema";
import { hasActivePro } from "@/lib/billing";
import { normalizeHex } from "@/lib/brand-colors";
import {
  MAX_BRAND_NAME,
  MAX_LOGO_BYTES,
  deleteLogoIfUnused,
  getBrandSettings,
  sniffImage,
  type BrandSettings,
} from "@/lib/branding";

// POST /api/branding: save the signed-in Pro user's white-label settings.
// multipart/form-data: companyName, accentColor, hideWebauth ("on"),
// logo (file, optional), removeLogo ("1", optional).
//
// A Route Handler rather than a Server Action: actions cap the body at 1 MB
// by default, which a 1 MB logo plus the other fields would go over.
//
// Answers { settings } or { errors: { field: message } }.

type Field = "companyName" | "accentColor" | "logo";

// Room for the 1 MB file plus the form fields and multipart framing.
const MAX_BODY = MAX_LOGO_BYTES + 64 * 1024;

const LOGO_TOO_BIG = "Logo must be 1 MB or smaller.";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Your session ended. Sign in again." }, { status: 401 });
  if (!(await hasActivePro(userId))) {
    return Response.json({ error: "White-label branding is part of Pro." }, { status: 403 });
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return Response.json({ errors: { logo: LOGO_TOO_BIG } }, { status: 413 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const text = (name: string) => {
    const v = form.get(name);
    return typeof v === "string" ? v.trim() : "";
  };

  const errors: Partial<Record<Field, string>> = {};

  const companyName = text("companyName");
  if (companyName.length > MAX_BRAND_NAME) errors.companyName = `Keep it under ${MAX_BRAND_NAME} characters.`;

  const rawColor = text("accentColor");
  const accentColor = rawColor ? normalizeHex(rawColor) : null;
  if (rawColor && !accentColor) errors.accentColor = "Enter a hex color, like #1f6feb.";

  const file = form.get("logo");
  let logo: { bytes: Uint8Array; ext: string; type: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_LOGO_BYTES) {
      errors.logo = LOGO_TOO_BIG;
    } else {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = sniffImage(bytes);
      if (!kind) errors.logo = "Use a PNG, JPEG or WebP image.";
      else logo = { bytes, ...kind };
    }
  }

  if (Object.keys(errors).length) return Response.json({ errors }, { status: 400 });

  const current = await getBrandSettings(userId);
  let logoUrl = text("removeLogo") === "1" ? null : current.logoUrl;

  if (logo) {
    try {
      const blob = await put(`logos/${userId}/${crypto.randomUUID()}.${logo.ext}`, Buffer.from(logo.bytes), {
        access: "public",
        contentType: logo.type,
        // The name is unique per upload, so the file never changes: cache it long.
        cacheControlMaxAge: 60 * 60 * 24 * 365,
      });
      logoUrl = blob.url;
    } catch (err) {
      console.error("branding: logo upload failed:", err);
      return Response.json({ errors: { logo: "Couldn't upload the logo. Try again." } }, { status: 502 });
    }
  }

  const settings: BrandSettings = {
    companyName: companyName || null,
    logoUrl,
    accentColor,
    hideWebauth: text("hideWebauth") === "on",
  };
  await db
    .insert(brandSettings)
    .values({ userId, ...settings, updatedAt: new Date() })
    .onConflictDoUpdate({ target: brandSettings.userId, set: { ...settings, updatedAt: new Date() } });

  if (current.logoUrl && current.logoUrl !== logoUrl) await deleteLogoIfUnused(current.logoUrl);

  return Response.json({ settings });
}
