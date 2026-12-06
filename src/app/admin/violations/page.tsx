"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Violation = {
  id: string;
  user_id: string;
  type: string;
  content: string | null;
  status: string | null;
  admin_note: string | null;
  created_at: string | null;
  user: {
    full_name: string | null;
    email: string | null;
  } | null;
};

export default function AdminViolationsPage() {
  const supabase = createClient();
  const router = useRouter();

  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchViolations = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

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
      .from("violations")
      .select(
        `
        id,
        user_id,
        type,
        content,
        status,
        admin_note,
        created_at,
        user:users(full_name, email)
      `
      )
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) setViolations(data as any);
    setLoading(false);
  };

  useEffect(() => {
    fetchViolations();
  }, []);

  const handleAction = async (
    violationId: string,
    userId: string,
    action: "dismiss" | "warn"
  ) => {
    setActionLoading(violationId);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    if (action === "dismiss") {
      await supabase
        .from("violations")
        .update({
          status: "dismissed",
          admin_note: "بررسی شد - مشکلی نبود",
        })
        .eq("id", violationId);
    } else {
      // استفاده از تابع apply_warning
      await supabase.rpc("apply_warning", {
        p_user_id: userId,
        p_violation_id: violationId,
        p_admin_id: user.id,
      });
    }

    await fetchViolations();
    setActionLoading(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">تخلفات</h1>
          <Link
            href="/admin/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-4">
        {loading ? (
          <p className="text-center text-gray-500">در حال بارگذاری...</p>
        ) : violations.length === 0 ? (
          <p className="text-center text-gray-500 py-10">تخلفی ثبت نشده است.</p>
        ) : (
          violations.map((v) => (
            <div key={v.id} className="bg-white border rounded-xl p-5">
              <div className="flex justify-between items-start gap-3 mb-3">
                <div>
                  <p className="font-medium">
                    {v.user?.full_name || "کاربر"}{" "}
                    <span className="text-gray-400 text-sm" dir="ltr">
                      ({v.user?.email})
                    </span>
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    نوع: {v.type} ·{" "}
                    {v.created_at
                      ? new Date(v.created_at).toLocaleDateString("fa-IR")
                      : ""}
                  </p>
                </div>
                <span
                  className={`text-xs px-2.5 py-1 rounded-full ${
                    v.status === "pending"
                      ? "bg-yellow-100 text-yellow-700"
                      : v.status === "warned"
                      ? "bg-orange-100 text-orange-700"
                      : v.status === "banned"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {v.status || "نامشخص"}
                </span>
              </div>

              {v.content && (
                <p className="text-sm bg-gray-50 rounded-lg p-3 mb-3 leading-relaxed">
                  {v.content}
                </p>
              )}

              {v.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAction(v.id, v.user_id, "warn")}
                    disabled={actionLoading === v.id}
                    className="bg-orange-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50"
                  >
                    اخطار
                  </button>
                  <button
                    onClick={() => handleAction(v.id, v.user_id, "dismiss")}
                    disabled={actionLoading === v.id}
                    className="bg-white border text-gray-600 text-sm px-4 py-2 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    رد کردن
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </main>
    </div>
  );
}