import { auth } from "@/auth";
import { getOwnerReport } from "@/lib/audit/queries";

// GET /api/audits/:id: status and results so far, for the progress page to
// poll every 2 seconds. Owner only; anyone else gets 404.

export async function GET(_request: Request, ctx: RouteContext<"/api/audits/[id]">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { id } = await ctx.params;
  const report = await getOwnerReport(userId, id);
  if (!report) return Response.json({ error: "Audit not found." }, { status: 404 });
  return Response.json(report, { headers: { "Cache-Control": "no-store" } });
}
