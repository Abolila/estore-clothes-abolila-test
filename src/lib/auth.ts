import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { User, UserRole } from "@prisma/client";
import { hasPermission, isAdminPanelRole, type Permission } from "./permissions";
import { ensureJwtSecret, getJwtSecret } from "./jwt-secret";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

const TOKEN_EXPIRY = "7d";

export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as JWTPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<Omit<User, "password"> | null> {
  await ensureJwtSecret();
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;

  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
}

export async function requireAuth(): Promise<Omit<User, "password">> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export async function requireAdmin(): Promise<Omit<User, "password">> {
  const user = await requireAuth();
  if (user.role !== "ADMIN" && user.role !== "STAFF") {
    throw new Error("Forbidden");
  }
  return user;
}

export async function setAuthCookie(token: string): Promise<void> {
  const c = await cookies();
  c.set("auth-token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

export async function clearAuthCookie(): Promise<void> {
  const c = await cookies();
  c.delete("auth-token");
}

/** Admin panel session (JWT-backed; same cookie as storefront staff login). */
export async function getSession(): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function createSession(userId: string): Promise<string> {
  await ensureJwtSecret();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new Error("User not found");
  }
  return generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });
}

export async function deleteSession(_token: string): Promise<void> {
  await clearAuthCookie();
}

export async function isAdmin(): Promise<boolean> {
  const user = await getSession();
  return Boolean(user && isAdminPanelRole(user.role));
}

export async function sessionHasPermission(
  permission: Permission,
): Promise<boolean> {
  const user = await getSession();
  return Boolean(user && hasPermission(user.role, permission));
}
