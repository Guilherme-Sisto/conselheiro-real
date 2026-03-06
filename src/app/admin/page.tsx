"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  isPremium: boolean;
  transactions: number;
  categories: number;
};

export default function AdminPage() {
  const { data: session, status } = useSession();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/users');
      if (!res.ok) throw new Error('Falha ao carregar usuários');
      const data = await res.json();
      setUsers(data.users || []);
    } catch (e: any) {
      setError(e?.message ?? 'Erro inesperado');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onTogglePremium = useCallback(async (userId: string) => {
    try {
      const res = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'togglePremium', userId }) });
      if (!res.ok) throw new Error('Falha ao atualizar usuário');
      await load();
    } catch (e: any) {
      alert(e?.message ?? 'Erro inesperado');
    }
  }, [load]);

  const total = useMemo(() => users.length, [users]);

  const isAdmin = (session as any)?.isAdmin === true;

  if (status === "loading") {
    return (
      <div className="min-h-dvh bg-green-50">
        <div className="mx-auto max-w-5xl px-4 py-6">Carregando sessão...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-dvh bg-green-50">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <h1 className="text-2xl font-semibold text-green-800">Admin</h1>
          <div className="mt-4 rounded-md border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
            Acesso restrito. Você precisa ser administrador para ver esta página.
            <div className="mt-3">
              <Link href="/" className="rounded-md bg-stone-800 px-3 py-1 text-white hover:bg-stone-700">Voltar para início</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-green-50">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-semibold text-green-800">Admin</h1>
        <p className="mt-1 text-stone-700">Gestão de planos, preços e consumo por usuário.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <a href="#usuarios" className="rounded-lg border bg-white p-4 shadow-sm hover:bg-green-50 transition">
            <div className="text-sm text-stone-600">Usuários</div>
            <div className="mt-1 text-lg font-medium text-stone-900">{total} cadastrados</div>
            <p className="mt-2 text-xs text-stone-500">Gerencie Premium e acompanhe consumo.</p>
          </a>
          <a href="#planos" className="rounded-lg border bg-white p-4 shadow-sm hover:bg-green-50 transition">
            <div className="text-sm text-stone-600">Configurações</div>
            <div className="mt-1 text-lg font-medium text-stone-900">Planos e Preços</div>
            <p className="mt-2 text-xs text-stone-500">Editar valores, status e recursos por plano.</p>
          </a>
          <a href="#consumo" className="rounded-lg border bg-white p-4 shadow-sm hover:bg-green-50 transition">
            <div className="text-sm text-stone-600">Métricas</div>
            <div className="mt-1 text-lg font-medium text-stone-900">Consumo por Usuário</div>
            <p className="mt-2 text-xs text-stone-500">Volume de transações e categorias.</p>
          </a>
        </div>

        <div id="usuarios" className="mt-8 rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-stone-800">Usuários</h2>
            <button onClick={load} className="rounded-md border px-3 py-1 text-sm bg-white text-stone-800 hover:bg-stone-50">Recarregar</button>
          </div>
          {error && <div className="mt-3 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-800">{error}</div>}
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-stone-600">
                  <th className="px-2 py-1">Nome</th>
                  <th className="px-2 py-1">Email</th>
                  <th className="px-2 py-1">Premium</th>
                  <th className="px-2 py-1">Transações</th>
                  <th className="px-2 py-1">Categorias</th>
                  <th className="px-2 py-1"></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="px-2 py-2" colSpan={6}>Carregando...</td></tr>
                ) : users.length === 0 ? (
                  <tr><td className="px-2 py-2" colSpan={6}>Sem usuários</td></tr>
                ) : users.map(u => (
                  <tr key={u.id} className="border-t">
                    <td className="px-2 py-2 text-stone-800">{u.name || '-'}</td>
                    <td className="px-2 py-2 text-stone-700">{u.email}</td>
                    <td className="px-2 py-2">{u.isPremium ? <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">Premium</span> : <span className="rounded bg-stone-100 px-2 py-0.5 text-stone-700">Básico</span>}</td>
                    <td className="px-2 py-2">{u.transactions}</td>
                    <td className="px-2 py-2">{u.categories}</td>
                    <td className="px-2 py-2 text-right">
                      <button onClick={() => onTogglePremium(u.id)} className="rounded-md border px-3 py-1 text-xs bg-white text-stone-800 hover:bg-stone-50">Alternar Premium</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div id="planos" className="mt-6 rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="font-medium text-stone-800">Planos e Preços</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border p-3">
              <div className="text-stone-700">Plano Básico</div>
              <div className="text-2xl font-semibold text-stone-900">R$ 19,90</div>
              <div className="mt-1 text-xs text-stone-500">Recursos essenciais de controle financeiro.</div>
              <div className="mt-3 flex gap-2">
                <button className="rounded-md border px-3 py-1 text-sm">Editar</button>
                <button className="rounded-md bg-stone-900 px-3 py-1 text-sm text-white">Ativar/Desativar</button>
              </div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-stone-700">Plano Premium (Agente IA)</div>
              <div className="text-2xl font-semibold text-stone-900">R$ 39,90</div>
              <div className="mt-1 text-xs text-stone-500">Chat de conselhos, alertas inteligentes e relatórios.</div>
              <div className="mt-3 flex gap-2">
                <button className="rounded-md border px-3 py-1 text-sm">Editar</button>
                <button className="rounded-md bg-stone-900 px-3 py-1 text-sm text-white">Ativar/Desativar</button>
              </div>
            </div>
          </div>
        </div>

        <div id="consumo" className="mt-6 rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="font-medium text-stone-800">Consumo por Usuário</h2>
          <p className="text-sm text-stone-700">Métricas simples:</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-stone-700">
            <li>Total de transações e categorias</li>
            <li>Estimativa de armazenamento (aprox. pelos counts)</li>
            <li>Última atividade (próximo passo)</li>
          </ul>
          <p className="mt-2 text-xs text-stone-500">Agregações e filtros avançados serão adicionados.</p>
        </div>
      </div>
    </div>
  );
}
