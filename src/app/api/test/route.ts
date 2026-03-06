import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ 
    status: "ok", 
    message: "n8n connection test successful",
    timestamp: new Date().toISOString()
  });
}
