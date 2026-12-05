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
};

export default function CompanyProjectsPage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, title, description, city, booth_size, budget_min, budget_max, created_at")
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProjects(data);
      }

      setLoading(false);
    };

    fetchProjects();
  }, []);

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
            <p className="text-gray-500">در حال حاضر درخواست بازی وجود ندارد.</p>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => (
                <div key={project.id} className="border rounded-lg p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-lg">{project.title}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {project.city || "بدون شهر"} · {project.booth_size || "ابعاد نامشخص"}
                      </p>
                      {project.description && (
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {project.description}
                        </p>
                      )}
                    </div>
                    <Link
                      href={`/company/projects/${project.id}`}
                      className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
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