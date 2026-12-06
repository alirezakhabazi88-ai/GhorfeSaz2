"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  description: string | null;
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
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [project, setProject] = useState<Project | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [alreadyOffered, setAlreadyOffered] = useState(false);
  const [loading, setLoading] = useState(true);

  const [price, setPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: company } = await supabase
        .from("companies")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!company) {
        router.push("/company/profile");
        return;
      }

      setCompanyId(company.id);

      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .single();

      if (projectError || !projectData) {
        setError("پروژه یافت نشد");
        setLoading(false);
        return;
      }

      setProject(projectData);

      const { data: existingOffer } = await supabase
        .from("offers")
        .select("id")
        .eq("project_id", id)
        .eq("company_id", company.id)
        .maybeSingle();

      if (existingOffer) {
        setAlreadyOffered(true);
      }

      setLoading(false);
    };

    fetchData();
  }, [id]);

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    if (!companyId || !project) return;

    if (!price || Number(price) <= 0) {
      setError("لطفاً قیمت معتبر وارد کنید");
      setSubmitting(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("لطفاً دوباره وارد شوید");
      setSubmitting(false);
      return;
    }

    // چک اعتبار
    const { data: creditData } = await supabase
      .from("credits")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle();

    const currentBalance = creditData?.balance || 0;

    if (currentBalance < 1) {
      setError("اعتبار کافی ندارید. لطفاً ابتدا اعتبار خریداری کنید.");
      setSubmitting(false);
      return;
    }

    // ثبت پیشنهاد
    const { error: offerError } = await supabase.from("offers").insert({
      project_id: project.id,
      company_id: companyId,
      price: Number(price),
      delivery_days: deliveryDays ? Number(deliveryDays) : null,
      description: description || null,
      status: "pending",
    });

    if (offerError) {
      if (
        offerError.message.includes("duplicate") ||
        offerError.code === "23505"
      ) {
        setError("شما قبلاً برای این پروژه پیشنهاد ارسال کرده‌اید");
      } else {
        setError(offerError.message);
      }
      setSubmitting(false);
      return;
    }

    // کسر اعتبار
    const { error: creditError } = await supabase
      .from("credits")
      .update({
        balance: currentBalance - 1,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (creditError) {
      setError("پیشنهاد ثبت شد ولی کسر اعتبار با مشکل مواجه شد.");
      setSubmitting(false);
      return;
    }

    // ثبت تراکنش
    await supabase.from("transactions").insert({
      user_id: user.id,
      company_id: companyId,
      type: "offer_submit",
      amount: 1,
      status: "completed",
      description: "کسر ۱ اعتبار بابت ارسال پیشنهاد",
    });

    setSuccess("پیشنهاد شما با موفقیت ارسال شد (۱ اعتبار کسر گردید)");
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
          <p className="text-gray-600 mb-4">پروژه یافت نشد</p>
          <Link
            href="/company/projects"
            className="text-blue-600 hover:underline"
          >
            بازگشت به لیست
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/company/projects"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت به لیست
          </Link>
        </div>

        {/* اطلاعات پروژه */}
        <div className="bg-white rounded-xl border p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <h1 className="text-xl font-bold">{project.title}</h1>
            {project.is_urgent && (
              <span className="text-xs bg-red-100 text-red-600 px-2.5 py-1 rounded-full shrink-0">
                فوری
              </span>
            )}
          </div>

          {project.description && (
            <p className="text-gray-700 mb-5 leading-relaxed whitespace-pre-line">
              {project.description}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {project.exhibition_name && (
              <div>
                <span className="text-gray-500">نمایشگاه: </span>
                <span className="font-medium">{project.exhibition_name}</span>
              </div>
            )}
            {project.exhibition_date && (
              <div>
                <span className="text-gray-500">تاریخ نمایشگاه: </span>
                <span className="font-medium">
                  {new Date(project.exhibition_date).toLocaleDateString("fa-IR")}
                </span>
              </div>
            )}
            {project.booth_size && (
              <div>
                <span className="text-gray-500">ابعاد غرفه: </span>
                <span className="font-medium">{project.booth_size}</span>
              </div>
            )}
            {(project.province || project.city) && (
              <div>
                <span className="text-gray-500">مکان: </span>
                <span className="font-medium">
                  {[project.province, project.city].filter(Boolean).join("، ")}
                </span>
              </div>
            )}
            {(project.budget_min || project.budget_max) && (
              <div>
                <span className="text-gray-500">بودجه: </span>
                <span className="font-medium">
                  {project.budget_min?.toLocaleString("fa-IR")}
                  {project.budget_min && project.budget_max ? " تا " : ""}
                  {project.budget_max?.toLocaleString("fa-IR")} تومان
                </span>
              </div>
            )}
            {project.deadline && (
              <div>
                <span className="text-gray-500">مهلت پیشنهاد: </span>
                <span className="font-medium">
                  {new Date(project.deadline).toLocaleDateString("fa-IR")}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* فرم ارسال پیشنهاد */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">ارسال پیشنهاد قیمت</h2>

          {alreadyOffered ? (
            <div className="bg-green-50 text-green-700 p-4 rounded-lg text-sm">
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
                  placeholder="جزئیات پیشنهاد، شرایط و توضیحات تکمیلی..."
                  className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <p className="text-xs text-gray-500">
                با ارسال پیشنهاد، ۱ اعتبار از حساب شما کسر می‌شود.
              </p>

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