"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  status: string;
  is_urgent: boolean;
  created_at: string;
  exhibitor: {
    full_name: string | null;
  } | null;
};

export default function AdminProjectsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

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

      let query = supabase
        .from("projects")
        .select(
          `
          id,
          title,
          status,
          is_urgent,
          created_at,
          exhibitor:users!projects_exhibitor_id_fkey(full_name)
        `
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (filter !== "all") {
        query = query.eq("status", filter);
      }

      const { data } = await query;
      if (data) setProjects(data as any);
      setLoading(false);
    };

    load();
  }, [filter]);

  const changeStatus = async (id: string, status: string) => {
    await supabase.from("projects").update({ status }).eq("id", id);
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status } : p))
    );
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/dashboard" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">مدیریت پروژه‌ها</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-4 flex gap-2">
          {["all", "open", "in_progress", "completed", "cancelled"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-sm px-3 py-1 rounded-lg ${
                filter === f
                  ? "bg-blue-600 text-white"
                  : "bg-white border hover:bg-gray-50"
              }`}
            >
              {f === "all" ? "همه" : f}
            </button>
          ))}
        </div>

        {projects.length === 0 ? (
          <p className="text-center text-gray-500">پروژه‌ای یافت نشد.</p>
        ) : (
          <div className="space-y-3">
            {projects.map((p) => (
              <div
                key={p.id}
                className="bg-white border rounded-xl p-4 flex justify-between items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{p.title}</p>
                    {p.is_urgent && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">
                        فوری
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    غرفه‌دار: {p.exhibitor?.full_name || "—"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(p.created_at).toLocaleDateString("fa-IR")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {p.status}
                  </span>
                  <select
                    value={p.status}
                    onChange={(e) => changeStatus(p.id, e.target.value)}
                    className="text-sm border rounded px-2 py-1"
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}