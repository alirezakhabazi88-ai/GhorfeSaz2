"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const CREDIT_PACKAGES = [
  { id: 1, amount: 10, price: 100000, label: "۱۰ اعتبار" },
  { id: 2, amount: 30, price: 250000, label: "۳۰ اعتبار" },
  { id: 3, amount: 100, price: 700000, label: "۱۰۰ اعتبار" },
];

export default function CreditsPage() {
  const supabase = createClient();
  const router = useRouter();

  const [balance, setBalance] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchCredits = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      const { data } = await supabase
        .from("credits")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        setBalance(data.balance || 0);
      }

      setLoading(false);
    };

    fetchCredits();
  }, []);

  const handleBuy = async (pkg: (typeof CREDIT_PACKAGES)[0]) => {
    if (!userId) return;

    setBuying(pkg.id);
    setMessage("");

    // فعلاً پرداخت آزمایشی (بدون درگاه واقعی)
    // فقط اعتبار رو اضافه می‌کنیم و یک تراکنش ثبت می‌کنیم

    const { data: creditRow } = await supabase
      .from("credits")
      .select("id, balance")
      .eq("user_id", userId)
      .maybeSingle();

    if (!creditRow) {
      setMessage("رکورد اعتبار یافت نشد");
      setBuying(null);
      return;
    }

    const newBalance = (creditRow.balance || 0) + pkg.amount;

    // آپدیت موجودی
    const { error: creditError } = await supabase
      .from("credits")
      .update({
        balance: newBalance,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (creditError) {
      setMessage(creditError.message);
      setBuying(null);
      return;
    }

    // ثبت تراکنش
    await supabase.from("transactions").insert({
      user_id: userId,
      type: "credit_purchase",
      amount: pkg.price,
      status: "completed",
      description: `خرید ${pkg.amount} اعتبار (آزمایشی)`,
    });

    setBalance(newBalance);
    setMessage(`${pkg.amount} اعتبار با موفقیت به حساب شما اضافه شد`);
    setBuying(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">اعتبار من</h1>
          <Link
            href="/company/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* موجودی */}
        <div className="bg-white rounded-xl border p-6 text-center">
          <p className="text-sm text-gray-500 mb-1">موجودی فعلی</p>
          <p className="text-4xl font-bold text-blue-600">
            {balance.toLocaleString("fa-IR")}
          </p>
          <p className="text-sm text-gray-400 mt-1">اعتبار</p>
        </div>

        {message && (
          <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg text-center">
            {message}
          </div>
        )}

        {/* بسته‌های خرید */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">خرید اعتبار</h2>
          <p className="text-sm text-gray-500 mb-5">
            هر پیشنهاد قیمت ۱ اعتبار نیاز دارد. (پرداخت فعلاً آزمایشی است)
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {CREDIT_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="border rounded-xl p-5 text-center hover:border-blue-300 transition"
              >
                <p className="text-2xl font-bold mb-1">{pkg.label}</p>
                <p className="text-sm text-gray-500 mb-4">
                  {pkg.price.toLocaleString("fa-IR")} تومان
                </p>
                <button
                  onClick={() => handleBuy(pkg)}
                  disabled={buying === pkg.id}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {buying === pkg.id ? "در حال خرید..." : "خرید"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}