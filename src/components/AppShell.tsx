"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { SessionProvider, useSession } from "next-auth/react";
import BackgroundCoins from "@/components/BackgroundCoins";
import XPDaemon from "@/components/XPDaemon";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideChrome = pathname?.startsWith("/login");

  if (hideChrome) return <>{children}</>;

  const linkCls = (href: string) =>
    `hover:underline ${pathname === href ? "text-green-800 font-semibold" : "text-stone-700"}`;

  return (
    <SessionProvider>
      <div className="min-h-dvh">
        <header className="bg-white border-b relative z-30">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Link href="/" className="text-lg font-semibold text-green-800">Conselheiro Real</Link>
              <HeaderPremiumBadge />
            </div>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/transacoes" className={linkCls('/transacoes')}>Transações</Link>
              <Link href="/categorias" className={linkCls('/categorias')}>Categorias</Link>
              <Link href="/progresso" className={linkCls('/progresso')}>Progresso</Link>
              <Link href="/chat" className={linkCls('/chat')}>Assistente IA</Link>
              <Link href="/premium" className={linkCls('/premium')}>Premium</Link>
              <AdminLink />
              <button onClick={() => signOut({ callbackUrl: "/login" })} className="rounded-md border px-2 py-1 bg-white text-stone-800 hover:bg-stone-50">Sair</button>
            </nav>
          </div>
        </header>
        <main className="relative">
          <BackgroundCoins densityDesktop={84} densityMobile={32} />
          <div className="relative z-10">
            <XPDaemon />
            {children}
          </div>
        </main>
      </div>
    </SessionProvider>
  );
}

function AdminLink() {
  const { data: session } = useSession();
  const isAdmin = !!session?.user && (session as any).user.isAdmin === true;
  
  if (!isAdmin) return null;
  
  const pathname = usePathname();
  const linkCls = (href: string) =>
    `hover:underline ${pathname === href ? "text-green-800 font-semibold" : "text-stone-700"}`;
  
  return (
    <Link href="/admin" className={linkCls('/admin')}>Admin</Link>
  );
}

function HeaderPremiumBadge() {
  const { data: session } = useSession();
  const isPremium = !!session?.user && (session as any).user.isPremium === true;
  if (!isPremium) return null;
  return (
    <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-[11px] font-medium text-green-700">Premium</span>
  );
}
