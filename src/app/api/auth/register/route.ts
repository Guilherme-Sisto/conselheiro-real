import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const RegisterSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(200),
  age: z.number().int().positive().nullable().optional(),
  password: z
    .string()
    .min(8)
    .refine((v) => /[A-Za-z]/.test(v), { message: "Senha deve conter pelo menos 1 letra" })
    .refine((v) => /\d/.test(v), { message: "Senha deve conter pelo menos 1 número" })
    .refine((v) => /[^A-Za-z0-9]/.test(v), { message: "Senha deve conter pelo menos 1 caractere especial" }),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = RegisterSchema.safeParse(body);

  if (!parsed.success) {
    const msg = parsed.error.issues?.[0]?.message || "Dados inválidos";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();

  const existing = await (prisma as any).user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return NextResponse.json({ error: "Este e-mail já está cadastrado." }, { status: 409 });
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 10);

  await (prisma as any).user.create({
    data: {
      email,
      name: parsed.data.fullName.trim(),
      age: parsed.data.age ?? null,
      hashedPassword,
      plan: "BASIC",
      isPremium: false,
      isAdmin: false,
    },
  });

  return NextResponse.json({ ok: true });
}
