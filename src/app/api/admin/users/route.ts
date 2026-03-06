import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const me = await (prisma as any).user.findUnique({ where: { email: session.user.email }, select: { id: true, isAdmin: true } });
  if (!me?.isAdmin) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { me };
}

export async function GET() {
  const gate = await requireAdmin();
  if ('error' in gate) return gate.error;

  const users = await (prisma as any).user.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, email: true, name: true, isPremium: true, createdAt: true }
  });

  // naive usage metrics (counts) — real storage sizing can be added later
  const ids = (users as Array<{ id: string }>).map((u) => u.id);
  const [txCounts, catCounts] = await Promise.all([
    prisma.transaction.groupBy({ by: ['userId'], _count: { _all: true }, where: { userId: { in: ids } } }),
    prisma.category.groupBy({ by: ['userId'], _count: { _all: true }, where: { userId: { in: ids } } }),
  ]);
  const txMap = Object.fromEntries(txCounts.map(x => [x.userId, x._count._all]));
  const catMap = Object.fromEntries(catCounts.map(x => [x.userId, x._count._all]));

  const data = (users as Array<{ id: string; email: string; name: string | null; isPremium: boolean; createdAt: Date | string }>).map((u) => ({
    ...u,
    transactions: txMap[u.id] ?? 0,
    categories: catMap[u.id] ?? 0,
  }));

  return NextResponse.json({ users: data });
}

export async function POST(req: Request) {
  const gate = await requireAdmin();
  if ('error' in gate) return gate.error;

  const body = await req.json();
  const action = String(body?.action || '');
  if (action === 'togglePremium') {
    const userId = String(body?.userId || '');
    const user = await (prisma as any).user.findUnique({ where: { id: userId }, select: { isPremium: true } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    await (prisma as any).user.update({ where: { id: userId }, data: { isPremium: !user.isPremium } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
