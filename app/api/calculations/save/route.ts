import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/authOptions";
import { prisma } from '@/lib/db';
import { z } from "zod";
import { IMPORT_TYPE, SAVE_TYPES, saveDecision } from "@/lib/billing/limits";


const saveCalculationSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  type: z.enum(SAVE_TYPES),
  data: z.object({}).passthrough(), // Allow any object structure
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, type, data } = saveCalculationSchema.parse(body);
    const json = JSON.stringify(data);

    // Plan rules live in lib/billing/limits.ts (FREE or inactive cannot save; Premium 10, Professional 999).
    const existingCount = await prisma.savedCalculation.count({
      where: { userId: session.user.id, type: { not: IMPORT_TYPE } },
    });
    // The plan is read from the database, not the sign-in token, so an upgrade or cancellation applies at once.
    const account = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { subscriptionTier: true, subscriptionStatus: true },
    });
    if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const decision = saveDecision({
      tier: account.subscriptionTier,
      status: account.subscriptionStatus,
      existingCount,
      dataChars: json.length,
    });
    if (!decision.ok) {
      return NextResponse.json({ error: decision.error }, { status: decision.status });
    }

    // Save calculation
    const calculation = await prisma.savedCalculation.create({
      data: {
        userId: session.user.id,
        name,
        type,
        data: json,
      },
    });

    return NextResponse.json({
      id: calculation.id,
      name: calculation.name,
      type: calculation.type,
      createdAt: calculation.createdAt,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error("Save calculation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const calculations = await prisma.savedCalculation.findMany({
      where: { userId: session.user.id, type: { not: IMPORT_TYPE } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        type: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ calculations });
  } catch (error) {
    console.error("Get calculations error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
