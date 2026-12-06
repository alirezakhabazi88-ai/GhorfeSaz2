"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

type Project = {
  id: string;
  title: string;
  description: string | null;
  city: string | null;
  booth_size: string | null;
  budget_min: number | null;
  budget_max: number | null;
  created_at: string;
  is_urgent: boolean | null;
  ladder_level: number | null;
  ladder_until: string | null;
};

export default function CompanyProjectsPage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data, error } = await supabase
        .from("projects")
        .select(
          "id, title, description, city, booth_size, budget_min, budget_max, created_at, is_urgent, ladder_level, ladder_until"
        )
        .eq("status", "open")
        .order("ladder_level", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProjects(data);
      }

      setLoading(false);
    };

    fetchProjects();
  }, []);

  const isLadderActive = (project: Project) => {
    return (
      (project.ladder_level || 0) > 0 &&
      project.ladder_until &&
      new Date(project.ladder_until) > new Date()
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold">درخواست‌های باز</h1>
          <Link
            href="/company/dashboard"
            className="text-sm text-blue-600 hover:underline"
          >
            ← بازگشت به داشبورد
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          {loading ? (
            <p className="text-gray-500">در حال بارگذاری...</p>
          ) : projects.length === 0 ? (
            <p className="text-gray-500">
              در حال حاضر درخواست بازی وجود ندارد.
            </p>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => (
                <div key={project.id} className="border rounded-lg p-5">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg">
                          {project.title}
                        </h3>

                        {project.is_urgent && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                            فوری
                          </span>
                        )}

                        {isLadderActive(project) && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                            نردبان
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-gray-500 mt-1">
                        {project.city || "بدون شهر"} ·{" "}
                        {project.booth_size || "ابعاد نامشخص"}
                      </p>

                      {project.description && (
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {project.description}
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/company/projects/${project.id}`}
                      className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 shrink-0"
                    >
                      مشاهده و ارسال پیشنهاد
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}