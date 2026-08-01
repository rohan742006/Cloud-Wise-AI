import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, migrationPlansTable } from "@workspace/db";
import {
  CreateMigrationPlanBody,
  EstimateMigrationBody,
  GetMigrationPlanParams,
  DeleteMigrationPlanParams,
  GetMigrationPlansResponse,
  CreateMigrationPlanResponse,
  GetMigrationPlanResponse,
  EstimateMigrationResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

/** Compute migration estimates from infrastructure spec */
function computeEstimate(data: {
  servers: number;
  cpu: number;
  ram: number;
  storage: number;
  databaseType: string;
  monthlyUsers: number;
  monthlyTraffic: number;
  currentInfrastructure: string;
  preferredProvider: string;
}) {
  const baseCompute = data.servers * data.cpu * 18 + data.ram * 4;
  const storageMonthly = data.storage * 0.023;
  const dbMonthly = data.databaseType === "PostgreSQL" || data.databaseType === "MySQL"
    ? data.servers * 80
    : data.servers * 120;
  const transferMonthly = data.monthlyTraffic * 0.09;
  const monthlyCost = baseCompute + storageMonthly + dbMonthly + transferMonthly;
  const migrationCost = data.servers * 350 + data.storage * 0.05;
  const annualCost = monthlyCost * 12;

  const awsServices = [
    `EC2 (${data.cpu} vCPU / ${data.ram}GB RAM) × ${data.servers}`,
    `RDS ${data.databaseType}`,
    `S3 Standard (${data.storage}GB)`,
    "CloudFront CDN",
    "VPC + Subnets",
    "ELB Application Load Balancer",
  ];

  const azureServices = [
    `Azure VMs B${data.cpu}ms × ${data.servers}`,
    `Azure Database for ${data.databaseType}`,
    `Azure Blob Storage (${data.storage}GB)`,
    "Azure CDN",
    "Azure Virtual Network",
    "Azure Application Gateway",
  ];

  const gcpServices = [
    `Compute Engine n2-standard-${data.cpu} × ${data.servers}`,
    `Cloud SQL ${data.databaseType}`,
    `Cloud Storage (${data.storage}GB)`,
    "Cloud CDN",
    "VPC Network",
    "Cloud Load Balancing",
  ];

  return { awsServices, azureServices, gcpServices, migrationCost, monthlyCost, annualCost };
}

function formatPlan(p: typeof migrationPlansTable.$inferSelect) {
  return {
    id: p.id,
    userId: p.userId,
    name: p.name,
    servers: p.servers,
    cpu: p.cpu,
    ram: p.ram,
    storage: p.storage,
    databaseType: p.databaseType,
    monthlyUsers: p.monthlyUsers,
    monthlyTraffic: p.monthlyTraffic,
    currentInfrastructure: p.currentInfrastructure,
    preferredProvider: p.preferredProvider,
    awsServices: JSON.parse(p.awsServices) as string[],
    azureServices: JSON.parse(p.azureServices) as string[],
    gcpServices: JSON.parse(p.gcpServices) as string[],
    migrationCost: p.migrationCost,
    monthlyCost: p.monthlyCost,
    annualCost: p.annualCost,
    createdAt: p.createdAt.toISOString(),
  };
}

// GET /migration/plans
router.get("/migration/plans", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const plans = await db.select().from(migrationPlansTable).where(eq(migrationPlansTable.userId, userId));
  const response = GetMigrationPlansResponse.parse(plans.map(formatPlan));
  res.json(response);
});

// POST /migration/plans
router.post("/migration/plans", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const parsed = CreateMigrationPlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const estimate = computeEstimate(data);

  const [plan] = await db
    .insert(migrationPlansTable)
    .values({
      userId,
      name: data.name,
      servers: data.servers,
      cpu: data.cpu,
      ram: data.ram,
      storage: data.storage,
      databaseType: data.databaseType,
      monthlyUsers: data.monthlyUsers,
      monthlyTraffic: data.monthlyTraffic,
      currentInfrastructure: data.currentInfrastructure,
      preferredProvider: data.preferredProvider,
      awsServices: JSON.stringify(estimate.awsServices),
      azureServices: JSON.stringify(estimate.azureServices),
      gcpServices: JSON.stringify(estimate.gcpServices),
      migrationCost: estimate.migrationCost,
      monthlyCost: estimate.monthlyCost,
      annualCost: estimate.annualCost,
    })
    .returning();

  const response = CreateMigrationPlanResponse.parse(formatPlan(plan));
  res.status(201).json(response);
});

// GET /migration/plans/:id
router.get("/migration/plans/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsedParams = GetMigrationPlanParams.safeParse({ id: Number(rawId) });
  if (!parsedParams.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const plans = await db
    .select()
    .from(migrationPlansTable)
    .where(and(eq(migrationPlansTable.id, parsedParams.data.id), eq(migrationPlansTable.userId, userId)))
    .limit(1);
  const plan = plans[0];
  if (!plan) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const response = GetMigrationPlanResponse.parse(formatPlan(plan));
  res.json(response);
});

// DELETE /migration/plans/:id
router.delete("/migration/plans/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsedParams = DeleteMigrationPlanParams.safeParse({ id: Number(rawId) });
  if (!parsedParams.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db
    .delete(migrationPlansTable)
    .where(and(eq(migrationPlansTable.id, parsedParams.data.id), eq(migrationPlansTable.userId, userId)));
  res.status(204).end();
});

// POST /migration/estimate
router.post("/migration/estimate", requireAuth, async (req, res): Promise<void> => {
  const parsed = EstimateMigrationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const estimate = computeEstimate(parsed.data);
  const response = EstimateMigrationResponse.parse(estimate);
  res.json(response);
});

export default router;
