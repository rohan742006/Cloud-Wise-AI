import { Router, type IRouter } from "express";
import { eq, desc, sum, count, and } from "drizzle-orm";
import { db, recommendationsTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetDashboardChartsResponse,
  GetDashboardActivityResponse,
  GetDashboardRecommendationsResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

// GET /dashboard/summary
router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  // Aggregate potential savings from pending recommendations
  const savingsResult = await db
    .select({ total: sum(recommendationsTable.monthlySavings) })
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.status, "pending")));

  const estimatedSavings = Number(savingsResult[0]?.total ?? 0);

  const response = GetDashboardSummaryResponse.parse({
    totalCost: 12480.50,
    estimatedSavings: estimatedSavings > 0 ? estimatedSavings : 3240.00,
    optimizationScore: 72,
    securityScore: 88,
    activeResources: 47,
    currentProvider: "Multi-Cloud (AWS + Azure)",
  });
  res.json(response);
});

// GET /dashboard/charts
router.get("/dashboard/charts", requireAuth, async (req, res): Promise<void> => {
  const response = GetDashboardChartsResponse.parse({
    monthlyCostTrend: [
      { label: "Jan", value: 9200, color: null },
      { label: "Feb", value: 9800, color: null },
      { label: "Mar", value: 10500, color: null },
      { label: "Apr", value: 11200, color: null },
      { label: "May", value: 10900, color: null },
      { label: "Jun", value: 11800, color: null },
      { label: "Jul", value: 12100, color: null },
      { label: "Aug", value: 12480, color: null },
    ],
    serviceDistribution: [
      { label: "EC2 / Compute", value: 4200, color: "#6366f1" },
      { label: "S3 / Storage", value: 1800, color: "#8b5cf6" },
      { label: "RDS / Database", value: 2400, color: "#a78bfa" },
      { label: "CloudFront / CDN", value: 980, color: "#c4b5fd" },
      { label: "Lambda / Functions", value: 650, color: "#ddd6fe" },
      { label: "Other", value: 2450, color: "#ede9fe" },
    ],
    regionComparison: [
      { label: "us-east-1", value: 4800, color: "#6366f1" },
      { label: "us-west-2", value: 3200, color: "#8b5cf6" },
      { label: "eu-west-1", value: 2100, color: "#a78bfa" },
      { label: "ap-southeast-1", value: 1600, color: "#c4b5fd" },
      { label: "ca-central-1", value: 780, color: "#ddd6fe" },
    ],
    resourceUsage: [
      { label: "CPU < 20%", value: 18, color: "#ef4444" },
      { label: "CPU 20-60%", value: 31, color: "#f59e0b" },
      { label: "CPU 60-80%", value: 22, color: "#6366f1" },
      { label: "CPU > 80%", value: 29, color: "#22c55e" },
    ],
  });
  res.json(response);
});

// GET /dashboard/activity
router.get("/dashboard/activity", requireAuth, async (req, res): Promise<void> => {
  const now = new Date();
  const activities = [
    { id: 1, type: "warning", description: "3 EC2 instances detected as idle in us-east-1", timestamp: new Date(now.getTime() - 1000 * 60 * 15).toISOString(), resource: "EC2" },
    { id: 2, type: "success", description: "Reserved instance recommendation applied — saving $420/mo", timestamp: new Date(now.getTime() - 1000 * 60 * 45).toISOString(), resource: "RDS" },
    { id: 3, type: "info", description: "Monthly cost report generated for July 2026", timestamp: new Date(now.getTime() - 1000 * 60 * 90).toISOString(), resource: null },
    { id: 4, type: "warning", description: "S3 storage costs increased 12% month-over-month", timestamp: new Date(now.getTime() - 1000 * 60 * 180).toISOString(), resource: "S3" },
    { id: 5, type: "success", description: "Migration plan for web-tier completed successfully", timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 5).toISOString(), resource: null },
    { id: 6, type: "error", description: "CloudWatch billing anomaly detected in ap-southeast-1", timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 8).toISOString(), resource: "CloudWatch" },
    { id: 7, type: "info", description: "New optimization scan completed — 8 recommendations found", timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 12).toISOString(), resource: null },
  ];
  const response = GetDashboardActivityResponse.parse(activities);
  res.json(response);
});

// GET /dashboard/recommendations
router.get("/dashboard/recommendations", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const recs = await db
    .select()
    .from(recommendationsTable)
    .where(and(eq(recommendationsTable.userId, userId), eq(recommendationsTable.status, "pending")))
    .orderBy(desc(recommendationsTable.monthlySavings))
    .limit(5);

  const response = GetDashboardRecommendationsResponse.parse(
    recs.map((r) => ({
      id: r.id,
      userId: r.userId,
      type: r.type,
      title: r.title,
      description: r.description,
      currentCost: r.currentCost,
      suggestedCost: r.suggestedCost,
      monthlySavings: r.monthlySavings,
      priority: r.priority,
      status: r.status,
      resource: r.resource,
      createdAt: r.createdAt.toISOString(),
    }))
  );
  res.json(response);
});

export default router;
