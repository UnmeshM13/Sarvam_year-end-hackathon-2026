"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { apiFetch, ApiError } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { copy } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      await apiFetch("/api/auth/demo", { method: "POST" });
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start demo right now.");
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      router.push("/onboarding");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Could not create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="space-y-6 pt-10">
      <header className="space-y-2">
        <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.auth.registerHeading}</h1>
        <p className="text-[14px] text-[#A7B0BE]">{copy.auth.registerSubtitle}</p>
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
            <span className="text-[14px] text-[#A7B0BE]">Password (min 8 characters)</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px] text-[#F5F7FA] focus:border-[#B8F34A] focus:outline-none"
            />
          </label>

          <Button type="submit" fullWidth disabled={loading || demoLoading}>
            {loading ? copy.common.loading : copy.auth.createAccountBtn}
          </Button>
        </form>
      </Card>

      <Card className="border-[#2C323D] space-y-2.5">
        <p className="text-[13px] text-[#A7B0BE]">
          Want to test first? Try the labelled demo account with Gym &amp; Home history (10 AI requests/min, safe reset).
        </p>
        <Button
          variant="secondary"
          fullWidth
          disabled={loading || demoLoading}
          onClick={handleDemoLogin}
          className="min-h-[52px]"
        >
          {demoLoading ? "Starting demo..." : "Try demo (Gym + Home history)"}
        </Button>
      </Card>

      <p className="text-center text-[14px] text-[#A7B0BE]">
        Already have an account?{" "}
        <Link href="/login" className="text-[#B8F34A] font-medium underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
