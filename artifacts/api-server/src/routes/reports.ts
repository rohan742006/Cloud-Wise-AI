import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, reportsTable } from "@workspace/db";
import {
  GenerateReportBody,
  GetReportParams,
  GetReportsResponse,
  GenerateReportResponse,
  GetReportResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

function formatReport(r: typeof reportsTable.$inferSelect) {
  return {
    id: r.id,
    userId: r.userId,
    type: r.type as "cost_summary" | "optimization" | "migration",
    title: r.title,
    status: r.status as "generating" | "ready" | "failed",
    summary: r.summary,
    createdAt: r.createdAt.toISOString(),
  };
}

function buildSummary(type: string): string {
  const summaries: Record<string, string> = {
    cost_summary: "Total cloud spend: $12,480.50. Top cost drivers: EC2 compute (33.6%), RDS database (19.2%), S3 storage (14.4%). Month-over-month increase: 3.1%. Projected annual spend: $149,766.",
    optimization: "8 optimization recommendations identified. Total potential monthly savings: $3,240. Critical issues: 2 (idle instances). Estimated annual savings if all applied: $38,880. Optimization score improved from 68 to 72.",
    migration: "Migration assessment complete. Recommended target: AWS. Estimated one-time migration cost: $4,200. Post-migration monthly savings vs on-premise: $1,850. ROI break-even: ~2.3 months.",
  };
  return summaries[type] ?? "Report generated successfully.";
}

// GET /reports
router.get("/reports", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const reports = await db.select().from(reportsTable).where(eq(reportsTable.userId, userId));
  const response = GetReportsResponse.parse(reports.map(formatReport));
  res.json(response);
});

// POST /reports/generate
router.post("/reports/generate", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const parsed = GenerateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { type, title } = parsed.data;
  const summary = buildSummary(type);

  const [report] = await db
    .insert(reportsTable)
    .values({ userId, type, title, status: "ready", summary })
    .returning();

  const response = GenerateReportResponse.parse(formatReport(report));
  res.status(201).json(response);
});

// GET /reports/:id
router.get("/reports/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsedParams = GetReportParams.safeParse({ id: Number(rawId) });
  if (!parsedParams.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const reports = await db
    .select()
    .from(reportsTable)
    .where(and(eq(reportsTable.id, parsedParams.data.id), eq(reportsTable.userId, userId)))
    .limit(1);
  const report = reports[0];
  if (!report) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const response = GetReportResponse.parse(formatReport(report));
  res.json(response);
});

export default router;
