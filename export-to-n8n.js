const API_KEY = 'crk_da3fae4da087c169.04e0238a75683f1bb46cb51d0cb5c0bcd80e8653f3c7d395';
const N8N_WEBHOOK_URL = 'https://n8n.srvsystems.cloud/webhook-test/e4813dfb-87b6-46b1-8d7f-f3565b465043';

async function exportToN8N() {
  try {
    const BASE_URL = 'http://localhost:3000';
    const from = '2026-02-01T00:00:00.000-05:00';
    const to = '2026-02-10T12:03:12.295-05:00';
    const limit = 200;

    const allItems = [];
    let cursor = null;
    let page = 0;

    while (true) {
      const url = new URL('/api/export/transactions', BASE_URL);
      url.searchParams.set('from', from);
      url.searchParams.set('to', to);
      url.searchParams.set('limit', String(limit));
      if (cursor) url.searchParams.set('cursor', cursor);

      const response = await fetch(url.toString(), {
        headers: { 'X-API-Key': API_KEY },
      });

      if (!response.ok) {
        throw new Error(`Export API failed: ${response.status} ${response.statusText} :: ${await response.text()}`);
      }

      const data = await response.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      allItems.push(...items);

      page += 1;
      console.log(`Página ${page}: itens=${items.length}, total=${allItems.length}, nextCursor=${data?.nextCursor ?? null}`);

      if (!data?.nextCursor) break;
      cursor = data.nextCursor;

      if (page >= 200) {
        throw new Error('Safety stop: too many pages (>= 200). Check cursor loop.');
      }
    }

    const payload = {
      ok: true,
      items: allItems,
      nextCursor: null,
      count: allItems.length,
    };

    // Enviar para n8n via webhook (1 payload único)
    console.log("Enviando dados:", JSON.stringify(payload, null, 2));
    const n8nResponse = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    console.log('Dados enviados para n8n:', await n8nResponse.text());
  } catch (error) {
    console.error('Erro:', error);
  }
}

exportToN8N();
