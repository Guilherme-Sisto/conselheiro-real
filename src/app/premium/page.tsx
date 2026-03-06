"use client";
import RicoHero from "@/components/RicoHero";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

export default function PremiumPage() {
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [success, setSuccess] = useState(false);
  const [canceled, setCanceled] = useState(false);
  const { data: session } = useSession();

  // Evitar hydration error
  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    setSuccess(params.get('success') === 'true');
    setCanceled(params.get('canceled') === 'true');
  }, []);

  const isPremium = !!session?.user && (session as any).user.isPremium === true;

  const onSubscribe = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/checkout', { method: 'POST' });
      if (!res.ok) throw new Error('Falha ao iniciar checkout');
      const data = await res.json();
      if (data?.url) window.location.href = data.url;
    } catch (e) {
      alert('Não foi possível iniciar o checkout agora. Verifique suas credenciais Stripe.');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="min-h-dvh bg-green-50">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-semibold text-green-800">Premium</h1>
        <p className="mt-1 text-stone-700">Chat com o Rico, conselhos personalizados e recursos avançados.</p>

        {(isPremium || (mounted && (success || canceled))) && (
          <div className={`mt-4 rounded-md border p-3 text-sm ${isPremium ? 'bg-green-50 border-green-200 text-green-800' : success ? 'bg-green-50 border-green-200 text-green-800' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
            {isPremium
              ? 'Você é Premium! Obrigado por apoiar o projeto.'
              : success
              ? 'Pagamento concluído! Seu acesso Premium será ativado em instantes.'
              : 'Checkout cancelado. Você pode tentar novamente quando quiser.'}
          </div>
        )}

        <div className="mt-4">
          <RicoHero variant="immersive" />
        </div>

        {!isPremium && (
          <div className="mt-6 flex items-center gap-3">
            <button onClick={onSubscribe} disabled={loading} className="rounded-md bg-green-700 px-4 py-2 text-white hover:bg-green-800 disabled:opacity-60">
              {loading ? 'Iniciando...' : 'Quero ser Premium'}
            </button>
            <span className="text-sm text-stone-600">R$ 39,90/mês • cancela quando quiser</span>
          </div>
        )}

        <div className="mt-6 rounded-lg border bg-white p-4 shadow-sm">
          <div className="text-stone-800 font-medium">Chat do Rico (em breve)</div>
          <div className="mt-2 grid gap-2">
            <div className="rounded-md border p-3 text-sm text-stone-700">Diga: "Como posso reduzir 10% dos meus gastos esta semana?"</div>
            <div className="rounded-md border p-3 text-sm text-stone-700">Pergunte: "Qual a melhor forma de organizar minhas categorias?"</div>
            <div className="rounded-md border p-3 text-sm text-stone-700">Explore: "Qual meta diária você sugere para eu manter o foco?"</div>
          </div>
        </div>
      </div>
    </div>
  );
}
