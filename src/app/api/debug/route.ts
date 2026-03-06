import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    openai_key_exists: !!process.env.OPENAI_API_KEY,
    openai_key_length: process.env.OPENAI_API_KEY?.length || 0,
    n8n_webhook_url: process.env.N8N_GET_USER_DATA_URL,
    env_keys: Object.keys(process.env).filter(k => k.includes('OPENAI') || k.includes('N8N'))
  });
}
