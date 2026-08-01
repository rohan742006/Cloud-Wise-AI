import { Router, type IRouter } from "express";
import { eq, and, sum, count } from "drizzle-orm";
import { db, recommendationsTable } from "@workspace/db";
import {
  UpdateRecommendationStatusParams,
  UpdateRecommendationStatusBody,
  GetOptimizationRecommendationsResponse,
  UpdateRecommendationStatusResponse,
  GetOptimizationSummaryResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

function formatRec(r: typeof recommendationsTable.$inferSelect) {
  return {
    id: r.id,
    userId: r.userId,
    type: r.type as "idle_instance" | "resize_vm" | "reserved_instance" | "storage" | "database" | "network" | "other",
    title: r.title,
    description: r.description,
    currentCost: r.currentCost,
    suggestedCost: r.suggestedCost,
    monthlySavings: r.monthlySavings,
    priority: r.priority as "critical" | "high" | "medium" | "low",
    status: r.status as "pending" | "applied" | "dismissed",
    resource: r.resource,
    createdAt: r.createdAt.toISOString(),
  };
}

// GET /optimization/recommendations
router.get("/optimization/recommendations", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const recs = await db.select().from(recommendationsTable).where(eq(recommendationsTable.userId, userId));
  const response = GetOptimizationRecommendationsResponse.parse(recs.map(formatRec));
  res.json(response);
});

// PATCH /optimization/recommendations/:id
router.patch("/optimization/recommendations/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsedParams = UpdateRecommendationStatusParams.safeParse({ id: Number(rawId) });
  if (!parsedParams.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsedBody = UpdateRecommendationStatusBody.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({ error: parsedBody.error.message });
    return;
  }
  const [updated] = await db
    .update(recommendationsTable)
    .set({ status: parsedBody.data.status })
    .where(and(eq(recommendationsTable.id, parsedParams.data.id), eq(recommendationsTable.userId, userId)))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const response = UpdateRecommendationStatusResponse.parse(formatRec(updated));
  res.json(response);
});

// GET /optimization/summary
router.get("/optimization/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [totals] = await db
    .select({ totalSavings: sum(recommendationsTable.monthlySavings) })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.status, "pending")));

  const [counts] = await db
    .select({ total: count() })
    .from(recommendationsTable)
    .where(eq(recommendationsTable.userId, userId));

  const [pendingCount] = await db
    .select({ total: count() })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.status, "pending")));

  const [appliedCount] = await db
    .select({ total: count() })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.status, "applied")));

  const [dismissedCount] = await db
    .select({ total: count() })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.status, "dismissed")));

  const [criticalCount] = await db
    .select({ total: count() })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.priority, "critical"), eq(recommendationsTable.status, "pending")));

  const [highCount] = await db
    .select({ total: count() })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.priority, "high"), eq(recommendationsTable.status, "pending")));

  const response = GetOptimizationSummaryResponse.parse({
    totalPotentialSavings: Number(totals?.totalSavings ?? 0),
    pendingCount: Number(pendingCount?.total ?? 0),
    appliedCount: Number(appliedCount?.total ?? 0),
    dismissedCount: Number(dismissedCount?.total ?? 0),
    criticalCount: Number(criticalCount?.total ?? 0),
    highCount: Number(highCount?.total ?? 0),
  });
  res.json(response);
});

export default router;
