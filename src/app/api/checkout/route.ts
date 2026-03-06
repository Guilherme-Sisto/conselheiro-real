import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const priceId = process.env.STRIPE_PRICE_ID;
  const secret = process.env.STRIPE_SECRET_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!priceId || !secret) {
    return NextResponse.json({ error: "Stripe não configurado. Defina STRIPE_SECRET_KEY e STRIPE_PRICE_ID" }, { status: 501 });
  }

  try {
    // Dynamic import to avoid hard dependency if not installed yet
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(secret, { apiVersion: "2024-06-20" as any });

    // We let Stripe create a Customer implicitly; production: persist customer id on user
    const sessionCheckout = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/premium?success=true`,
      cancel_url: `${appUrl}/premium?canceled=true`,
      customer_email: session.user.email, // Preenche email automaticamente
      metadata: { email: session.user.email },
    });

    return NextResponse.json({ url: sessionCheckout.url });
  } catch (e: any) {
    return NextResponse.json({ error: "Falha ao iniciar checkout", details: e?.message ?? String(e) }, { status: 500 });
  }
}
