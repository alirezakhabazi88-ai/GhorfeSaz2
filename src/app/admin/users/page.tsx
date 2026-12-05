"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type User = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  is_blocked: boolean;
  warning_count: number | null;
  created_at: string;
};

export default function AdminUsersPage() {
  const supabase = createClient();
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchUsers = async () => {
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
      .from("users")
      .select(
        "id, email, full_name, role, is_blocked, warning_count, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (data) setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleBlock = async (userId: string, currentlyBlocked: boolean) => {
    setActionLoading(userId);

    await supabase
      .from("users")
      .update({
        is_blocked: !currentlyBlocked,
        ban_reason: !currentlyBlocked ? "مسدود توسط ادمین" : null,
      })
      .eq("id", userId);

    await fetchUsers();
    setActionLoading(null);
  };

  const roleLabel: Record<string, string> = {
    exhibitor: "غرفه‌دار",
    company: "شرکت",
    admin: "ادمین",
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">مدیریت کاربران</h1>
          <Link
            href="/admin/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {loading ? (
          <p className="text-center text-gray-500">در حال بارگذاری...</p>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-right p-3 font-medium">نام</th>
                    <th className="text-right p-3 font-medium">ایمیل</th>
                    <th className="text-right p-3 font-medium">نقش</th>
                    <th className="text-right p-3 font-medium">اخطار</th>
                    <th className="text-right p-3 font-medium">وضعیت</th>
                    <th className="text-right p-3 font-medium">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b last:border-0">
                      <td className="p-3">{u.full_name || "—"}</td>
                      <td className="p-3" dir="ltr">
                        {u.email || "—"}
                      </td>
                      <td className="p-3">{roleLabel[u.role] || u.role}</td>
                      <td className="p-3">{u.warning_count || 0}</td>
                      <td className="p-3">
                        {u.is_blocked ? (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                            مسدود
                          </span>
                        ) : (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                            فعال
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {u.role !== "admin" && (
                          <button
                            onClick={() => toggleBlock(u.id, u.is_blocked)}
                            disabled={actionLoading === u.id}
                            className={`text-xs px-3 py-1.5 rounded-lg transition ${
                              u.is_blocked
                                ? "bg-green-600 text-white hover:bg-green-700"
                                : "bg-red-600 text-white hover:bg-red-700"
                            } disabled:opacity-50`}
                          >
                            {actionLoading === u.id
                              ? "..."
                              : u.is_blocked
                              ? "رفع مسدودی"
                              : "مسدود کردن"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}