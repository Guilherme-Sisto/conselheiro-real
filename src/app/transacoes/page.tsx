"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { formatCurrency, formatDate } from "@/lib/format";

type TxType = "INCOME" | "EXPENSE";

type Category = { id: string; name: string };

type Tx = {
  id: string;
  amount: number;
  date: string;
  type: TxType;
  note?: string | null;
  category: Category;
};

export default function TransacoesPage() {
  const [mode, setMode] = useState<TxType>("INCOME");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string>("");
  const [categoryQuery, setCategoryQuery] = useState<string>("");
  const [categoryOpen, setCategoryOpen] = useState<boolean>(false);
  const categoryBoxRef = useRef<HTMLDivElement | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [coinPop, setCoinPop] = useState<boolean>(false);
  const [ricoMsg, setRicoMsg] = useState<string | null>(null);
  const [ricoShow, setRicoShow] = useState<boolean>(false);

  const [list, setList] = useState<Tx[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [filterType, setFilterType] = useState<TxType | "ALL">("ALL");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterStart, setFilterStart] = useState<string>("");
  const [filterEnd, setFilterEnd] = useState<string>("");
  const [exportOpen, setExportOpen] = useState<boolean>(false);

  const themed = useMemo(() => ({
    bg: mode === "INCOME" ? "bg-green-50" : "bg-red-50",
    border: mode === "INCOME" ? "border-green-300" : "border-red-300",
    button: mode === "INCOME" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700",
    label: mode === "INCOME" ? "text-green-800" : "text-red-800",
  }), [mode]);

  const loadCategories = async () => {
    const res = await fetch(`/api/categorias?type=${mode}`);
    if (res.ok) {
      const data = await res.json();
      setCategories(data);
      // reset selection and query when switching mode
      setCategoryId("");
      setCategoryQuery("");
      setCategoryOpen(false);
    }
  };

  function exportToCSV(rows: Tx[]) {
    const header = ["Data","Tipo","Categoria","Valor","Observação"];
    const esc = (s: any) => {
      if (s === null || s === undefined) return "";
      const str = String(s).replace(/\r?\n/g, " ");
      return /[",;]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
    };
    const lines = [header.join(";")].concat(rows.map(r => [
      formatDate(r.date),
      r.type === 'INCOME' ? 'Entrada' : 'Saída',
      r.category?.name ?? '',
      String(r.amount).replace('.', ','),
      r.note ?? ''
    ].map(esc).join(";")));
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transacoes_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function exportToPDF(rows: Tx[]) {
    const w = window.open("", "_blank");
    if (!w) return;
    const style = `
      body{font-family: ui-sans-serif, system-ui, -apple-system; padding:16px;}
      h1{font-size:18px;margin:0 0 12px 0}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
      th{background:#f3f4f6}
    `;
    const rowsHtml = rows.map(r => `
      <tr>
        <td>${formatDate(r.date)}</td>
        <td>${r.type === 'INCOME' ? 'Entrada' : 'Saída'}</td>
        <td>${r.category?.name ?? ''}</td>
        <td>${formatCurrency(Number(r.amount))}</td>
        <td>${(r.note ?? '').replace(/[<>]/g,'')}</td>
      </tr>
    `).join("");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Relatório</title><style>${style}</style></head><body>
      <h1>Relatório de Transações</h1>
      <table>
        <thead><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Valor</th><th>Observação</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  }

  const loadList = async () => {
    setListLoading(true);
    const params = new URLSearchParams();
    if (filterType !== "ALL") params.set("type", filterType);
    if (filterCategory) params.set("categoryId", filterCategory);
    if (filterStart) params.set("start", filterStart);
    if (filterEnd) params.set("end", filterEnd);
    const res = await fetch(`/api/transacoes?${params.toString()}`);
    if (res.ok) setList(await res.json());
    setListLoading(false);
  };

  useEffect(() => { loadCategories(); }, [mode]);
  useEffect(() => { loadList(); }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!categoryBoxRef.current) return;
      if (!categoryBoxRef.current.contains(e.target as Node)) {
        setCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // capture amount before we clear state to avoid XP=0 bugs
      const amtNum = Number((amount || "0").replace('.', '').replace(',', '.')) || 0;
      const res = await fetch("/api/transacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          amount: amtNum,
          date,
          categoryId,
          note: note || undefined,
        }),
      });
      if (!res.ok) throw new Error("Não foi possível registrar");
      setAmount("");
      setNote("");
      await loadList();
      setSuccess("Transação salva com sucesso!");
      // Atualiza streak local
      try {
        const userKey = localStorage.getItem("cr:user:id") || "default";
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");
        const todayISO = `${year}-${month}-${day}`;
        const last = localStorage.getItem(`cr:lastAction:${userKey}`);
        const streakRaw = Number(localStorage.getItem(`cr:streak:${userKey}`) || 0);
        const isYesterday = (() => {
          const y = new Date(today);
          y.setDate(today.getDate() - 1);
          const yISO = `${y.getFullYear()}-${String(y.getMonth()+1).padStart(2,'0')}-${String(y.getDate()).padStart(2,'0')}`;
          return yISO === last;
        })();
        let next = 1;
        if (last === todayISO) {
          next = Math.max(1, streakRaw);
        } else if (isYesterday) {
          next = Math.max(1, streakRaw + 1);
        } else {
          next = 1;
        }
        localStorage.setItem(`cr:streak:${userKey}`, String(next));
        localStorage.setItem(`cr:lastAction:${userKey}`, todayISO);
        // Atualiza micro-desafio semanal (contagem de registros na semana)
        const weekKey = (() => {
          const d = new Date();
          const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
          const dayNum = date.getUTCDay() || 7;
          date.setUTCDate(date.getUTCDate() + 4 - dayNum);
          const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
          const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
          const wk = String(weekNo).padStart(2, '0');
          return `${date.getUTCFullYear()}-W${wk}`;
        })();
        const chKey = `cr:challenge:${userKey}:${weekKey}:count`;
        const prev = Number(localStorage.getItem(chKey) || 0);
        localStorage.setItem(chKey, String((Number.isFinite(prev) ? prev : 0) + 1));
      } catch {}
      setTimeout(() => setSuccess(null), 2500);
      // Pop de moedas
      setCoinPop(true);
      setTimeout(() => setCoinPop(false), 1000);
      // Mensagem contextual do Rico
      try {
        const amt = amtNum;
        const catName = categories.find(c=>c.id===categoryId)?.name?.toLowerCase() || '';
        let msg = '';
        if (mode === 'INCOME') {
          if (amt >= 500) msg = `Excelente entrada! Que tal reservar 10% (${formatCurrency(amt*0.10)}) hoje para sua meta?`;
          else msg = `Boa! Registrar entradas mantém sua motivação alta. Pense em separar ${formatCurrency(Math.max(20, Math.round(amt*0.05)))} para a reserva.`;
        } else {
          if (/(mercado|superm|market)/.test(catName)) msg = `Olho no mercado! Experimente lista fechada e limite de ${formatCurrency(amt*0.9)} na próxima ida.`;
          else if (/(delivery|ifood|uber|lazer|bar|rest)/.test(catName)) msg = `Lazer é ótimo, mas combine um teto semanal. Que tal um desafio de 3 dias sem delivery?`;
          else if (amt >= 300) msg = `Gasto relevante detectado. A regra 50/30/20 pode ajudar a equilibrar este mês.`;
          else msg = `Bom registro! Pequenas saídas somam. Mantenha-se registrando para enxergar padrões.`;
        }
        // XP gain (apenas "boas" transações):
        // - Entradas: sempre contam
        // - Saídas: apenas categorias de investimento/poupança
        // Regra: 1 XP por R$10, mínimo 1, escalado por prestígio (1.25^prestige)
        try {
          let good = false;
          if (mode === 'INCOME') {
            good = true;
          } else {
            // heurística de categorias positivas
            const goodExpense = /(poup|invest|aplic|reserva|tesouro|acao|ações|fundo|cdb|lc|lci|lca|prev|previd|cripto)/i;
            good = goodExpense.test(catName);
          }
          if (good) {
            const prestige = Number(localStorage.getItem('cr:prog:prestige') || 0) || 0;
            const mult = Math.pow(1.25, prestige);
            const baseGain = Math.max(1, Math.floor(amt / 10));
            const gain = Math.max(1, Math.floor(baseGain * mult));
            const prevXp = Number(localStorage.getItem('cr:prog:xp') || 0) || 0;
            localStorage.setItem('cr:prog:xp', String(prevXp + gain));
            try { window.dispatchEvent(new Event('cr:prog:update' as any)); } catch {}
            if (gain > 0) msg = `${msg} ( +${gain} XP )`;
          }
        } catch {}
        setRicoMsg(msg);
        setRicoShow(true);
        setTimeout(()=> setRicoShow(false), 8500);
        setTimeout(()=> setRicoMsg(null), 9000);
      } catch {}
    } catch (err: any) {
      setError(err.message || "Erro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-green-50">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-semibold text-green-800">Transações</h1>

        <div className="mt-4 flex items-center gap-2">
          <button onClick={() => setMode("INCOME")} className={`rounded-md px-3 py-1 ${mode==='INCOME' ? 'bg-green-600 text-white' : 'bg-white border text-stone-700'}`}>Entrada</button>
          <button onClick={() => setMode("EXPENSE")} className={`rounded-md px-3 py-1 ${mode==='EXPENSE' ? 'bg-red-600 text-white' : 'bg-white border text-stone-700'}`}>Saída</button>
        </div>

        <form onSubmit={onSubmit} className={`mt-6 rounded-lg border p-4 shadow-sm ${themed.bg} ${themed.border}`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={`block text-sm font-medium ${themed.label}`}>Categoria</label>
              <div className="relative mt-1" ref={categoryBoxRef}>
                <input
                  value={(categories.find(c=>c.id===categoryId)?.name) || ""}
                  onChange={()=>{}}
                  onFocus={()=> setCategoryOpen(true)}
                  onClick={()=> setCategoryOpen(true)}
                  placeholder="Selecione uma categoria"
                  readOnly
                  required
                  className="w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400 cursor-pointer"
                />
                {categoryOpen && (
                  <div className="absolute z-20 mt-1 w-full rounded-md border bg-white shadow-lg">
                    <div className="p-2 border-b">
                      <input
                        autoFocus
                        value={categoryQuery}
                        onChange={(e)=>setCategoryQuery(e.target.value)}
                        placeholder="Pesquisar categoria..."
                        className="w-full rounded-md border px-2 py-1 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
                      />
                    </div>
                    <div className="max-h-56 overflow-auto py-1">
                      {categories
                        .filter(c => c.name.toLowerCase().includes(categoryQuery.toLowerCase()))
                        .map(c => (
                          <button
                            type="button"
                            key={c.id}
                            className={`flex w-full items-center justify-between px-3 py-2 text-left hover:bg-green-50 ${c.id===categoryId ? 'bg-green-100' : ''}`}
                            onClick={() => { setCategoryId(c.id); setCategoryOpen(false); setCategoryQuery(""); }}
                          >
                            <span className="text-sm text-stone-800">{c.name}</span>
                            {c.id===categoryId && <span className="text-xs text-green-700">Selecionado</span>}
                          </button>
                        ))}
                      {categories.filter(c => c.name.toLowerCase().includes(categoryQuery.toLowerCase())).length === 0 && (
                        <div className="px-3 py-2 text-sm text-stone-500">Nenhuma categoria encontrada</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className={`block text-sm font-medium ${themed.label}`}>Valor</label>
              <input value={amount} onChange={(e)=>setAmount(e.target.value)} onBlur={() => {
                if (!amount) return;
                const n = Number((amount || "0").replace(".", "").replace(",", "."));
                if (Number.isFinite(n)) {
                  const br = n.toFixed(2).replace(".", ",");
                  setAmount(br);
                }
              }} required placeholder="Ex.: 100,00" className="mt-1 w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"/>
            </div>
            <div>
              <label className={`block text-sm font-medium ${themed.label}`}>Data</label>
              <input type="date" value={date} onChange={(e)=>setDate(e.target.value)} required className="mt-1 w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black"/>
            </div>
            <div>
              <label className={`block text-sm font-medium ${themed.label}`}>Observação</label>
              <input value={note} onChange={(e)=>setNote(e.target.value)} placeholder="Opcional" className="mt-1 w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"/>
            </div>
          </div>
          {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
          <div className="mt-4">
            <button disabled={loading} className={`rounded-md px-4 py-2 text-white ${themed.button}`}>{loading ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </form>

        <div className="mt-8 rounded-lg border bg-white p-4 shadow-sm">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select value={filterType} onChange={(e)=>setFilterType(e.target.value as any)} className="rounded-md border px-3 py-2 bg-white text-black">
              <option value="ALL">Todos</option>
              <option value="INCOME">Entradas</option>
              <option value="EXPENSE">Saídas</option>
            </select>
            <select value={filterCategory} onChange={(e)=>setFilterCategory(e.target.value)} className="rounded-md border px-3 py-2 bg-white text-black">
              <option value="">Categoria</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="date" value={filterStart} onChange={(e)=>setFilterStart(e.target.value)} className="rounded-md border px-3 py-2 bg-white text-black"/>
            <input type="date" value={filterEnd} onChange={(e)=>setFilterEnd(e.target.value)} className="rounded-md border px-3 py-2 bg-white text-black"/>
            <div className="sm:col-span-4 mt-2 flex flex-wrap items-center gap-2">
              <button onClick={loadList} className="rounded-md bg-stone-800 px-3 py-2 text-white hover:bg-stone-900">Filtrar</button>
              <button onClick={()=>{ setFilterType("ALL"); setFilterCategory(""); setFilterStart(""); setFilterEnd(""); loadList(); }} className="rounded-md border px-3 py-2 bg-white text-stone-800 hover:bg-stone-50">Limpar</button>
              <div className="relative">
                <button type="button" onClick={()=>setExportOpen(v=>!v)} className="rounded-md border px-3 py-2 bg-white text-stone-800 hover:bg-green-50">Exportar ▾</button>
                {exportOpen && (
                  <div className="absolute z-20 mt-1 w-40 rounded-md border bg-white shadow">
                    <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-stone-100" onClick={()=>{ setExportOpen(false); exportToPDF(list); }}>PDF</button>
                    <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-stone-100" onClick={()=>{ setExportOpen(false); exportToCSV(list); }}>Excel (.csv)</button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="divide-y">
            {listLoading && (
              <>
                <div className="flex items-center justify-between py-3 animate-pulse">
                  <div className="h-4 w-40 rounded bg-stone-200" />
                  <div className="h-4 w-24 rounded bg-stone-200" />
                </div>
                <div className="flex items-center justify-between py-3 animate-pulse">
                  <div className="h-4 w-52 rounded bg-stone-200" />
                  <div className="h-4 w-20 rounded bg-stone-200" />
                </div>
                <div className="flex items-center justify-between py-3 animate-pulse">
                  <div className="h-4 w-32 rounded bg-stone-200" />
                  <div className="h-4 w-16 rounded bg-stone-200" />
                </div>
              </>
            )}
            {!listLoading && list.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="text-sm text-stone-700">{tx.category?.name ?? 'Categoria'}</div>
                  <div className="text-xs text-stone-500">{formatDate(tx.date)} {tx.note ? `• ${tx.note}` : ''}</div>
                </div>
                <div className={tx.type === 'INCOME' ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>
                  {tx.type === 'INCOME' ? '+' : '-'} {formatCurrency(Number(tx.amount))}
                </div>
              </div>
            ))}
            {!listLoading && list.length === 0 && <div className="py-6 text-center text-stone-600">Sem registros encontrados.</div>}
          </div>
        </div>
      </div>
      {success && (
        <div className="fixed right-4 top-4 z-50 rounded-md border border-green-200 bg-white px-4 py-2 text-green-700 shadow-md">
          {success}
        </div>
      )}
      {ricoMsg && (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2">
          <div className={`flex max-w-md items-center gap-3 rounded-xl border border-green-200 bg-white/95 px-3 py-3 text-sm text-stone-800 shadow-xl backdrop-blur transition-all duration-200 ease-out ${ricoShow ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
            <div className="relative h-12 w-12 shrink-0">
              <Image src="/rico.png" alt="Rico" fill sizes="48px" className="object-contain drop-shadow" />
            </div>
            <div className="flex-1">
              <div className="font-semibold text-green-800">Rico diz</div>
              <div className="mt-0.5 leading-relaxed">{ricoMsg}</div>
            </div>
            <button onClick={()=>{ setRicoShow(false); setTimeout(()=> setRicoMsg(null), 180); }} aria-label="Fechar" className="ml-1 rounded p-1 text-stone-500 hover:text-stone-700">
              ✕
            </button>
          </div>
        </div>
      )}
      {coinPop && (
        <div className="pointer-events-none fixed right-6 top-16 z-50">
          <div className="relative h-10 w-10">
            {Array.from({ length: 6 }).map((_, i) => (
              <span
                key={i}
                className={`absolute inline-block text-yellow-500 coin-pop coin-pop-${i}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="10" opacity="0.9" />
                </svg>
              </span>
            ))}
          </div>
        </div>
      )}
      <style jsx global>{`
        @keyframes popUp {
          0% { transform: translate(0, 6px) scale(0.6); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translate(var(--dx), var(--dy)) scale(1); opacity: 0; }
        }
        .coin-pop { animation: popUp 0.9s ease-out forwards; }
        .coin-pop-0 { --dx: -8px; --dy: -26px; }
        .coin-pop-1 { --dx: 6px; --dy: -28px; }
        .coin-pop-2 { --dx: -14px; --dy: -18px; }
        .coin-pop-3 { --dx: 12px; --dy: -22px; }
        .coin-pop-4 { --dx: -4px; --dy: -32px; }
        .coin-pop-5 { --dx: 10px; --dy: -34px; }
      `}</style>
    </div>
  );
}
