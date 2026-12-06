"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const PLANS = [
  {
    id: "monthly",
    name: "اشتراک ماهانه",
    days: 30,
    price: 500000,
    description: "دسترسی کامل به ارسال پیشنهاد به مدت ۱ ماه",
  },
  {
    id: "yearly",
    name: "اشتراک سالانه",
    days: 365,
    price: 4500000,
    description: "دسترسی کامل + تخفیف به مدت ۱ سال",
  },
];

export default function SubscriptionPage() {
  const supabase = createClient();
  const router = useRouter();

  const [companyId, setCompanyId] = useState<string | null>(null);
  const [activeSub, setActiveSub] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data: company } = await supabase
      .from("companies")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!company) {
      router.push("/company/profile");
      return;
    }

    setCompanyId(company.id);

    const { data: sub } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("company_id", company.id)
      .eq("status", "active")
      .gte("end_date", new Date().toISOString().split("T")[0])
      .order("end_date", { ascending: false })
      .maybeSingle();

    setActiveSub(sub);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleBuy = async (plan: (typeof PLANS)[0]) => {
    if (!companyId) return;

    setBuying(plan.id);
    setMessage("");
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.days);

    const { error: insertError } = await supabase.from("subscriptions").insert({
      company_id: companyId,
      plan_type: plan.id,
      start_date: startDate.toISOString().split("T")[0],
      end_date: endDate.toISOString().split("T")[0],
      status: "active",
      amount: plan.price,
    });

    if (insertError) {
      setError(insertError.message);
      setBuying(null);
      return;
    }

    await supabase.from("transactions").insert({
      user_id: user.id,
      company_id: companyId,
      type: "subscription",
      amount: plan.price,
      status: "completed",
      description: `خرید ${plan.name}`,
    });

    setMessage(`${plan.name} با موفقیت فعال شد`);
    setBuying(null);
    await load();
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">اشتراک</h1>
          <Link href="/company/dashboard" className="text-sm text-gray-500 hover:text-blue-600">
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {activeSub && (
          <div className="bg-green-50 text-green-700 p-4 rounded-xl text-sm">
            اشتراک فعال: {activeSub.plan_type} تا{" "}
            {new Date(activeSub.end_date).toLocaleDateString("fa-IR")}
          </div>
        )}

        {message && (
          <div className="bg-blue-50 text-blue-700 p-3 rounded-lg text-center text-sm">
            {message}
          </div>
        )}
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-center text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLANS.map((plan) => (
            <div key={plan.id} className="bg-white border rounded-xl p-6 text-center">
              <h3 className="text-lg font-bold mb-2">{plan.name}</h3>
              <p className="text-2xl font-bold text-blue-600 mb-2">
                {plan.price.toLocaleString("fa-IR")} تومان
              </p>
              <p className="text-sm text-gray-500 mb-4">{plan.description}</p>
              <button
                onClick={() => handleBuy(plan)}
                disabled={buying !== null}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {buying === plan.id ? "در حال فعال‌سازی..." : "خرید"}
              </button>
            </div>
          ))}
        </div>

        <p className="text-xs text-gray-400 text-center">
          پرداخت فعلاً به‌صورت آزمایشی است.
        </p>
      </main>
    </div>
  );
}