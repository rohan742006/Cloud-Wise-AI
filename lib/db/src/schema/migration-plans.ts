import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const migrationPlansTable = pgTable("migration_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  servers: integer("servers").notNull(),
  cpu: integer("cpu").notNull(),
  ram: integer("ram").notNull(),
  storage: integer("storage").notNull(),
  databaseType: text("database_type").notNull(),
  monthlyUsers: integer("monthly_users").notNull(),
  monthlyTraffic: real("monthly_traffic").notNull(),
  currentInfrastructure: text("current_infrastructure").notNull(),
  preferredProvider: text("preferred_provider").notNull(),
  // Stored as JSON arrays serialized to text
  awsServices: text("aws_services").notNull().default("[]"),
  azureServices: text("azure_services").notNull().default("[]"),
  gcpServices: text("gcp_services").notNull().default("[]"),
  migrationCost: real("migration_cost").notNull().default(0),
  monthlyCost: real("monthly_cost").notNull().default(0),
  annualCost: real("annual_cost").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMigrationPlanSchema = createInsertSchema(migrationPlansTable).omit({ id: true, createdAt: true });
export type InsertMigrationPlan = z.infer<typeof insertMigrationPlanSchema>;
export type MigrationPlan = typeof migrationPlansTable.$inferSelect;
