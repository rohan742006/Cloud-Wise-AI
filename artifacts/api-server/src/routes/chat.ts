import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, chatHistoryTable } from "@workspace/db";
import {
  SendChatMessageBody,
  SendChatMessageResponse,
  GetChatHistoryResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

// Predefined intelligent responses for the AI assistant
function generateAIResponse(userMessage: string): string {
  const msg = userMessage.toLowerCase();

  if (msg.includes("reduce") && (msg.includes("bill") || msg.includes("cost"))) {
    return "To reduce your cloud bill, I recommend: 1) Identify and terminate idle EC2 instances (currently 3 detected, saving ~$420/mo). 2) Switch to Reserved Instances for stable workloads — up to 60% savings vs on-demand. 3) Enable S3 Intelligent-Tiering for infrequently accessed objects. 4) Right-size your RDS instances — your db.r5.2xlarge shows only 18% CPU utilization. Together these changes could reduce your monthly spend by $2,800–$3,400.";
  }
  if (msg.includes("most") && msg.includes("cost")) {
    return "Your top cost drivers this month are: 1) EC2 Compute — $4,200/mo (33.6% of total spend). 2) RDS Database — $2,400/mo (19.2%). 3) S3 Storage — $1,800/mo (14.4%). 4) CloudFront — $980/mo (7.9%). EC2 is the dominant cost center and also your biggest optimization opportunity — 3 instances are running below 20% CPU utilization.";
  }
  if (msg.includes("migrate") || msg.includes("migration")) {
    return "For migration strategy, I recommend a phased approach: Phase 1 — Migrate stateless web tier to EC2 Auto Scaling + ALB (low risk, immediate cost benefits). Phase 2 — Migrate databases to RDS with Multi-AZ for reliability. Phase 3 — Move file storage to S3 and static assets to CloudFront. Start with your smallest, lowest-traffic services to build team confidence. Based on your infrastructure profile, total migration cost is estimated at $4,200 with a 2.3-month ROI break-even.";
  }
  if (msg.includes("migrate first") || msg.includes("start with")) {
    return "Start with your web/application tier — specifically the 3 stateless API servers. They carry the lowest migration risk since they store no persistent data. After that, migrate your PostgreSQL database to Amazon RDS (enables automated backups, Multi-AZ, and read replicas). Finally, move your file storage to S3. This order minimizes downtime risk and gets you cloud-native benefits fastest.";
  }
  if (msg.includes("aws") && msg.includes("azure")) {
    return "AWS vs Azure for your workload: AWS leads in compute flexibility (EC2 instance types), managed services breadth, and global CDN (CloudFront). Azure is stronger if you use Microsoft 365/Active Directory integration. Based on your workload profile — PostgreSQL, Linux servers, high read traffic — AWS is recommended. Estimated monthly costs: AWS $1,240 vs Azure $1,310 vs GCP $1,190 (GCP cheapest but smaller ecosystem for enterprise support).";
  }
  if (msg.includes("security") || msg.includes("score")) {
    return "Your current security score is 88/100. Areas for improvement: 1) Enable CloudTrail logging in all regions (currently 2 regions missing). 2) Rotate IAM access keys older than 90 days — found 4 keys. 3) Enable S3 bucket versioning on 3 buckets. 4) Apply security groups with least-privilege rules. Addressing these would bring your score to 96+.";
  }
  if (msg.includes("reserved") || msg.includes("savings plan")) {
    return "Reserved Instances analysis: Your EC2 fleet shows 78% consistent utilization over the past 3 months, making it an excellent candidate for RIs. Switching 6 on-demand instances to 1-year Standard Reserved would save $1,680/month (42% reduction). For RDS, switching to Reserved DB instances saves an additional $560/month. Total annual savings from RIs alone: $26,880. I recommend Standard 1-year RIs (no upfront) for maximum flexibility.";
  }
  if (msg.includes("storage") || msg.includes("s3")) {
    return "Storage optimization opportunities: 1) Enable S3 Intelligent-Tiering — objects not accessed in 30+ days automatically move to cheaper tiers. Estimated savings: $340/mo. 2) Delete 847GB of unattached EBS volumes — $85/mo savings. 3) Enable S3 Lifecycle policies to move logs to Glacier after 90 days — $120/mo savings. 4) Enable EBS snapshot optimization to remove redundant snapshots — $45/mo savings. Total storage savings potential: ~$590/month.";
  }
  if (msg.includes("hello") || msg.includes("hi") || msg.includes("help")) {
    return "Hello! I'm your CloudWise AI assistant. I can help you with: 💰 Cost analysis and reduction strategies, 🚀 Cloud migration planning and recommendations, ⚡ Resource optimization insights, 🔒 Security posture improvements, 📊 Understanding your cloud spend breakdown. What would you like to explore?";
  }
  if (msg.includes("idle") || msg.includes("instance")) {
    return "Idle instance analysis: I've detected 3 EC2 instances with CPU utilization below 5% for the past 14 days. Details: i-0a1b2c3d (t3.large, us-east-1a, $87/mo), i-0e4f5g6h (t3.large, us-west-2b, $87/mo), i-0i7j8k9l (m5.xlarge, eu-west-1c, $246/mo). Recommended action: Stop or terminate these instances. Estimated monthly savings: $420. If you need them for occasional use, consider scheduling automatic stop/start via AWS Instance Scheduler.";
  }
  return "That's a great question about cloud optimization. Based on your current infrastructure profile, I'd recommend reviewing the Cost Optimizer dashboard for specific actionable recommendations. You can also run a new Migration Estimate to compare costs across AWS, Azure, and GCP for your workload. Would you like me to analyze a specific aspect of your cloud costs in more detail?";
}

function formatMessage(m: typeof chatHistoryTable.$inferSelect) {
  return {
    id: m.id,
    userId: m.userId,
    role: m.role as "user" | "assistant",
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  };
}

// POST /chat/message
router.post("/chat/message", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Save user message
  await db.insert(chatHistoryTable).values({ userId, role: "user", content: parsed.data.content });

  // Generate and save AI response
  const aiContent = generateAIResponse(parsed.data.content);
  const [aiMsg] = await db
    .insert(chatHistoryTable)
    .values({ userId, role: "assistant", content: aiContent })
    .returning();

  const response = SendChatMessageResponse.parse(formatMessage(aiMsg));
  res.json(response);
});

// GET /chat/history
router.get("/chat/history", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const messages = await db.select().from(chatHistoryTable).where(eq(chatHistoryTable.userId, userId));
  const response = GetChatHistoryResponse.parse(messages.map(formatMessage));
  res.json(response);
});

export default router;
