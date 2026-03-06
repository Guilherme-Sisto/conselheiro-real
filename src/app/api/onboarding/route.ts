import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const name = (body?.name ?? "").toString().trim();
  const ageNum = Number(body?.age);
  if (!name || !Number.isFinite(ageNum) || ageNum <= 0) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  await prisma.user.upsert({
    where: { email: session.user.email },
    update: { name, age: ageNum },
    create: { email: session.user.email, name, age: ageNum },
  });
  return NextResponse.json({ ok: true });
}
