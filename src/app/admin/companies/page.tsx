"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Company = {
  id: string;
  company_name: string;
  is_verified: boolean;
  is_active: boolean;
  city: string | null;
  created_at: string;
  user: {
    full_name: string | null;
    email: string | null;
  } | null;
};

export default function AdminCompaniesPage() {
  const supabase = createClient();
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchCompanies = async () => {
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
      .from("companies")
      .select(
        `
        id,
        company_name,
        is_verified,
        is_active,
        city,
        created_at,
        user:users(full_name, email)
      `
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (data) setCompanies(data as any);
    setLoading(false);
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const toggleVerified = async (id: string, current: boolean) => {
    setActionLoading(id);
    await supabase
      .from("companies")
      .update({ is_verified: !current })
      .eq("id", id);

    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, is_verified: !current } : c))
    );
    setActionLoading(null);
  };

  const toggleActive = async (id: string, current: boolean) => {
    setActionLoading(id);
    await supabase
      .from("companies")
      .update({ is_active: !current })
      .eq("id", id);

    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, is_active: !current } : c))
    );
    setActionLoading(null);
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/dashboard" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">مدیریت شرکت‌ها</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {companies.length === 0 ? (
          <p className="text-center text-gray-500">شرکتی یافت نشد.</p>
        ) : (
          <div className="space-y-3">
            {companies.map((c) => (
              <div
                key={c.id}
                className="bg-white border rounded-xl p-4 flex justify-between items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{c.company_name}</p>
                    {c.is_verified && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                        تایید شده
                      </span>
                    )}
                    {!c.is_active && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">
                        غیرفعال
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    {c.user?.full_name || c.user?.email || "—"}
                    {c.city && ` · ${c.city}`}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(c.created_at).toLocaleDateString("fa-IR")}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => toggleVerified(c.id, c.is_verified)}
                    disabled={actionLoading === c.id}
                    className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {c.is_verified ? "لغو تایید" : "تایید"}
                  </button>
                  <button
                    onClick={() => toggleActive(c.id, c.is_active)}
                    disabled={actionLoading === c.id}
                    className={`text-xs px-3 py-1.5 rounded text-white disabled:opacity-50 ${
                      c.is_active
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-green-600 hover:bg-green-700"
                    }`}
                  >
                    {c.is_active ? "غیرفعال" : "فعال"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}