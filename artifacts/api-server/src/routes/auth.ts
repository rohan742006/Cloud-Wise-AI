import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  RegisterUserBody,
  LoginUserBody,
  RegisterUserResponse,
  LoginUserResponse,
  GetMeResponse,
} from "@workspace/api-zod";
import { signToken } from "../lib/jwt";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

// POST /auth/register
router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, email, password, organization } = parsed.data;

  // Check for existing user
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db
    .insert(usersTable)
    .values({ name, email, passwordHash, organization: organization ?? null })
    .returning();

  const token = signToken({ userId: user.id, email: user.email });
  const response = RegisterUserResponse.parse({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      organization: user.organization,
      createdAt: user.createdAt.toISOString(),
    },
  });
  res.status(201).json(response);
});

// POST /auth/login
router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { email, password } = parsed.data;

  const users = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  const user = users[0];
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email });
  const response = LoginUserResponse.parse({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      organization: user.organization,
      createdAt: user.createdAt.toISOString(),
    },
  });
  res.json(response);
});

// GET /auth/me
router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
  const user = users[0];
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  const response = GetMeResponse.parse({
    id: user.id,
    name: user.name,
    email: user.email,
    organization: user.organization,
    createdAt: user.createdAt.toISOString(),
  });
  res.json(response);
});

export default router;
