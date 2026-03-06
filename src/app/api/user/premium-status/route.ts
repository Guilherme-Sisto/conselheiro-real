import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isPremium: true }
    });

    return NextResponse.json({ 
      isPremium: user?.isPremium || false 
    });

  } catch (error) {
    console.error("Erro verificar premium:", error);
    return NextResponse.json({ 
      error: "Erro ao verificar status", 
      isPremium: false 
    }, { status: 500 });
  }
}
