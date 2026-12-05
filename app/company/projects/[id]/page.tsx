"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  description: string;
  exhibition_name: string | null;
  exhibition_date: string | null;
  booth_size: string | null;
  budget_min: number | null;
  budget_max: number | null;
  deadline: string | null;
  province: string | null;
  city: string | null;
  is_urgent: boolean;
  status: string;
  created_at: string;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [alreadyOffered, setAlreadyOffered] = useState(false);

  // فرم پیشنهاد
  const [price, setPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      // گرفتن شرکت
      const { data: company } = await supabase
        .from("companies")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!company) {
        setError("ابتدا باید پروفایل شرکت بسازید");
        setLoading(false);
        return;
      }

      setCompanyId(company.id);

      // گرفتن پروژه
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (projectError || !projectData) {
        setError("پروژه یافت نشد");
        setLoading(false);
        return;
      }

      setProject(projectData);

      // بررسی اینکه قبلاً پیشنهاد داده یا نه
      const { data: existingOffer } = await supabase
        .from("offers")
        .select("id")
        .eq("project_id", projectId)
        .eq("company_id", company.id)
        .maybeSingle();

      if (existingOffer) {
        setAlreadyOffered(true);
      }

      setLoading(false);
    };

    loadData();
  }, [projectId]);

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !project) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    const { error: insertError } = await supabase.from("offers").insert({
      project_id: project.id,
      company_id: companyId,
      price: Number(price),
      delivery_days: deliveryDays ? Number(deliveryDays) : null,
      description: description || null,
      status: "pending",
    });

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    setSuccess("پیشنهاد شما با موفقیت ثبت شد");
    setAlreadyOffered(true);
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || "پروژه یافت نشد"}</p>
          <Link href="/company/dashboard" className="text-blue-600 hover:underline">
            بازگشت به پنل
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* بازگشت */}
        <Link
          href="/company/dashboard"
          className="inline-block text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          ← بازگشت به لیست درخواست‌ها
        </Link>

        {/* جزئیات پروژه */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <h1 className="text-2xl font-bold">{project.title}</h1>
            {project.is_urgent && (
              <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                فوری
              </span>
            )}
          </div>

          <p className="text-gray-700 whitespace-pre-line mb-6">{project.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {project.exhibition_name && (
              <div>
                <span className="text-gray-500">نام نمایشگاه:</span>{" "}
                <span className="font-medium">{project.exhibition_name}</span>
              </div>
            )}
            {project.exhibition_date && (
              <div>
                <span className="text-gray-500">تاریخ نمایشگاه:</span>{" "}
                <span className="font-medium">{project.exhibition_date}</span>
              </div>
            )}
            {project.booth_size && (
              <div>
                <span className="text-gray-500">ابعاد غرفه:</span>{" "}
                <span className="font-medium">{project.booth_size}</span>
              </div>
            )}
            {(project.province || project.city) && (
              <div>
                <span className="text-gray-500">موقعیت:</span>{" "}
                <span className="font-medium">
                  {project.province} {project.city && `- ${project.city}`}
                </span>
              </div>
            )}
            {(project.budget_min || project.budget_max) && (
              <div>
                <span className="text-gray-500">بودجه:</span>{" "}
                <span className="font-medium">
                  {project.budget_min?.toLocaleString()}
                  {project.budget_min && project.budget_max && " تا "}
                  {project.budget_max?.toLocaleString()} تومان
                </span>
              </div>
            )}
            {project.deadline && (
              <div>
                <span className="text-gray-500">مهلت پیشنهاد:</span>{" "}
                <span className="font-medium">{project.deadline}</span>
              </div>
            )}
          </div>
        </div>

        {/* فرم ارسال پیشنهاد */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4">ارسال پیشنهاد قیمت</h2>

          {alreadyOffered ? (
            <div className="bg-green-50 text-green-700 p-4 rounded-lg text-center">
              شما قبلاً برای این پروژه پیشنهاد ارسال کرده‌اید.
            </div>
          ) : (
            <form onSubmit={handleSubmitOffer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  قیمت پیشنهادی (تومان) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  min={1}
                  placeholder="مثلاً ۸۵۰۰۰۰۰۰"
                  className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  زمان تحویل (روز)
                </label>
                <input
                  type="number"
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(e.target.value)}
                  min={1}
                  placeholder="مثلاً ۱۵"
                  className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  توضیحات پیشنهاد
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="جزئیات پیشنهاد، شرایط و ..."
                  className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {error && (
                <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
                  {error}
                </div>
              )}

              {success && (
                <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {submitting ? "در حال ارسال..." : "ارسال پیشنهاد"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}