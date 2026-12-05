"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type Project = {
  id: string;
  title: string;
  description: string;
  city: string | null;
  province: string | null;
  booth_size: string | null;
  budget_min: number | null;
  budget_max: number | null;
  is_urgent: boolean;
  status: string;
  created_at: string;
  exhibition_name: string | null;
};

export default function CompanyDashboard() {
  const supabase = createClient();
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      // گرفتن اطلاعات شرکت
      const { data: company } = await supabase
        .from("companies")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!company) {
        setLoading(false);
        return;
      }

      setCompanyId(company.id);

      // گرفتن درخواست‌های باز
      const { data: projectsData, error } = await supabase
        .from("projects")
        .select(
          "id, title, description, city, province, booth_size, budget_min, budget_max, is_urgent, status, created_at, exhibition_name"
        )
        .eq("status", "open")
        .order("is_urgent", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && projectsData) {
        setProjects(projectsData);
      }

      setLoading(false);
    };

    loadData();
  }, []);

  const formatBudget = (min: number | null, max: number | null) => {
    if (!min && !max) return "توافقی";
    if (min && max)
      return `${min.toLocaleString()} تا ${max.toLocaleString()} تومان`;
    if (min) return `از ${min.toLocaleString()} تومان`;
    if (max) return `تا ${max.toLocaleString()} تومان`;
    return "توافقی";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* هدر */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold">پنل شرکت</h1>
            <p className="text-gray-500 text-sm mt-1">
              درخواست‌های باز غرفه‌داران
            </p>
          </div>
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">
            صفحه اصلی
          </Link>
        </div>

        {/* لیست درخواست‌ها */}
        <div className="bg-white rounded-xl shadow">
          {loading ? (
            <div className="p-8 text-center text-gray-500">
              در حال بارگذاری...
            </div>
          ) : !companyId ? (
            <div className="p-8 text-center">
              <p className="text-gray-600 mb-4">هنوز پروفایل شرکت نساخته‌اید.</p>
              <Link
                href="/company/profile"
                className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                ساخت پروفایل شرکت
              </Link>
            </div>
          ) : projects.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              در حال حاضر درخواست بازی وجود ندارد.
            </div>
          ) : (
            <div className="divide-y">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="p-5 hover:bg-gray-50 transition"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg">
                          {project.title}
                        </h3>
                        {project.is_urgent && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">
                            فوری
                          </span>
                        )}
                      </div>

                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                        {project.description}
                      </p>

                      <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                        {project.exhibition_name && (
                          <span>نمایشگاه: {project.exhibition_name}</span>
                        )}
                        {(project.city || project.province) && (
                          <span>
                            {project.province}{" "}
                            {project.city && `- ${project.city}`}
                          </span>
                        )}
                        {project.booth_size && (
                          <span>ابعاد: {project.booth_size}</span>
                        )}
                        <span>
                          {formatBudget(project.budget_min, project.budget_max)}
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/company/projects/${project.id}`}
                      className="shrink-0 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
                    >
                      مشاهده و پیشنهاد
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