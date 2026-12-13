import { and, eq, gt, inArray } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { subscriptions } from "@/lib/db/schema";
import { ACTIVE_STATUSES } from "@/lib/entitlements";
import { getOwnerReport } from "@/lib/audit/queries";
import { renderReportPdf, type PdfSize } from "@/lib/audit/pdf";

// GET /api/audits/:id/pdf[?size=letter]: the finished report as a PDF
// download. Pro only, owner only. WebAuth-branded by default; white-label
// when the audit was run with branding set (lib/audit/pdf.tsx).

export async function GET(request: Request, ctx: RouteContext<"/api/audits/[id]/pdf">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { id } = await ctx.params;
  const [report, [sub]] = await Promise.all([
    getOwnerReport(userId, id),
    db
      .select({ id: subscriptions.stripeSubId })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, userId),
          inArray(subscriptions.status, ACTIVE_STATUSES),
          gt(subscriptions.currentPeriodEnd, new Date()),
        ),
      )
      .limit(1),
  ]);
  if (!report) return Response.json({ error: "Audit not found." }, { status: 404 });
  if (!sub) return Response.json({ error: "PDF export is on Pro." }, { status: 403 });
  if (report.status !== "done") return Response.json({ error: "The audit hasn't finished yet." }, { status: 409 });

  const size: PdfSize = new URL(request.url).searchParams.get("size")?.toLowerCase() === "letter" ? "LETTER" : "A4";
  const pdf = await renderReportPdf(report, size);

  const date = report.createdAt.slice(0, 10);
  const name = `${report.domain.replace(/[^a-z0-9.-]/gi, "_")}-audit-${date}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
