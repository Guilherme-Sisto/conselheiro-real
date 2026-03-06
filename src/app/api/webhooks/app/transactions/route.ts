import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const secret = process.env.N8N_APP_WEBHOOK_SECRET || "";
  const provided = req.headers.get("x-app-secret") || req.headers.get("X-App-Secret") || "";
  if (!secret || !provided || secret !== provided) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    // For now we just acknowledge and let n8n process the payload
    // Expected basic shape: { type: "transaction.created|updated|deleted", userId, data }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 400 });
  }
}
