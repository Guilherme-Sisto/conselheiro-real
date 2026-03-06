'use client';

import { useState, FormEvent, KeyboardEvent } from 'react';
import { useSession } from 'next-auth/react';
import { redirect } from "next/navigation";

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export default function ChatPage() {
  const { data: session, status } = useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Redirecionar se não estiver logado
  if (status === 'loading') return <div>Carregando...</div>;
  if (!session) redirect('/login');

  const isPremium = (session?.user as any)?.isPremium || false;
  const userFirstName = session?.user?.name?.split(' ')[0] || 'usuário';

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    // Se não for premium, mostrar upsell
    if (!isPremium) {
      const upsellMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `🚀 **Desbloqueie o Rico IA Premium!**

Olá ${userFirstName}! 😊

Para conversar comigo e ter acesso a todas as funcionalidades avançadas, você precisa ser Premium.

💎 **O que você ganha com Premium:**
- 🤖 Conversas ilimitadas com o Rico IA
- 📊 Análise inteligente de gastos
- 💡 Dicas personalizadas de economia
- 🎯 Metas financeiras customizadas
- 🔍 Detecção de padrões de gastos
- 📈 Relatórios detalhados

💰 **Por apenas R$ 39,90/mês**

👉 **Acesse:** http://localhost:3000/premium

Ou copie e cole este link no seu navegador:
\`\`\`
http://localhost:3000/premium
\`\`\`

Tenho certeza que vai valer muito a pena para suas finanças! ✨`,
        sender: 'ai',
        timestamp: new Date()
      };

      const userMessage: Message = {
        id: Date.now().toString(),
        text: input,
        sender: 'user',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, userMessage, upsellMessage]);
      setInput('');
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input })
      });

      const data = await response.json();

      if (data.success) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data.reply,
          sender: 'ai',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error(data.error || 'Erro ao enviar mensagem');
      }
    } catch (error) {
      console.error('Erro no chat:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Desculpe, ocorreu um erro. Tente novamente.',
        sender: 'ai',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      sendMessage();
    }
  };

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-lime-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-4">
            <div className="w-8 h-8 border-4 border-green-200 border-t-transparent animate-spin rounded-full"></div>
          </div>
          <p className="text-green-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-lime-50 flex items-center justify-center">
        <div className="text-center p-8">
          <div className="mb-4">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-2">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M7 20h.01M5 8h.01M5 12h.01M5 4h.01M7 4h.01M7 8h.01M7 12h.01M7 16h.01M7 20h.01M9 4h.01M9 8h.01M9 16h.01M9 20h.01M11 4h.01M11 8h.01M11 16h.01M11 20h.01" />
              </svg>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-green-800 mb-2">Assistente Financeiro</h1>
          <p className="text-green-600 mb-6">Faça login para conversar com seu conselheiro financeiro pessoal.</p>
          <a
            href="/login"
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
          >
            Fazer Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative" style={{
      backgroundImage: 'url(/premium.png)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    }}>
      {/* Overlay suave para legibilidade - mais transparente */}
      <div className="absolute inset-0 bg-white/10"></div>

      {/* Chat Container */}
      <div className="max-w-4xl mx-auto py-6 px-4 relative z-10">
        <div className="bg-white/10 backdrop-blur-sm rounded-lg shadow-lg border border-white/20">
          <div className="border-b border-green-200/30 p-4 bg-white/10">
            <div className="flex items-center space-x-3 mb-2">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-green-600 rounded-full overflow-hidden flex-shrink-0">
                <img 
                  src="/rico.avatar.png" 
                  alt="Rico" 
                  className="w-full h-full object-cover"
                  style={{ imageRendering: 'crisp-edges' }}
                />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-green-900" style={{ textShadow: '0.5px 0.5px 1px white' }}>Rico - Assistente Financeiro</h2>
                <p className="text-sm font-semibold text-green-800" style={{ textShadow: '0.5px 0.5px 0.5px white' }}>Seu conselheiro pessoal</p>
              </div>
            </div>
            <p className="text-sm font-semibold text-green-800 mt-2" style={{ textShadow: '0.5px 0.5px 0.5px white' }}>Pergunte sobre suas finanças, receitas, despesas e dicas de economia.</p>
          </div>

          <div className="h-96 overflow-y-auto p-4 space-y-4 bg-white/5">
            {messages.length === 0 && (
              <div className="text-center py-8 relative">
                {/* Avatar do Rico no centro da área de mensagens */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-24 h-24 opacity-15">
                    <img 
                      src={`/rico.avatar.png?v=${Date.now()}`} 
                      alt="Rico" 
                      className="w-full h-full object-cover rounded-full"
                      style={{ filter: 'blur(1px)' }}
                    />
                  </div>
                </div>
                
                <div className="relative z-10">
                  <div className="mb-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-2 overflow-hidden">
                      <img 
                        src="/rico.avatar.png" 
                        alt="Rico" 
                        className="w-full h-full object-cover"
                        style={{ imageRendering: 'crisp-edges' }}
                      />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-green-800 mb-4" style={{ 
                    textShadow: '0.5px 0.5px 1px white'
                  }}>
                    Olá! Sou seu assistente financeiro pessoal.
                  </h3>
                  <p className="text-green-700 mb-6 font-medium" style={{ 
                    textShadow: '0.5px 0.5px 0.5px white'
                  }}>
                    Posso ajudar você a analisar seus gastos, receitas e dar dicas de economia.
                  </p>
                  
                  <div className="space-y-3 max-w-md mx-auto">
                    <div className="flex items-center justify-center space-x-2 text-green-700 font-medium" style={{ 
                      textShadow: '0.5px 0.5px 0.5px white'
                    }}>
                      <span className="text-2xl">💰</span>
                      <span>Pergunte sobre seu saldo ou resumo mensal</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2 text-green-700 font-medium" style={{ 
                      textShadow: '0.5px 0.5px 0.5px white'
                    }}>
                      <span className="text-2xl">📊</span>
                      <span>Peça análises de categorias de gastos</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2 text-green-700 font-medium" style={{ 
                      textShadow: '0.5px 0.5px 0.5px white'
                    }}>
                      <span className="text-2xl">🎯</span>
                      <span>Receba metas personalizadas de economia</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2 text-green-700 font-medium" style={{ 
                      textShadow: '0.5px 0.5px 0.5px white'
                    }}>
                      <span className="text-2xl">💡</span>
                      <span>Tire dúvidas sobre investimentos e planejamento</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    message.sender === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-green-600 text-white border border-green-200'
                  }`}
                >
                  <div className="flex items-start space-x-3 mb-1">
                    {message.sender === 'user' ? (
                      <div className="flex items-center">
                        <span className="text-xs font-medium text-white">Você</span>
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 bg-green-100">
                        <img 
                          src="/rico.avatar.png" 
                          alt="Rico" 
                          className="w-full h-full object-cover"
                          style={{ imageRendering: 'crisp-edges' }}
                        />
                      </div>
                    )}
                    {message.sender !== 'user' && (
                      <span className="text-xs font-medium text-white">Rico</span>
                    )}
                  </div>
                  <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">{message.text}</p>
                  <p className="text-xs opacity-90 mt-1 text-white">
                    {message.timestamp.toLocaleTimeString('pt-BR')}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start mb-4">
                <div className="bg-green-50 text-green-800 border border-green-200 px-4 py-2 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                      <div className="w-3 h-3 bg-green-600 rounded-full animate-pulse"></div>
                    </div>
                    <span className="text-sm">Assistente está digitando...</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-green-200/30 p-4 bg-white/10">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Digite sua pergunta financeira..."
                className="flex-1 px-4 py-3 border border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-green-800 placeholder-green-600 bg-white/10"
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-green-300 border-t-transparent animate-spin rounded-full"></div>
                    <span>Enviando...</span>
                  </div>
                ) : (
                  'Enviar'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
