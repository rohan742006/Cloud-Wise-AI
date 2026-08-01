import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const recommendationsTable = pgTable("recommendations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // idle_instance | resize_vm | reserved_instance | storage | database | network | other
  title: text("title").notNull(),
  description: text("description").notNull(),
  currentCost: real("current_cost").notNull(),
  suggestedCost: real("suggested_cost").notNull(),
  monthlySavings: real("monthly_savings").notNull(),
  priority: text("priority").notNull(), // critical | high | medium | low
  status: text("status").notNull().default("pending"), // pending | applied | dismissed
  resource: text("resource"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRecommendationSchema = createInsertSchema(recommendationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRecommendation = z.infer<typeof insertRecommendationSchema>;
export type Recommendation = typeof recommendationsTable.$inferSelect;
