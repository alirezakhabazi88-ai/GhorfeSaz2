"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Log = {
  id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: any;
  created_at: string;
  admin: {
    full_name: string | null;
    email: string | null;
  } | null;
};

export default function AdminLogsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [logs, setLogs] = useState<Log[]>([]);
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
        .from("admin_logs")
        .select(
          `
          id,
          action,
          target_type,
          target_id,
          details,
          created_at,
          admin:users!admin_logs_admin_id_fkey(full_name, email)
        `
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (data) setLogs(data as any);
      setLoading(false);
    };

    load();
  }, []);

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/dashboard" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">لاگ‌های ادمین</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {logs.length === 0 ? (
          <p className="text-center text-gray-500">لاگی وجود ندارد.</p>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div key={log.id} className="bg-white border rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{log.action}</p>
                    <p className="text-sm text-gray-500">
                      ادمین: {log.admin?.full_name || log.admin?.email || "—"}
                    </p>
                    {log.target_type && (
                      <p className="text-sm text-gray-500">
                        هدف: {log.target_type}
                      </p>
                    )}
                    {log.details && (
                      <pre className="text-xs bg-gray-50 p-2 rounded mt-2 overflow-auto">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(log.created_at).toLocaleString("fa-IR")}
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