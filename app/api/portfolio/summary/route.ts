/**
 * GET /api/portfolio/summary?year=YYYY
 *
 * Summary for the signed-in user's own imported transactions only (userId comes from the session, never from the
 * request). Reads the SavedCalculation rows the import route writes; no schema change.
 */
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { PrismaClient } from '@prisma/client';
import {
  PORTFOLIO_IMPORT_TYPE,
  buildPortfolioSummary,
  parseStoredImport,
} from '@/lib/portfolio/summary';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Same rule as the import route: the portfolio is a Professional feature.
    if (session.user.subscriptionTier !== 'PROFESSIONAL' || session.user.subscriptionStatus !== 'active') {
      return NextResponse.json({ error: 'Professional subscription required' }, { status: 403 });
    }

    const raw = new URL(request.url).searchParams.get('year');
    const year = raw === null ? new Date().getFullYear() : Number(raw);
    if (!Number.isInteger(year) || year < 2012 || year > 2100) {
      return NextResponse.json({ error: 'Invalid year' }, { status: 400 });
    }

    const rows = await prisma.savedCalculation.findMany({
      where: { userId: session.user.id, type: PORTFOLIO_IMPORT_TYPE },
      orderBy: { createdAt: 'asc' },
      select: { data: true },
    });
    const imports = rows.flatMap((r) => {
      const parsed = parseStoredImport(r.data);
      return parsed ? [parsed] : [];
    });

    return NextResponse.json(buildPortfolioSummary(imports, year), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Portfolio summary error:', error);
    return NextResponse.json({ error: 'Failed to calculate portfolio summary' }, { status: 500 });
  }
}
