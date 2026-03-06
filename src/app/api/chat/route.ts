import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

interface Transaction {
  id: string;
  amount: number;
  type: string;
  categoryName: string;
  description: string;
  date: string;
}

interface KPIs {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savingsRate: number;
  transactionCount: number;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ error: "user not found" }, { status: 404 });
    }

    const { message } = await req.json();

    // Buscar dados do usuário nos Data Stores do n8n
    const webhookUrl = process.env.N8N_GET_USER_DATA_URL || 'https://n8n.srvsystems.cloud/webhook/get-user-data';
    console.log('DEBUG - Webhook URL:', webhookUrl);
    console.log('DEBUG - Env vars:', Object.keys(process.env).filter(k => k.includes('N8N')));
    console.log('DEBUG - User ID:', user.id);
    
    if (!webhookUrl) {
      return NextResponse.json({ error: "Webhook URL não configurada" }, { status: 500 });
    }

    const [transactionsResponse, kpisResponse] = await Promise.all([
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, type: 'transactions' })
      }),
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, type: 'kpis' })
      })
    ]);

    console.log('DEBUG - Transactions status:', transactionsResponse.status);
    console.log('DEBUG - KPIs status:', kpisResponse.status);

    let transactions = { ok: false, data: [] as Transaction[] };
    let kpis = { ok: false, data: {} as KPIs };

    try {
      transactions = await transactionsResponse.json();
      kpis = await kpisResponse.json();
      console.log('DEBUG - Transactions response:', JSON.stringify(transactions, null, 2));
      console.log('DEBUG - KPIs response:', JSON.stringify(kpis, null, 2));
    } catch (error) {
      console.log('Erro ao parsear respostas do n8n:', error);
    }

    console.log('Transactions response:', transactions);
    console.log('KPIs response:', kpis);

    // Se não tiver dados do n8n, buscar direto do banco
    if (!transactions.ok || !transactions.data || transactions.data.length === 0) {
      console.log('N8n não retornou dados, buscando direto do banco...');
      try {
        const dbTransactions = await prisma.transaction.findMany({
          where: { userId: user.id },
          include: {
            category: true
          },
          orderBy: { date: 'desc' },
          take: 10
        });
        
        if (dbTransactions.length > 0) {
          console.log('Dados encontrados no banco:', dbTransactions.length, 'transações');
          transactions = {
            ok: true,
            data: dbTransactions.map(t => ({
              id: t.id,
              amount: Number(t.amount),
              type: t.type,
              categoryName: t.category?.name || 'Sem categoria',
              description: t.note || 'Sem descrição',
              date: t.date.toISOString().split('T')[0]
            }))
          };
        } else {
          console.log('Nenhuma transação encontrada no banco');
        }
      } catch (dbError) {
        console.log('Erro ao buscar do banco:', dbError);
      }
    }
    
    // Se ainda não tiver dados, usar mock
    if (!transactions.ok || !transactions.data || transactions.data.length === 0) {
      console.log('Usando dados mock de transações');
      transactions = {
        ok: true,
        data: [
          { id: '1', amount: 1000, type: 'INCOME', categoryName: 'Salário', description: 'Salário mensal', date: '2024-01-01' },
          { id: '2', amount: 500, type: 'EXPENSE', categoryName: 'Alimentação', description: 'Supermercado', date: '2024-01-02' },
          { id: '3', amount: 200, type: 'EXPENSE', categoryName: 'Transporte', description: 'Gasolina', date: '2024-01-03' },
          { id: '4', amount: 300, type: 'EXPENSE', categoryName: 'Lazer', description: 'Cinema', date: '2024-01-04' }
        ]
      };
    }

    if (!kpis.ok || !kpis.data) {
      console.log('Usando dados mock de KPIs');
      kpis = {
        ok: true,
        data: {
          totalIncome: 3000,
          totalExpense: 1500,
          balance: 1500,
          savingsRate: 50,
          transactionCount: 15
        }
      };
    }

    // TODO: Integrar com OpenAI/Anthropic
    let aiResponse;
    
    try {
      aiResponse = await analyzeFinances(message, transactions.data, kpis.data);
    } catch (error) {
      console.log('Erro na análise de finanças, usando resposta fallback:', error);
      aiResponse = `Olá! Sou o Rico, seu assistente financeiro. 

📊 **Resumo do seu mês:**
- Receitas: R$ ${kpis.data.totalIncome || 3000}
- Despesas: R$ ${kpis.data.totalExpense || 1500}
- Saldo: R$ ${kpis.data.balance || 1500}

💡 **Dica do Rico:** Continue assim! Sua taxa de economia está em ${kpis.data.savingsRate || 50}%!

Como posso ajudar você hoje?`;
    }

    return NextResponse.json({ 
      success: true,
      reply: aiResponse,
      userId: user.id
    });

  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}

async function analyzeFinances(message: string, transactions: Transaction[], kpis: KPIs) {
  console.log('DEBUG - analyzeFinances chamado');
  console.log('DEBUG - OPENAI_API_KEY existe?', !!process.env.OPENAI_API_KEY);
  console.log('DEBUG - Transactions:', transactions.length, 'items');
  console.log('DEBUG - KPIs:', kpis);
  
  // Se tiver API key da OpenAI, usa IA avançada
  if (process.env.OPENAI_API_KEY) {
    console.log('DEBUG - Tentando usar OpenAI...');
    try {
      const result = await analyzeWithOpenAI(message, transactions, kpis);
      console.log('DEBUG - OpenAI sucesso!');
      return result;
    } catch (error) {
      console.log('DEBUG - Erro OpenAI, usando regras:', error);
    }
  } else {
    console.log('DEBUG - Sem OpenAI API key, usando regras');
  }
  
  // Fallback para regras programadas
  console.log('DEBUG - Usando analyzeWithRules');
  const result = analyzeWithRules(message, transactions, kpis);
  console.log('DEBUG - Resultado das regras:', result.substring(0, 100) + '...');
  return result;
}

async function analyzeWithOpenAI(message: string, transactions: Transaction[], kpis: KPIs) {
  // Analisar padrões nas transações
  const expensesByCategory = transactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((acc, t) => {
      acc[t.categoryName] = (acc[t.categoryName] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const recentExpenses = transactions
    .filter(t => t.type === 'EXPENSE')
    .slice(0, 5);

  const patterns: string[] = [];
  
  // Detectar padrões de gastos repetidos
  Object.entries(expensesByCategory).forEach(([category, total]) => {
    const count = transactions.filter(t => t.type === 'EXPENSE' && t.categoryName === category).length;
    if (count >= 3) {
      patterns.push(`🔴 ${count} gastos com "${category}" totalizando R$ ${total.toFixed(2)}`);
    }
  });

  const context = `
Você é o Rico, um assistente financeiro pessoal inteligente e amigável.

DADOS COMPLETOS DO USUÁRIO:
- Saldo atual: R$ ${kpis.balance || 0}
- Total receitas: R$ ${kpis.totalIncome || 0}
- Total despesas: R$ ${kpis.totalExpense || 0}
- Taxa de economia: ${kpis.totalIncome ? ((kpis.totalIncome - kpis.totalExpense) / kpis.totalIncome * 100).toFixed(1) : 0}%

TRANSAÇÕES RECENTES (completo):
${transactions.map(t => `- ${t.type === 'INCOME' ? '💰' : '💸'} ${t.description || 'Sem descrição'} - ${t.categoryName} - R$ ${t.amount} - ${t.date}`).join('\n')}

ANÁLISE DE PADRÕES DETECTADOS:
${patterns.length > 0 ? patterns.join('\n') : '✅ Nenhum padrão de gastos repetidos detectado'}

RESUMO POR CATEGORIA:
${Object.entries(expensesByCategory).map(([cat, total]) => `- ${cat}: R$ ${total.toFixed(2)}`).join('\n')}

INSTRUÇÕES ESPECIAIS:
1. SEMPRE mostre a CATEGORIA completa das transações
2. DETECTE e COMENTE sobre padrões de gastos repetidos
3. Dê CONSELHOS PRÁTICOS baseados nos padrões encontrados
4. Use EMOJIS e formatação markdown
5. Seja CONVERSACIONAL mas OBJETIVO
6. Se encontrar 3+ gastos na mesma categoria, ALERTE o usuário
7. Sugira ALTERNATIVAS ou ECONOMIAS quando apropriado

Exemplo: Se tiver 3 gastos com "Mecânico", diga algo como:
"🔴 ATENÇÃO: Detectei 3 gastos com Mecânico recentemente. Seu carro pode precisar de manutenção preventiva ou considerar um mecânico mais acessível."
`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: context
        },
        {
          role: 'user',
          content: message
        }
      ],
      max_tokens: 600,
      temperature: 0.8
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

function analyzeWithRules(message: string, transactions: Transaction[], kpis: KPIs) {
  const userMessage = message.toLowerCase();
  
  // Verificar se pede últimas despesas
  if (userMessage.includes('últimas') && (userMessage.includes('despesa') || userMessage.includes('gasto'))) {
    const expenses = transactions
      .filter(t => t.type === 'EXPENSE')
      .slice(0, 3);
    
    if (expenses.length > 0) {
      return `📊 **Suas 3 últimas despesas:**

${expenses.map((t, i) => 
  `${i + 1}. 💸 ${t.description || 'Sem descrição'} - ${t.categoryName} - R$ ${t.amount.toFixed(2)} - ${t.date}`
).join('\n')}

💡 **Total:** R$ ${expenses.reduce((sum, t) => sum + t.amount, 0).toFixed(2)}`;
    }
  }
  
  // Análise de sentimentos e intenções
  const intents = {
    greeting: ['oi', 'olá', 'ola', 'eae', 'opa', 'bom dia', 'boa tarde', 'boa noite'],
    balance: ['saldo', 'balance', 'quanto tenho', 'total', 'resumo', 'situação'],
    expenses: ['gastos', 'despesas', 'gastei', 'economizar', 'cortar'],
    income: ['receita', 'ganhei', 'salário', 'entrada', 'renda'],
    advice: ['dica', 'conselho', 'ajuda', 'o que fazer', 'sugestão'],
    categories: ['categoria', 'onde gastei', 'maior gasto', 'tipo'],
    savings: ['economizar', 'poupar', 'investir', 'guardar']
  };

  // Detectar intenção principal
  let detectedIntent = 'general';
  for (const [intent, keywords] of Object.entries(intents)) {
    if (keywords.some(keyword => userMessage.includes(keyword))) {
      detectedIntent = intent;
      break;
    }
  }

  // Calcular métricas adicionais
  const totalIncome = kpis.totalIncome || 0;
  const totalExpense = kpis.totalExpense || 0;
  const balance = kpis.balance || 0;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome * 100) : 0;
  
  const expensesByCategory = transactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((acc, t) => {
      acc[t.categoryName] = (acc[t.categoryName] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const topExpenseCategory = Object.entries(expensesByCategory)
    .sort(([,a], [,b]) => b - a)[0];

  // Gerar resposta baseada na intenção
  switch (detectedIntent) {
    case 'greeting':
      return `Olá! Sou o Rico, seu assistente financeiro pessoal! 🤑

📊 **Seu resumo rápido:**
- Saldo atual: R$ ${balance.toFixed(2)}
- Taxa de economia: ${savingsRate.toFixed(1)}%
- Transações: ${transactions.length} movimentações

Como posso ajudar você hoje? Posso analisar seus gastos, dar dicas de economia ou ajudar com seu planejamento!`;

    case 'balance':
      return `💰 **Seu saldo atual:** R$ ${balance.toFixed(2)}

📈 **Detalhes:**
- Receitas: R$ ${totalIncome.toFixed(2)}
- Despesas: R$ ${totalExpense.toFixed(2)}
- Economia: R$ ${(totalIncome - totalExpense).toFixed(2)} (${savingsRate.toFixed(1)}%)

${savingsRate >= 20 ? '✅ Ótima taxa de economia! Continue assim!' : 
  savingsRate >= 10 ? '⚠️ Taxa de economia razoável, mas pode melhorar!' : 
  '🚨 Taxa de economia baixa. Vamos trabalhar nisso!'}`;

    case 'expenses':
      const avgExpense = totalExpense / new Set(transactions.map(t => t.categoryName)).size;
      return `📊 **Análise de Gastos:**

💸 **Total de despesas:** R$ ${totalExpense.toFixed(2)}
📈 **Média por categoria:** R$ ${avgExpense.toFixed(2)}

${topExpenseCategory ? 
  `🔥 **Maior gasto:** ${topExpenseCategory[0]} (R$ ${topExpenseCategory[1].toFixed(2)})` : 
  'Nenhuma despesa registrada ainda.'}

${savingsRate < 20 ? 
  '\n💡 **Dica do Rico:** Tente manter suas despesas abaixo de 80% da sua renda!' : 
  '\n✅ Seus gastos estão bem controlados!'}`;

    case 'advice':
      const tips = [];
      
      if (savingsRate < 20) tips.push('🎯 Aumente sua taxa de economia para pelo menos 20%');
      if (totalExpense > totalIncome * 0.8) tips.push('💸 Reduza despesas não essenciais');
      if (Object.keys(expensesByCategory).length > 8) tips.push('📊 Simplifique suas categorias de gastos');
      if (balance > 0) tips.push('💰 Considere investir parte do seu saldo');
      
      return `💡 **Dicas personalizadas do Rico:**

${tips.length > 0 ? tips.join('\n') : '✅ Suas finanças estão ótimas! Continue assim!'}

🎯 **Foco principal:** ${savingsRate < 20 ? 'Aumentar economia' : 'Manter o bom ritmo'}`;

    default:
      return `🤔 **Entendi sua pergunta!** 

Baseado nos seus dados:
- Saldo: R$ ${balance.toFixed(2)}
- Transações: ${transactions.length}
- Taxa de economia: ${savingsRate.toFixed(1)}%

Posso ajudar você a:
📊 Analisar gastos por categoria
💰 Dar dicas de economia  
📈 Planejar metas financeiras
🎯 Sugerir cortes de despesas

O que gostaria de saber mais detalhes?`;
  }
  return `Olá! Vejo que você tem ${transactions.length} transações registradas. Posso ajudar você a analisar seus gastos, receitas ou dar dicas de economia. O que gostaria de saber?`;
}

function getTopCategory(transactions: any[]) {
  const expenses = transactions.filter((t: any) => t.type === 'EXPENSE');
  const categoryTotals = expenses.reduce((acc: any, t: any) => {
    acc[t.categoryName] = (acc[t.categoryName] || 0) + parseFloat(t.amount);
    return acc;
  }, {});
  
  return Object.entries(categoryTotals)
    .sort(([,a], [,b]) => (b as number) - (a as number))[0]?.[0] || 'N/A';
}

function getTopIncomeCategory(transactions: any[]) {
  const income = transactions.filter((t: any) => t.type === 'INCOME');
  const categoryTotals = income.reduce((acc: any, t: any) => {
    acc[t.categoryName] = (acc[t.categoryName] || 0) + parseFloat(t.amount);
    return acc;
  }, {});
  
  return Object.entries(categoryTotals)
    .sort(([,a], [,b]) => (b as number) - (a as number))[0]?.[0] || 'N/A';
}
