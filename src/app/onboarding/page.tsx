"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, age: age === "" ? undefined : Number(age) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Falha ao salvar");
      }
      setSuccess("Dados salvos! Bem-vindo(a)");
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 600);
    } catch (err: any) {
      setError(err.message || "Erro inesperado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh grid place-items-center bg-green-50">
      <div className="w-full max-w-md rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-green-800">Bem-vindo!</h1>
        <p className="mt-1 text-sm text-stone-600">Complete seus dados para personalizar sua experiência.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700">Nome completo</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder="Seu nome"
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700">Idade</label>
            <input
              type="number"
              min={1}
              required
              value={age}
              onChange={(e) => setAge(e.target.value === "" ? "" : Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder="Ex.: 30"
              disabled={loading}
            />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? "Salvando..." : "Começar"}
          </button>
        </form>
      </div>
      {success && (
        <div className="fixed right-4 top-4 z-50 rounded-md border border-green-200 bg-white px-4 py-2 text-green-700 shadow-md">
          {success}
        </div>
      )}
    </div>
  );
}
