"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        setError("ایمیل یا رمز عبور اشتباه است");
      } else if (error.message.includes("Email not confirmed")) {
        setError("لطفاً ابتدا ایمیل خود را تایید کنید");
      } else {
        setError(error.message);
      }
      setLoading(false);
      return;
    }

    // گرفتن نقش کاربر
    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("role, is_blocked")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      setError("خطا در دریافت اطلاعات کاربر");
      setLoading(false);
      return;
    }

    if (profile.is_blocked) {
      await supabase.auth.signOut();
      setError("حساب کاربری شما مسدود شده است");
      setLoading(false);
      return;
    }

    // هدایت بر اساس نقش
    if (profile.role === "admin") {
      router.push("/admin/dashboard");
    } else if (profile.role === "company") {
      router.push("/company/dashboard");
    } else {
      router.push("/exhibitor/dashboard");
    }

    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-center mb-6">ورود به غرفه‌بازار</h1>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">ایمیل</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">رمز عبور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {loading ? "در حال ورود..." : "ورود"}
          </button>
        </form>

        <p className="text-center text-sm mt-5 text-gray-600">
          حساب کاربری ندارید؟{" "}
          <Link href="/register" className="text-blue-600 hover:underline font-medium">
            ثبت‌نام
          </Link>
        </p>
      </div>
    </div>
  );
}