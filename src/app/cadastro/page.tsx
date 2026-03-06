"use client";

import { useMemo, useState } from "react";
import { signIn } from "next-auth/react";

function isStrongPassword(pw: string) {
  const hasMin = pw.length >= 8;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSpecial = /[^A-Za-z0-9]/.test(pw);
  return hasMin && hasLetter && hasNumber && hasSpecial;
}

export default function CadastroPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const pwOk = useMemo(() => isStrongPassword(password), [password]);
  const pwMatch = useMemo(() => password && password2 && password === password2, [password, password2]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    if (!pwOk) {
      setLoading(false);
      setError("Sua senha precisa ter pelo menos 8 caracteres, com 1 letra, 1 número e 1 caractere especial.");
      return;
    }
    if (password !== password2) {
      setLoading(false);
      setError("As senhas não conferem.");
      return;
    }

    const ageNum = age.trim() ? Number(age) : null;
    if (age.trim() && (!Number.isFinite(ageNum) || (ageNum as number) <= 0)) {
      setLoading(false);
      setError("Idade inválida.");
      return;
    }

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        fullName,
        age: ageNum,
        password,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setLoading(false);
      setError(data?.error || "Não foi possível criar sua conta.");
      return;
    }

    const login = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl: "/",
    });

    setLoading(false);

    if (login?.error) {
      setSuccess(true);
      setError("Conta criada, mas não foi possível entrar automaticamente. Vá para o login.");
      return;
    }

    window.location.href = login?.url || "/";
  };

  return (
    <div className="min-h-dvh grid place-items-center bg-green-50">
      <div className="w-full max-w-md rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-green-800">Criar conta</h1>
        <p className="mt-1 text-sm text-stone-600">Comece no plano simples. Depois você pode ativar o Premium.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder="voce@exemplo.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700">Nome completo</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder="Seu nome completo"
              autoComplete="name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700">Idade (opcional)</label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder=""
              min={1}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700">Senha</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder="Crie uma senha forte"
              autoComplete="new-password"
            />
            <div className="mt-2 text-xs text-stone-600">
              Dicas: mínimo 8 caracteres, com 1 letra, 1 número e 1 caractere especial (ex: !@#$%).
            </div>
            {!pwOk && password.length > 0 && (
              <div className="mt-2 text-xs text-red-600">A senha ainda não atende os requisitos.</div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700">Confirmar senha</label>
            <input
              type="password"
              required
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-black placeholder-stone-400"
              placeholder="Repita sua senha"
              autoComplete="new-password"
            />
            {password2.length > 0 && !pwMatch && (
              <div className="mt-2 text-xs text-red-600">As senhas não conferem.</div>
            )}
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}
          {success && !error && <div className="text-sm text-green-700">Conta criada com sucesso.</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? "Criando..." : "Criar conta"}
          </button>

          <div className="text-sm text-stone-600">
            Já tem conta? <a className="text-green-700 underline" href="/login">Entrar</a>
          </div>
        </form>
      </div>
    </div>
  );
}
