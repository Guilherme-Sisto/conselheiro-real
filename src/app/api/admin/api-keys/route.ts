import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

function sha256Hex(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function generateApiKey() {
  const prefix = "crk_" + crypto.randomBytes(8).toString("hex");
  const secret = crypto.randomBytes(24).toString("hex");
  const key = `${prefix}.${secret}`;
  return { key, prefix };
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions as any);
  const isAdmin = (session as any)?.isAdmin === true;
  if (!isAdmin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const keys = await (prisma as any).apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, lastUsedAt: true, scopes: true, hashedKey: true },
  });

  const items = keys.map((k: any) => ({
    id: k.id,
    createdAt: k.createdAt,
    lastUsedAt: k.lastUsedAt,
    scopes: k.scopes ?? null,
    fingerprint: k.hashedKey.slice(0, 12),
  }));

  return NextResponse.json({ ok: true, items });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions as any);
  const isAdmin = (session as any)?.isAdmin === true;
  if (!isAdmin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const action = body?.action as string | undefined;
  const userId = body?.userId as string | undefined;
  const apiKeyId = body?.apiKeyId as string | undefined;
  const scopes = body?.scopes as string | undefined;

  if (!action) return NextResponse.json({ error: "action required" }, { status: 400 });

  if (action === "create") {
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });
    const { key, prefix } = generateApiKey();
    const hashedKey = sha256Hex(key);
    console.log("DEBUG: Creating API key - Key:", key);
    console.log("DEBUG: Creating API key - Hash:", hashedKey);
    const created = await (prisma as any).apiKey.create({ data: { userId, hashedKey, scopes: scopes ?? null } });
    console.log("DEBUG: Created API key:", created);
    return NextResponse.json({ ok: true, key, id: created.id, prefix });
  }

  if (action === "revoke") {
    if (!apiKeyId) return NextResponse.json({ error: "apiKeyId required" }, { status: 400 });
    await (prisma as any).apiKey.delete({ where: { id: apiKeyId } }).catch(() => {});
    return NextResponse.json({ ok: true });
  }

  if (action === "rotate") {
    if (!apiKeyId) return NextResponse.json({ error: "apiKeyId required" }, { status: 400 });
    const existing = await (prisma as any).apiKey.findUnique({ where: { id: apiKeyId }, select: { userId: true, scopes: true } });
    if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
    await (prisma as any).apiKey.delete({ where: { id: apiKeyId } }).catch(() => {});
    const { key, prefix } = generateApiKey();
    const hashedKey = sha256Hex(key);
    const created = await (prisma as any).apiKey.create({ data: { userId: existing.userId, hashedKey, scopes: existing.scopes } });
    return NextResponse.json({ ok: true, key, id: created.id, prefix });
  }

  if (action === "provisionAll") {
    const defaultScopes = scopes ?? "export:read";
    // Find all users and which users already have keys
    const users: Array<{ id: string }> = await (prisma as any).user.findMany({ select: { id: true } });
    const keys: Array<{ userId: string }> = await (prisma as any).apiKey.findMany({ select: { userId: true } });
    const haveKey = new Set(keys.map(k => k.userId));
    const toCreate = users.filter(u => !haveKey.has(u.id));

    const out: Array<{ userId: string; id: string; key: string; prefix: string }> = [];
    for (const u of toCreate) {
      const { key, prefix } = generateApiKey();
      const hashedKey = sha256Hex(key);
      const created = await (prisma as any).apiKey.create({ data: { userId: u.id, hashedKey, scopes: defaultScopes } });
      out.push({ userId: u.id, id: created.id, key, prefix });
    }

    return NextResponse.json({ ok: true, created: out.length, items: out });
  }

  return NextResponse.json({ error: "unsupported_action" }, { status: 400 });
}
