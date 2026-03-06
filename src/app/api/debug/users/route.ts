import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const users = await prisma.user.findMany({ select: { id: true, email: true, name: true, age: true, createdAt: true } });
  const tokens = await prisma.verificationToken.findMany({ take: 5 }).catch(() => []);
  return NextResponse.json({ users, tokensCount: tokens.length });
}
