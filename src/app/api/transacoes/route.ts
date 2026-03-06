import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || undefined; // INCOME | EXPENSE
  const categoryId = searchParams.get("categoryId") || undefined;
  const start = searchParams.get("start") ? new Date(String(searchParams.get("start"))) : undefined;
  const end = searchParams.get("end") ? new Date(String(searchParams.get("end"))) : undefined;

  const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const where: any = { userId: user.id };
  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;
  if (start || end) where.date = { gte: start, lte: end };

  const list = await prisma.transaction.findMany({
    where,
    orderBy: { date: "desc" },
    take: 100,
    include: { category: { select: { id: true, name: true } } },
  });
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const type = String(body?.type || "").toUpperCase();
  const amount = Number(body?.amount);
  const date = body?.date ? new Date(String(body.date)) : new Date();
  const categoryId = String(body?.categoryId || "");
  const note = body?.note ? String(body.note) : null;

  if ((type !== "INCOME" && type !== "EXPENSE") || !Number.isFinite(amount) || amount <= 0 || !categoryId) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  // Ensure category belongs to user and type matches
  const cat = await prisma.category.findFirst({ where: { id: categoryId, userId: user.id } });
  if (!cat) return NextResponse.json({ error: "Categoria inválida" }, { status: 400 });

  const created = await prisma.transaction.create({
    data: {
      userId: user.id,
      categoryId,
      type,
      amount,
      date,
      note: note || undefined,
    },
  });

  const n8nUrl = process.env.N8N_WEBHOOK_URL;
  const n8nSecret = process.env.N8N_WEBHOOK_SECRET;
  if (n8nUrl && n8nUrl.startsWith("http")) {
    try {
      await fetch(n8nUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(n8nSecret ? { "x-app-secret": n8nSecret } : {}),
        },
        body: JSON.stringify({
          type: "transaction.created",
          userId: user.id,
          data: created,
          sentAt: new Date().toISOString(),
        }),
        cache: "no-store",
      }).catch(() => {});
    } catch (_) {}
  }
  return NextResponse.json(created, { status: 201 });
}
