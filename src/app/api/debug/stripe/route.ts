import { NextResponse } from "next/server";

export async function GET() {
  const hasSecret = !!process.env.STRIPE_SECRET_KEY;
  const hasPrice = !!process.env.STRIPE_PRICE_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || null;
  return NextResponse.json({
    ok: true,
    loadedFrom: ".env or .env.local",
    STRIPE_SECRET_KEY_present: hasSecret,
    STRIPE_PRICE_ID_present: hasPrice,
    NEXT_PUBLIC_APP_URL: appUrl,
  });
}
