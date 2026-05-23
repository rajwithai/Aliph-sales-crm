import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import calendarRouter from "./calendar";
import usersRouter from "./users";
import leadsRouter from "./leads";
import meetingsRouter from "./meetings";
import commentsRouter from "./comments";
import commitmentsRouter from "./commitments";
import activitiesRouter from "./activities";
import remindersRouter from "./reminders";
import dashboardRouter from "./dashboard";
import followupsRouter from "./followups";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(calendarRouter);
router.use(usersRouter);
router.use(leadsRouter);
router.use(meetingsRouter);
router.use(commentsRouter);
router.use(commitmentsRouter);
router.use(activitiesRouter);
router.use(remindersRouter);
router.use(dashboardRouter);
router.use(followupsRouter);

export default router;
