import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  UpdateProfileBody,
  GetProfileResponse,
  UpdateProfileResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

// GET /profile
router.get("/profile", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const users = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  const user = users[0];
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const response = GetProfileResponse.parse({
    id: user.id,
    name: user.name,
    email: user.email,
    organization: user.organization,
    cloudProvider: user.cloudProvider,
    createdAt: user.createdAt.toISOString(),
  });
  res.json(response);
});

// PATCH /profile
router.patch("/profile", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Record<string, string> = {};
  if (parsed.data.name) updates["name"] = parsed.data.name;
  if (parsed.data.organization !== undefined) updates["organization"] = parsed.data.organization;
  if (parsed.data.cloudProvider !== undefined) updates["cloudProvider"] = parsed.data.cloudProvider;

  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, userId)).returning();
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const response = UpdateProfileResponse.parse({
    id: user.id,
    name: user.name,
    email: user.email,
    organization: user.organization,
    cloudProvider: user.cloudProvider,
    createdAt: user.createdAt.toISOString(),
  });
  res.json(response);
});

export default router;
