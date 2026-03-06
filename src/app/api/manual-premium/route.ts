import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    
    if (!email) {
      return NextResponse.json({ error: "Email é obrigatório" }, { status: 400 });
    }

    // Ativar Premium manualmente
    const result = await prisma.user.updateMany({
      where: { email },
      data: { isPremium: true }
    });

    if (result.count === 0) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    return NextResponse.json({ 
      success: true, 
      message: "Premium ativado manualmente!",
      updated: result.count 
    });

  } catch (error) {
    console.error("Erro manual premium:", error);
    return NextResponse.json({ 
      error: "Erro ao ativar Premium", 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}
