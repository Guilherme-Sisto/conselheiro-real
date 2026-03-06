"use client";
import { useEffect } from "react";

export default function SetLocalUser({ userId }: { userId: string }) {
  useEffect(() => {
    if (!userId) return;
    try {
      localStorage.setItem("cr:user:id", userId);
    } catch {}
  }, [userId]);
  return null;
}
