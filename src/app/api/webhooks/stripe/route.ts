import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!secret || !stripeKey) {
    return NextResponse.json({ error: "Stripe webhook não configurado" }, { status: 501 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  try {
    const rawBody = await req.text();
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" as any });
    const event = stripe.webhooks.constructEvent(rawBody, sig, secret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as any;
      const email: string | undefined = session?.customer_details?.email ?? session?.metadata?.email;
      const customerId: string | undefined = session?.customer as string | undefined;
      if (email) {
        await (prisma as any).user.updateMany({
          where: { email },
          data: { isPremium: true, stripeCustomerId: customerId ?? undefined },
        });
        const user = await (prisma as any).user.findUnique({ where: { email }, select: { id: true, email: true } });
        if (user) {
          const existing = await (prisma as any).apiKey.findFirst({ where: { userId: user.id }, select: { id: true } });
          let provisioned: { id: string; key: string; prefix: string } | null = null;
          if (!existing) {
            const prefix = "crk_" + crypto.randomBytes(8).toString("hex");
            const secretPart = crypto.randomBytes(24).toString("hex");
            const key = `${prefix}.${secretPart}`;
            const hashedKey = crypto.createHash("sha256").update(key).digest("hex");
            const created = await (prisma as any).apiKey.create({ data: { userId: user.id, hashedKey, scopes: "export:read" } });
            provisioned = { id: created.id, key, prefix };
          }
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
                  type: "user.premium.activated",
                  userId: user.id,
                  email: user.email,
                  apiKey: provisioned,
                  sentAt: new Date().toISOString(),
                }),
                cache: "no-store",
              }).catch(() => {});
            } catch (_) {}
          }
        }
      }
    }

    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as any;
      const customerId: string | undefined = sub?.customer as string | undefined;
      if (customerId) {
        await (prisma as any).user.updateMany({
          where: { stripeCustomerId: customerId },
          data: { isPremium: false, stripeSubscriptionId: null },
        });
      }
    }

    if (event.type === "customer.subscription.updated") {
      const sub = event.data.object as any;
      const customerId: string | undefined = sub?.customer as string | undefined;
      const status: string | undefined = sub?.status;
      if (customerId) {
        const active = status === "active" || status === "trialing";
        await (prisma as any).user.updateMany({
          where: { stripeCustomerId: customerId },
          data: { stripeSubscriptionId: sub?.id ?? null, isPremium: active },
        });
        if (active) {
          const user = await (prisma as any).user.findFirst({ where: { stripeCustomerId: customerId }, select: { id: true, email: true } });
          if (user) {
            const existing = await (prisma as any).apiKey.findFirst({ where: { userId: user.id }, select: { id: true } });
            let provisioned: { id: string; key: string; prefix: string } | null = null;
            if (!existing) {
              const prefix = "crk_" + crypto.randomBytes(8).toString("hex");
              const secretPart = crypto.randomBytes(24).toString("hex");
              const key = `${prefix}.${secretPart}`;
              const hashedKey = crypto.createHash("sha256").update(key).digest("hex");
              const created = await (prisma as any).apiKey.create({ data: { userId: user.id, hashedKey, scopes: "export:read" } });
              provisioned = { id: created.id, key, prefix };
            }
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
                    type: "user.premium.activated",
                    userId: user.id,
                    email: user.email,
                    apiKey: provisioned,
                    sentAt: new Date().toISOString(),
                  }),
                  cache: "no-store",
                }).catch(() => {});
              } catch (_) {}
            }
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (e: any) {
    return NextResponse.json({ error: "Webhook error", details: e?.message ?? String(e) }, { status: 400 });
  }
}
