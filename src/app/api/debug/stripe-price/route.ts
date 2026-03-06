import { NextResponse } from "next/server";

export async function GET() {
  const secret = process.env.STRIPE_SECRET_KEY;
  const priceId = process.env.STRIPE_PRICE_ID;
  if (!secret || !priceId) {
    return NextResponse.json({ ok: false, error: "Missing env", STRIPE_SECRET_KEY_present: !!secret, STRIPE_PRICE_ID_present: !!priceId }, { status: 200 });
  }
  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(secret, { apiVersion: "2024-06-20" as any });
    const price = await stripe.prices.retrieve(priceId);
    return NextResponse.json({ ok: true, price: { id: price.id, active: price.active, currency: price.currency, type: price.type, recurring: price.recurring } });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? String(e) }, { status: 200 });
  }
}
