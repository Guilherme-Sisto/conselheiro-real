import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-API-Key, x-api-key',
    },
  });
}

function sha256Hex(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

async function authenticate(req: Request) {
  const key = req.headers.get("x-api-key") || req.headers.get("X-API-Key") || "";
  console.log("DEBUG: Received key:", key);
  if (!key) return null;
  const hashed = sha256Hex(key);
  console.log("DEBUG: Hashed key:", hashed);
  const apiKey = await (prisma as any).apiKey.findFirst({ where: { hashedKey: hashed }, select: { id: true, userId: true } });
  console.log("DEBUG: Found API key:", apiKey);
  if (!apiKey) return null;
  // touch lastUsedAt
  await (prisma as any).apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return apiKey.userId as string;
}

export async function GET(req: Request) {
  try {
    console.log("DEBUG: Starting GET request");
    const userId = await authenticate(req);
    console.log("DEBUG: Authenticated userId:", userId);
    if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    console.log("DEBUG: Parsing URL");
    const url = new URL(req.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const type = url.searchParams.get("type"); // INCOME | EXPENSE | null
    const categoryId = url.searchParams.get("categoryId");
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 200);
    const cursor = url.searchParams.get("cursor");
    
    console.log("DEBUG: Parsed params:", { from, to, type, categoryId, limit, cursor });

    console.log("DEBUG: Building query");
    const where: any = { userId };
    console.log("DEBUG: Initial where:", where);
    
    if (type === "INCOME" || type === "EXPENSE") {
      where.type = type;
      console.log("DEBUG: Added type filter:", where);
    }
    if (categoryId) {
      where.categoryId = categoryId;
      console.log("DEBUG: Added categoryId filter:", where);
    }
    if (from || to) {
      where.date = {};
      if (from) {
        where.date.gte = new Date(from);
        console.log("DEBUG: Added from date:", where);
      }
      if (to) {
        where.date.lte = new Date(to);
        console.log("DEBUG: Added to date:", where);
      }
    }

    console.log("DEBUG: Final where clause:", where);
    console.log("DEBUG: Building query options");
    console.log("DEBUG: Server now listening on 0.0.0.0:3000 - accepting external connections");

    const queryOptions: any = {
      where,
      orderBy: { date: "desc" },
      take: limit + 1,
      select: {
        id: true,
        type: true,
        amount: true,
        date: true,
        note: true,
        categoryId: true,
        category: { select: { name: true } }
      },
    };

    if (cursor) queryOptions.skip = 1, queryOptions.cursor = { id: cursor };

    const rows = await (prisma as any).transaction.findMany(queryOptions);
    let nextCursor: string | null = null;
    if (rows.length > limit) {
      const last = rows.pop();
      nextCursor = last?.id || null;
    }

    const items = rows.map((r: any) => ({
      id: r.id,
      type: r.type,
      amount: r.amount?.toString?.() ?? String(r.amount),
      date: r.date,
      note: r.note ?? null,
      categoryId: r.categoryId,
      categoryName: r.category?.name ?? null,
    }));

    return NextResponse.json({ ok: true, items, nextCursor }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (e: any) {
    console.error("DEBUG: Full error:", e);
    console.error("DEBUG: Error stack:", e.stack);
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 500 });
  }
}
