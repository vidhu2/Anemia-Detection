import { Router, type IRouter } from "express";
import authRouter from "./auth";
import healthRouter from "./health";
import screeningsRouter from "./screenings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(screeningsRouter);

export default router;
