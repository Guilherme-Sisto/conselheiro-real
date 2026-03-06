import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/format";
import RicoHero from "@/components/RicoHero";
import Streak from "@/components/Streak";
import SetLocalUser from "@/components/SetLocalUser";
import Badges from "@/components/Badges";
import MicroChallenges from "@/components/MicroChallenges";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, name: true, age: true, isPremium: true },
  });
  // Se autenticado mas ainda não existe registro do usuário no banco,
  // enviar para o onboarding para completar o cadastro inicial.
  if (!user) redirect("/onboarding");
  if (!user.name || !user.age) redirect("/onboarding");

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  // KPIs do mês
  const [sumIncome, sumExpense] = await Promise.all([
    prisma.transaction.aggregate({
      where: { userId: user.id, type: "INCOME", date: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: user.id, type: "EXPENSE", date: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
  ]);
  const totalIncome = Number(sumIncome._sum.amount ?? 0);
  const totalExpense = Number(sumExpense._sum.amount ?? 0);
  const balance = totalIncome - totalExpense;

  const top = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { userId: user.id, type: "EXPENSE", date: { gte: start, lte: end } },
    _sum: { amount: true },
    orderBy: { _sum: { amount: "desc" } },
    take: 4,
  });
  const categories = await prisma.category.findMany({
    where: { id: { in: top.map((t) => t.categoryId) } },
    select: { id: true, name: true },
  });
  const labels = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const recent = await prisma.transaction.findMany({
    where: { userId: user.id },
    orderBy: { date: "desc" },
    take: 5,
    include: { category: { select: { name: true } } },
  });

  // Dados para gráfico donut simples (despesas por categoria)
  const donutData = top.map((t) => ({
    label: labels[t.categoryId] ?? "Categoria",
    value: Number(t._sum.amount ?? 0),
  }));
  const donutTotal = donutData.reduce((s, d) => s + d.value, 0);
  const donutColors = [
    "#16a34a", // green-600
    "#22c55e", // green-500
    "#84cc16", // lime-500
    "#65a30d", // lime-600
  ];

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-green-800">Olá, {user.name}</h1>
            <p className="text-stone-700">Resumo do mês</p>
          </div>
          {user.isPremium ? (
            <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Premium ativo</span>
          ) : null}
        </div>

        {/* Hero destacado e coluna lateral compacta (Rico > metade da tela) */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="lg:col-span-3">
            {/* Seta userId no localStorage para sincronizar Streak em páginas client */}
            <SetLocalUser userId={user.id} />
            <RicoHero variant="immersive" align="right" />
            {/* Preenche o espaço abaixo do Rico com dois mini KPIs para manter simetria */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 shadow-sm">
                <div className="text-stone-600 text-sm">Receitas (mês)</div>
                <div className="mt-1 text-xl font-bold text-green-700">{formatCurrency(totalIncome)}</div>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 shadow-sm">
                <div className="text-stone-600 text-sm">Despesas (mês)</div>
                <div className="mt-1 text-xl font-bold text-red-700">{formatCurrency(totalExpense)}</div>
              </div>
            </div>
            {/* Top despesas 2x2 logo abaixo para reforçar simetria */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {top.map((t) => (
                <div key={t.categoryId} className="rounded-lg border bg-white p-3 shadow-sm">
                  <div className="text-stone-600 text-sm">{labels[t.categoryId] ?? "Categoria"}</div>
                  <div className="mt-1 text-xl font-bold text-stone-900">{formatCurrency(Number(t._sum.amount ?? 0))}</div>
                </div>
              ))}
              {top.length === 0 && (
                <div className="rounded-lg border bg-white p-6 text-stone-600">Sem despesas registradas neste mês.</div>
              )}
            </div>
          </div>
          <div className="lg:col-span-1 space-y-3 text-sm">
            <div className="p-0">
              <Streak userId={user.id} />
            </div>
            <div className="p-0">
              <Badges userId={user.id} />
            </div>
            <div className="p-0">
              <MicroChallenges userId={user.id} />
            </div>
          </div>
        </div>

        {/* Saldo do mês em destaque */}
        <div className="mt-6 grid grid-cols-1 gap-4">
          <div className="rounded-lg border border-lime-200 bg-lime-50 p-4 shadow-sm">
            <div className="text-stone-600">Saldo do mês</div>
            <div className={`mt-1 text-2xl font-bold ${balance >= 0 ? "text-green-800" : "text-red-700"}`}>{formatCurrency(balance)}</div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Conselheiro / Upsell Premium como fala do Rico */}
          <div className="lg:col-span-2">
            <div className="flex items-start gap-4">
              <div className="flex-1 rounded-lg border border-stone-300 bg-green-50 px-3 py-2 text-sm text-stone-800 shadow-inner">
                <div className="font-medium">Leve seu controle ao próximo nível</div>
                <div className="mt-1">Aplique 50/30/20 com metas guiadas e conselhos do Rico em tempo real.</div>
                <a href="/premium" className="mt-3 inline-block rounded-md bg-green-600 px-3 py-1 text-white hover:bg-green-700">Fale com o Rico (Premium)</a>
              </div>
              <div className="shrink-0">
                <img src="/rico.png" alt="Rico" width={160} height={160} className="select-none object-contain" />
              </div>
            </div>
            {!user.isPremium && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                  <div className="text-stone-900 font-semibold">Conselhos do Rico</div>
                  <div className="mt-1 text-stone-700 text-sm">Receba orientação personalizada para economizar e investir melhor.</div>
                  <a href="/premium" className="mt-3 inline-block rounded-md bg-green-600 px-3 py-1 text-white hover:bg-green-700 text-sm">Conhecer o Premium</a>
                </div>
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                  <div className="text-stone-900 font-semibold">Metas e insights</div>
                  <div className="mt-1 text-stone-700 text-sm">Metas semanais avançadas e insights de gastos em tempo real.</div>
                  <a href="/premium" className="mt-3 inline-block rounded-md bg-green-600 px-3 py-1 text-white hover:bg-green-700 text-sm">Assinar por R$ 39,90/mês</a>
                </div>
              </div>
            )}
            {/* Donut compacto sob o balão do Rico */}
            <div className="mt-4 rounded-lg border bg-white p-3 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-stone-700 text-sm font-medium">Despesas por categoria (mês)</div>
                {donutTotal > 0 && (
                  <div className="text-xs text-stone-600">Total: {formatCurrency(donutTotal)}</div>
                )}
              </div>
              {donutTotal > 0 ? (
                <div className="flex items-center gap-4">
                  <svg width="120" height="120" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="44" fill="#ecfdf5" />
                    {(() => {
                      const C = 2 * Math.PI * 44;
                      let offset = 0;
                      return donutData.map((d, i) => {
                        const frac = d.value / donutTotal;
                        const dash = frac * C;
                        const el = (
                          <circle
                            key={i}
                            cx="60"
                            cy="60"
                            r="44"
                            fill="transparent"
                            stroke={donutColors[i % donutColors.length]}
                            strokeWidth="16"
                            strokeDasharray={`${dash} ${C - dash}`}
                            strokeDashoffset={-offset}
                            strokeLinecap="butt"
                            transform="rotate(-90 60 60)"
                          />
                        );
                        offset += dash;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className="grid w-full grid-cols-1 gap-1 sm:grid-cols-2">
                    {donutData.map((d, i) => (
                      <div key={i} className="flex items-center justify-between rounded-md border px-2 py-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: donutColors[i % donutColors.length] }} />
                          <span className="text-xs text-stone-700">{d.label}</span>
                        </div>
                        <div className="text-xs font-medium text-stone-900">{formatCurrency(d.value)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-stone-600 text-sm">Sem dados suficientes para o gráfico.</div>
              )}
            </div>
          </div>

          {/* Recentes */}
          <div className="rounded-lg border bg-white p-4 shadow-sm">
            <div className="text-stone-700 font-medium">Últimas transações</div>
            <div className="mt-3 divide-y">
              {recent.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="text-sm text-stone-800">{tx.category?.name ?? "Categoria"}</div>
                    <div className="text-xs text-stone-500">{formatDate(tx.date)} {tx.note ? `• ${tx.note}` : ""}</div>
                  </div>
                  <div className={tx.type === "INCOME" ? "text-green-700 font-semibold" : "text-red-700 font-semibold"}>
                    {tx.type === "INCOME" ? "+" : "-"} {formatCurrency(Number(tx.amount))}
                  </div>
                </div>
              ))}
              {recent.length === 0 && (
                <div className="py-6 text-center text-stone-600">Sem transações recentes.</div>
              )}
            </div>
          </div>
        </div>

        {/* Donut de despesas por categoria (versão grande) - oculto, usamos o compacto acima */}
        <div className="mt-8 rounded-lg border bg-white p-6 shadow-sm hidden">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-stone-700 font-medium">Despesas por categoria (mês)</div>
            {donutTotal > 0 && (
              <div className="text-sm text-stone-600">Total: {formatCurrency(donutTotal)}</div>
            )}
          </div>
          {donutTotal > 0 ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <svg width="160" height="160" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="44" fill="#ecfdf5" />
                {(() => {
                  const C = 2 * Math.PI * 44;
                  let offset = 0;
                  return donutData.map((d, i) => {
                    const frac = d.value / donutTotal;
                    const dash = frac * C;
                    const el = (
                      <circle
                        key={i}
                        cx="60"
                        cy="60"
                        r="44"
                        fill="transparent"
                        stroke={donutColors[i % donutColors.length]}
                        strokeWidth="16"
                        strokeDasharray={`${dash} ${C - dash}`}
                        strokeDashoffset={-offset}
                        strokeLinecap="butt"
                        transform="rotate(-90 60 60)"
                      />
                    );
                    offset += dash;
                    return el;
                  });
                })()}
              </svg>
              <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {donutData.map((d, i) => (
                  <div key={i} className="flex items-center justify-between rounded-md border px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: donutColors[i % donutColors.length] }} />
                      <span className="text-sm text-stone-700">{d.label}</span>
                    </div>
                    <div className="text-sm font-medium text-stone-900">{formatCurrency(d.value)}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-stone-600">Sem dados suficientes para o gráfico.</div>
          )}
        </div>
      </div>
      {/* Botões flutuantes */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-2">
        {!user.isPremium && (
          <a
            href="/premium"
            className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 px-5 text-white shadow-lg hover:from-yellow-500 hover:to-orange-600 font-semibold"
            aria-label="Tornar-se Premium"
          >
            🚀 Tornar-se Premium
          </a>
        )}
        <a
          href="/transacoes"
          className="inline-flex h-12 items-center justify-center rounded-full bg-green-600 px-5 text-white shadow-lg hover:bg-green-700"
          aria-label="Nova transação"
        >
          + Nova transação
        </a>
      </div>
    </div>
  );
}
