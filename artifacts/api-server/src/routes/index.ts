import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import migrationRouter from "./migration";
import optimizationRouter from "./optimization";
import reportsRouter from "./reports";
import chatRouter from "./chat";
import profileRouter from "./profile";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(migrationRouter);
router.use(optimizationRouter);
router.use(reportsRouter);
router.use(chatRouter);
router.use(profileRouter);

export default router;
