"use client";
import { useEffect, useRef, useState } from "react";

export default function ChatRicoPlaceholder() {
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([
    { role: "assistant", content: "Olá! Eu sou o Rico. Quer uma dica rápida para economizar 10% esta semana?" },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const suggestions = [
    "Como reduzir 10% dos meus gastos esta semana?",
    "Como organizar minhas categorias?",
    "Qual meta diária você sugere para eu manter o foco?",
  ];

  function send(text: string) {
    if (!text.trim() || typing) return;
    const userMsg = { role: "user" as const, content: text.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const reply =
        "Análise rápida: concentre-se nas 2 maiores categorias da sua semana. Defina um teto diário e registre tudo em até 1 hora após cada gasto. Posso sugerir um desafio de 3 dias sem delivery!";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      setTyping(false);
    }, 900);
  }

  return (
    <div className="mt-6 rounded-lg border bg-white shadow-sm">
      <div className="border-b p-3 text-stone-800 font-medium">Chat do Rico</div>
      <div className="max-h-80 overflow-auto p-3">
        {messages.map((msg, i) => (
          <div key={i} className={`mb-3 flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-md px-3 py-2 text-sm ${msg.role === "user" ? "bg-green-600 text-white" : "bg-stone-100 text-stone-800"}`}>
              {msg.content}
            </div>
          </div>
        ))}
        {typing && (
          <div className="mb-3 flex justify-start">
            <div className="flex items-center gap-1 rounded-md bg-stone-100 px-3 py-2 text-stone-800">
              <span className="h-2 w-2 animate-bounce rounded-full bg-stone-500 [animation-delay:-0.2s]"></span>
              <span className="h-2 w-2 animate-bounce rounded-full bg-stone-500"></span>
              <span className="h-2 w-2 animate-bounce rounded-full bg-stone-500 [animation-delay:0.2s]"></span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="border-t p-3">
        <div className="mb-2 flex flex-wrap gap-2">
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => send(s)} className="rounded-full border px-3 py-1 text-xs hover:bg-green-50">
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte algo ao Rico..."
            className="flex-1 rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700">Enviar</button>
        </form>
      </div>
    </div>
  );
}
