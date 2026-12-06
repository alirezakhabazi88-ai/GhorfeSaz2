"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  status: string;
  city: string | null;
  province: string | null;
  is_urgent: boolean;
  created_at: string;
  budget_min: number | null;
  budget_max: number | null;
  ladder_level?: number | null;
  ladder_until?: string | null;
};

const statusMap: Record<string, { label: string; color: string }> = {
  open: { label: "باز", color: "bg-green-100 text-green-700" },
  in_progress: { label: "در حال اجرا", color: "bg-blue-100 text-blue-700" },
  completed: { label: "تکمیل شده", color: "bg-gray-100 text-gray-700" },
  cancelled: { label: "لغو شده", color: "bg-red-100 text-red-700" },
};

export default function ExhibitorDashboard() {
  const supabase = createClient();
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("full_name")
        .eq("id", user.id)
        .single();

      if (profile?.full_name) {
        setUserName(profile.full_name);
      }

      const { data, error } = await supabase
        .from("projects")
        .select(
          "id, title, status, city, province, is_urgent, created_at, budget_min, budget_max, ladder_level, ladder_until"
        )
        .eq("exhibitor_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProjects(data);
      }

      setLoading(false);
    };

    fetchData();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const formatBudget = (min: number | null, max: number | null) => {
    if (!min && !max) return "بودجه مشخص نشده";
    if (min && max)
      return `${min.toLocaleString("fa-IR")} تا ${max.toLocaleString("fa-IR")} تومان`;
    if (min) return `از ${min.toLocaleString("fa-IR")} تومان`;
    if (max) return `تا ${max.toLocaleString("fa-IR")} تومان`;
    return "";
  };

  const isLadderActive = (project: Project) => {
    if (!project.ladder_until || !project.ladder_level) return false;
    return new Date(project.ladder_until) > new Date();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-blue-600">غرفه‌بازار</h1>
            <p className="text-sm text-gray-500">
              {userName ? `سلام، ${userName}` : "پنل غرفه‌دار"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/messages"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              پیام‌ها
            </Link>

            <Link
              href="/exhibitor/projects/new"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition"
            >
              + ثبت درخواست جدید
            </Link>

            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-red-600 transition"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold mb-5">درخواست‌های من</h2>

          {loading ? (
            <p className="text-gray-500 text-center py-8">در حال بارگذاری...</p>
          ) : projects.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">هنوز درخواستی ثبت نکرده‌اید.</p>
              <Link
                href="/exhibitor/projects/new"
                className="inline-block bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
              >
                ثبت اولین درخواست
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => {
                const status = statusMap[project.status] || {
                  label: project.status,
                  color: "bg-gray-100 text-gray-700",
                };

                const ladderActive = isLadderActive(project);

                return (
                  <div
                    key={project.id}
                    className="border rounded-xl p-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <Link
                        href={`/exhibitor/projects/${project.id}`}
                        className="flex-1"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-gray-900">
                            {project.title}
                          </h3>
                          {project.is_urgent && (
                            <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                              فوری
                            </span>
                          )}
                          {ladderActive && (
                            <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                              نردبان سطح {project.ladder_level}
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-gray-500 mb-1">
                          {[project.province, project.city]
                            .filter(Boolean)
                            .join("، ") || "مکان مشخص نشده"}
                        </p>

                        <p className="text-sm text-gray-500">
                          {formatBudget(project.budget_min, project.budget_max)}
                        </p>
                      </Link>

                      <div className="flex flex-col items-end gap-2">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full ${status.color}`}
                        >
                          {status.label}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(project.created_at).toLocaleDateString(
                            "fa-IR"
                          )}
                        </span>
                        <Link
                          href={`/exhibitor/projects/${project.id}/ladder`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          {ladderActive ? "تمدید نردبان" : "خرید نردبان"}
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}