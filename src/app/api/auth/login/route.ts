import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, generateToken, setAuthCookie } from "@/lib/auth";
import { checkLoginRateLimit } from "@/lib/login-rate-limit";
import { ensureJwtSecret } from "@/lib/jwt-secret";
import { SEED_ADMIN_EMAIL } from "@/lib/seed-admin-password";
import { syncAdminPasswordFromSecret } from "@/lib/sync-admin-password";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const emailKey = String(email).trim().toLowerCase();
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const rate = checkLoginRateLimit(`${ip}:${emailKey}`);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Try again later." },
        {
          status: 429,
          headers: rate.retryAfterSec
            ? { "Retry-After": String(rate.retryAfterSec) }
            : undefined,
        },
      );
    }

    // App Secrets are often runtime-only on publish, so rewrite the admin hash
    // here when SEED_ADMIN_PASSWORD is set. Only the admin email is touched.
    if (emailKey === SEED_ADMIN_EMAIL) {
      await syncAdminPasswordFromSecret();
    }

    const user = await prisma.user.findUnique({
      where: { email: emailKey },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isValidPassword = await verifyPassword(password, user.password);

    if (!isValidPassword) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await ensureJwtSecret();
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error logging in:", error);
    return NextResponse.json(
      { error: "Failed to login" },
      { status: 500 }
    );
  }
}
