import { Router, type IRouter } from "express";
import healthRouter from "./health";
import conversationsRouter from "./conversations";
import messagesRouter from "./messages";
import foldersRouter from "./folders";
import settingsRouter from "./settings";
import dashboardRouter from "./dashboard";
import savedPromptsRouter from "./saved_prompts";
import openaiRouter from "./openai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(conversationsRouter);
router.use(messagesRouter);
router.use(foldersRouter);
router.use(settingsRouter);
router.use(dashboardRouter);
router.use(savedPromptsRouter);
router.use(openaiRouter);

export default router;
