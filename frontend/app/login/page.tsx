"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { apiFetch, ApiError, type UserData } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";

export default function LoginPage() {
  const router = useRouter();
  const { copy } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ user: UserData }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!data.user.profile?.isAdult) {
        router.push("/onboarding");
      } else {
        router.push("/");
      }
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 400)) {
        setError("Email or password is wrong");
      } else {
        setError("Could not sign in right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="space-y-6 pt-10">
      <header className="space-y-2">
        <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.auth.loginHeading}</h1>
        <p className="text-[14px] text-[#A7B0BE]">{copy.auth.loginSubtitle}</p>
      </header>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? <Alert variant="danger">{error}</Alert> : null}

          <label className="block space-y-1.5">
            <span className="text-[14px] text-[#A7B0BE]">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px] text-[#F5F7FA] focus:border-[#B8F34A] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] text-[#A7B0BE]">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px] text-[#F5F7FA] focus:border-[#B8F34A] focus:outline-none"
            />
          </label>

          <Button type="submit" fullWidth disabled={loading}>
            {loading ? copy.common.loading : copy.auth.signInBtn}
          </Button>
        </form>
      </Card>

      <p className="text-center text-[14px] text-[#A7B0BE]">
        New here?{" "}
        <Link href="/register" className="text-[#B8F34A] font-medium underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
