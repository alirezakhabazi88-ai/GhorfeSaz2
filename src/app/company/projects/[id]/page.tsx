"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

type Project = {
  id: string;
  title: string;
  description: string | null;
  exhibition_name: string | null;
  booth_size: string | null;
  budget_min: number | null;
  budget_max: number | null;
  city: string | null;
  status: string;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [price, setPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchProject = async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (!error && data) {
        setProject(data);
      }
      setLoading(false);
    };

    fetchProject();
  }, [projectId]);

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess(false);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("لطفاً دوباره وارد شوید");
      setSubmitting(false);
      return;
    }

    // پیدا کردن شرکت مربوط به این کاربر
    const { data: company, error: companyError } = await supabase
      .from("companies")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (companyError || !company) {
      setError("ابتدا باید پروفایل شرکت خود را تکمیل کنید");
      setSubmitting(false);
      return;
    }

    const { error: offerError } = await supabase.from("offers").insert({
      project_id: projectId,
      company_id: company.id,
      price: Number(price),
      delivery_days: deliveryDays ? Number(deliveryDays) : null,
      description,
      status: "pending",
    });

    if (offerError) {
      setError(offerError.message);
      setSubmitting(false);
      return;
    }

    setSuccess(true);
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>در حال بارگذاری...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>پروژه پیدا نشد</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/company/projects"
          className="text-sm text-blue-600 hover:underline mb-4 inline-block"
        >
          ← بازگشت به لیست درخواست‌ها
        </Link>

        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h1 className="text-2xl font-bold mb-2">{project.title}</h1>
          <p className="text-gray-500 text-sm mb-4">
            {project.city || "بدون شهر"} · {project.booth_size || "ابعاد نامشخص"}
          </p>
          {project.description && (
            <p className="text-gray-700 mb-4">{project.description}</p>
          )}
          <div className="text-sm text-gray-600">
            {project.budget_min && (
              <p>بودجه: از {project.budget_min.toLocaleString()} تومان</p>
            )}
            {project.budget_max && (
              <p>تا {project.budget_max.toLocaleString()} تومان</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">ارسال پیشنهاد قیمت</h2>

          {success ? (
            <div className="text-green-600 font-medium">
              پیشنهاد شما با موفقیت ثبت شد.
            </div>
          ) : (
            <form onSubmit={handleSubmitOffer} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">قیمت پیشنهادی (تومان)</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm mb-1">زمان تحویل (روز)</label>
                <input
                  type="number"
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm mb-1">توضیحات پیشنهاد</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              {error && <p className="text-red-500 text-sm">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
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