"use client";
import { useEffect, useMemo, useState } from "react";

export default function CategoriasPage() {
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [list, setList] = useState<any[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const themed = useMemo(() => ({
    bg: type === "INCOME" ? "bg-green-50" : "bg-red-50",
    border: type === "INCOME" ? "border-green-300" : "border-red-300",
    button: type === "INCOME" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700",
    label: type === "INCOME" ? "text-green-800" : "text-red-800",
  }), [type]);

  const load = async () => {
    setListLoading(true);
    const res = await fetch(`/api/categorias?type=${type}`);
    if (res.ok) setList(await res.json());
    setListLoading(false);
  };

  useEffect(() => { load(); }, [type]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/categorias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type }),
      });
      if (!res.ok) throw new Error("Não foi possível criar");
      setName("");
      await load();
      setSuccess("Categoria criada!");
      setTimeout(() => setSuccess(null), 2500);
    } catch (err: any) {
      setError(err.message || "Erro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-green-50">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-semibold text-green-800">Categorias</h1>
        <div className="mt-4 flex items-center gap-2">
          <button onClick={() => setType("INCOME")} className={`rounded-md px-3 py-1 ${type==='INCOME' ? 'bg-green-600 text-white' : 'bg-white border text-stone-700'}`}>Receitas</button>
          <button onClick={() => setType("EXPENSE")} className={`rounded-md px-3 py-1 ${type==='EXPENSE' ? 'bg-red-600 text-white' : 'bg-white border text-stone-700'}`}>Despesas</button>
        </div>

        <form onSubmit={onCreate} className={`mt-6 rounded-lg border p-4 shadow-sm ${themed.bg} ${themed.border}`}>
          <label className={`block text-sm font-medium ${themed.label}`}>Nova categoria de {type === 'INCOME' ? 'Receita' : 'Despesa'}</label>
          <div className="mt-2 flex gap-2">
            <input value={name} onChange={(e)=>setName(e.target.value)} required placeholder="Ex.: Salário / Mercado" className="w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"/>
            <button disabled={loading} className={`rounded-md px-4 py-2 text-white ${themed.button}`}>{loading ? 'Salvando...' : 'Salvar'}</button>
          </div>
          {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
        </form>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {listLoading && (
            <>
              <div className="rounded-lg border bg-white p-4 shadow-sm animate-pulse">
                <div className="h-4 w-40 rounded bg-stone-200" />
              </div>
              <div className="rounded-lg border bg-white p-4 shadow-sm animate-pulse">
                <div className="h-4 w-28 rounded bg-stone-200" />
              </div>
            </>
          )}
          {!listLoading && list.map((c)=> (
            <div key={c.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="text-stone-700">{c.name}</div>
            </div>
          ))}
          {!listLoading && list.length === 0 && (
            <div className="rounded-lg border bg-white p-4 text-stone-600">Nenhuma categoria cadastrada.</div>
          )}
        </div>
      </div>
      {success && (
        <div className="fixed right-4 top-4 z-50 rounded-md border border-green-200 bg-white px-4 py-2 text-green-700 shadow-md">
          {success}
        </div>
      )}
    </div>
  );
}
