"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Report = {
  id: string;
  reason: string;
  description: string | null;
  status: string | null;
  created_at: string;
  reporter: { full_name: string | null } | null;
  reported_user: { full_name: string | null } | null;
  reported_company: { company_name: string | null } | null;
};

export default function AdminReportsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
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
        .from("reports")
        .select(
          `
          id,
          reason,
          description,
          status,
          created_at,
          reporter:users!reports_reporter_id_fkey(full_name),
          reported_user:users!reports_reported_user_id_fkey(full_name),
          reported_company:companies(company_name)
        `
        )
        .order("created_at", { ascending: false })
        .limit(50);

      if (data) setReports(data as any);
      setLoading(false);
    };

    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("reports").update({ status }).eq("id", id);
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/dashboard" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">گزارش‌ها</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        {reports.length === 0 ? (
          <p className="text-center text-gray-500">گزارشی وجود ندارد.</p>
        ) : (
          reports.map((r) => (
            <div key={r.id} className="bg-white border rounded-xl p-5">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-medium">دلیل: {r.reason}</p>
                  <p className="text-sm text-gray-500">
                    گزارش‌دهنده: {r.reporter?.full_name || "—"}
                  </p>
                  {r.reported_user && (
                    <p className="text-sm text-gray-500">
                      کاربر گزارش‌شده: {r.reported_user.full_name}
                    </p>
                  )}
                  {r.reported_company && (
                    <p className="text-sm text-gray-500">
                      شرکت: {r.reported_company.company_name}
                    </p>
                  )}
                </div>
                <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                  {r.status || "pending"}
                </span>
              </div>

              {r.description && (
                <p className="text-sm bg-gray-50 p-3 rounded-lg mb-3">
                  {r.description}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => updateStatus(r.id, "reviewed")}
                  className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                >
                  بررسی شد
                </button>
                <button
                  onClick={() => updateStatus(r.id, "dismissed")}
                  className="text-sm border px-3 py-1 rounded hover:bg-gray-50"
                >
                  رد
                </button>
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}