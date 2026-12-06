"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Transaction = {
  id: string;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  created_at: string;
  user: {
    full_name: string | null;
    email: string | null;
  } | null;
  company: {
    company_name: string | null;
  } | null;
};

export default function AdminTransactionsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        router.push("/");
        return;
      }

      const { data } = await supabase
        .from("transactions")
        .select(
          `
          id,
          type,
          amount,
          status,
          description,
          created_at,
          user:users(full_name, email),
          company:companies(company_name)
        `
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (data) setTransactions(data as any);
      setLoading(false);
    };

    load();
  }, []);

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  const total = transactions
    .filter((t) => t.status === "completed")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/dashboard" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">تراکنش‌ها</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-white border rounded-xl p-5 mb-6">
          <p className="text-sm text-gray-500">مجموع تراکنش‌های تکمیل‌شده</p>
          <p className="text-2xl font-bold text-green-600">
            {total.toLocaleString("fa-IR")} تومان
          </p>
        </div>

        {transactions.length === 0 ? (
          <p className="text-center text-gray-500">تراکنشی وجود ندارد.</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="bg-white border rounded-xl p-4 flex justify-between items-start"
              >
                <div>
                  <p className="font-medium">{t.type}</p>
                  <p className="text-sm text-gray-500">
                    {t.user?.full_name || t.user?.email || "—"}
                    {t.company?.company_name && ` · ${t.company.company_name}`}
                  </p>
                  {t.description && (
                    <p className="text-sm text-gray-600 mt-1">{t.description}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(t.created_at).toLocaleString("fa-IR")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">
                    {Number(t.amount).toLocaleString("fa-IR")} تومان
                  </p>
                  <span
                    className={`text-xs px-2 py-0.5 rounded ${
                      t.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}