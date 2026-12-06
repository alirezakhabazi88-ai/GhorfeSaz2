"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  province: string | null;
  city: string | null;
  is_urgent: boolean;
  ladder_level: number | null;
  ladder_until: string | null;
  created_at: string;
};

export default function HomePage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data } = await supabase
        .from("projects")
        .select(
          "id, title, province, city, is_urgent, ladder_level, ladder_until, created_at"
        )
        .eq("status", "open")
        .order("ladder_level", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12);

      if (data) setProjects(data);
      setLoading(false);
    };

    fetchProjects();
  }, []);

  const isLadderActive = (p: Project) =>
    (p.ladder_level ?? 0) > 0 &&
    !!p.ladder_until &&
    new Date(p.ladder_until) > new Date();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* هدر */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-600">غرفه‌بازار</h1>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-100"
            >
              ورود
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              ثبت‌نام
            </Link>
          </div>
        </div>
      </header>

      {/* هیرو */}
      <section className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          مارکت‌پلیس طراحی و ساخت غرفه نمایشگاهی
        </h2>
        <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
          غرفه‌داران درخواست ثبت می‌کنند، شرکت‌های طراحی و ساخت پیشنهاد قیمت می‌دهند.
        </p>
        <Link
          href="/register"
          className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          شروع کنید
        </Link>
      </section>

      {/* پروژه‌های باز */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <h3 className="text-xl font-semibold mb-6">درخواست‌های باز</h3>

        {loading ? (
          <p className="text-center text-gray-500">در حال بارگذاری...</p>
        ) : projects.length === 0 ? (
          <p className="text-center text-gray-500">
            در حال حاضر درخواست بازی وجود ندارد.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-white border rounded-xl p-5 hover:shadow-sm transition"
              >
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <h4 className="font-medium">{project.title}</h4>
                  {project.is_urgent && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                      فوری
                    </span>
                  )}
                  {isLadderActive(project) && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                      نردبان
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  {[project.province, project.city].filter(Boolean).join("، ") ||
                    "مکان نامشخص"}
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(project.created_at).toLocaleDateString("fa-IR")}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}