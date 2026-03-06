import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || undefined; // INCOME or EXPENSE
  const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const where: any = { userId: user.id };
  if (type) where.type = type;
  const list = await prisma.category.findMany({ where, orderBy: { name: "asc" } });
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = (body?.name ?? "").toString().trim();
  const type = (body?.type ?? "").toString().toUpperCase();
  if (!name || (type !== "INCOME" && type !== "EXPENSE")) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  try {
    const created = await prisma.category.create({ data: { userId: user.id, name, type } });
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: "Não foi possível criar a categoria" }, { status: 400 });
  }
}
