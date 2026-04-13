import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import {
  GetCurrentUserResponse,
  LoginUserBody,
  LoginUserResponse,
  LogoutUserResponse,
  RegisterUserBody,
  RegisterUserResponse,
} from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import {
  clearSession,
  createSession,
  getUserFromRequest,
  hashPassword,
  toPublicUser,
  verifyPassword,
} from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/register", async (req, res, next) => {
  try {
    const body = RegisterUserBody.parse(req.body);
    const email = body.email.toLowerCase().trim();
    const existing = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({ message: "An account with this email already exists" });
      return;
    }
    const passwordHash = await hashPassword(body.password);
    const [user] = await db
      .insert(usersTable)
      .values({
        email,
        fullName: body.fullName.trim(),
        role: body.role ?? "clinician",
        passwordHash,
      })
      .returning();
    await createSession(res, user.id);
    res.json(
      RegisterUserResponse.parse({
        user: toPublicUser(user),
        message: "Account registered securely",
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.post("/auth/login", async (req, res, next) => {
  try {
    const body = LoginUserBody.parse(req.body);
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, body.email.toLowerCase().trim()))
      .limit(1);
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }
    await createSession(res, user.id);
    res.json(
      LoginUserResponse.parse({
        user: toPublicUser(user),
        message: "Authenticated",
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.post("/auth/logout", async (req, res, next) => {
  try {
    await clearSession(req, res);
    res.json(LogoutUserResponse.parse({ message: "Logged out" }));
  } catch (err) {
    next(err);
  }
});

router.get("/auth/me", async (req, res, next) => {
  try {
    const user = await getUserFromRequest(req);
    res.json(
      GetCurrentUserResponse.parse({
        user: user ? toPublicUser(user) : null,
      }),
    );
  } catch (err) {
    next(err);
  }
});

export default router;