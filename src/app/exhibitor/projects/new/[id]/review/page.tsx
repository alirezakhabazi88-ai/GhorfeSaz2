"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ReviewPage() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [projectTitle, setProjectTitle] = useState("");
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [loading, setLoading] = useState(true);

  const [qualityScore, setQualityScore] = useState(5);
  const [timeScore, setTimeScore] = useState(5);
  const [designScore, setDesignScore] = useState(5);
  const [priceScore, setPriceScore] = useState(5);
  const [supportScore, setSupportScore] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      // گرفتن پروژه
      const { data: project } = await supabase
        .from("projects")
        .select("id, title, status, exhibitor_id")
        .eq("id", id)
        .eq("exhibitor_id", user.id)
        .single();

      if (!project) {
        setError("پروژه یافت نشد");
        setLoading(false);
        return;
      }

      if (project.status !== "completed" && project.status !== "in_progress") {
        setError("فقط برای پروژه‌های در حال اجرا یا تکمیل‌شده می‌توانید نظر ثبت کنید");
        setLoading(false);
        return;
      }

      setProjectTitle(project.title);

      // پیدا کردن شرکت پذیرفته‌شده
      const { data: acceptedOffer } = await supabase
        .from("offers")
        .select("company_id")
        .eq("project_id", id)
        .eq("status", "accepted")
        .maybeSingle();

      if (!acceptedOffer) {
        setError("هنوز پیشنهاد پذیرفته‌شده‌ای وجود ندارد");
        setLoading(false);
        return;
      }

      setCompanyId(acceptedOffer.company_id);

      // چک نظر قبلی
      const { data: existing } = await supabase
        .from("reviews")
        .select("id")
        .eq("project_id", id)
        .eq("exhibitor_id", user.id)
        .maybeSingle();

      if (existing) {
        setAlreadyReviewed(true);
      }

      setLoading(false);
    };

    fetchData();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    setSubmitting(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("لطفاً دوباره وارد شوید");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("reviews").insert({
      project_id: id,
      exhibitor_id: user.id,
      company_id: companyId,
      quality_score: qualityScore,
      time_score: timeScore,
      design_score: designScore,
      price_score: priceScore,
      support_score: supportScore,
      comment: comment || null,
      is_visible: true,
    });

    if (error) {
      if (error.code === "23505") {
        setError("شما قبلاً برای این پروژه نظر ثبت کرده‌اید");
      } else {
        setError(error.message);
      }
      setSubmitting(false);
      return;
    }

    // علامت‌گذاری پروژه به عنوان تکمیل‌شده
    await supabase
      .from("projects")
      .update({
        status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    setSuccess(true);
    setSubmitting(false);
  };

  const ScoreInput = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (v: number) => void;
  }) => (
    <div>
      <div className="flex justify-between items-center mb-1">
        <label className="text-sm font-medium">{label}</label>
        <span className="text-sm text-blue-600 font-bold">{value}</span>
      </div>
      <input
        type="range"
        min={1}
        max={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="bg-white border rounded-xl p-8 text-center max-w-md w-full">
          <div className="text-4xl mb-3">✅</div>
          <h1 className="text-xl font-bold mb-2">نظر شما ثبت شد</h1>
          <p className="text-gray-600 mb-6">از مشارکت شما متشکریم.</p>
          <Link
            href="/exhibitor/dashboard"
            className="inline-block bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700"
          >
            بازگشت به داشبورد
          </Link>
        </div>
      </div>
    );
  }

  if (alreadyReviewed) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">شما قبلاً برای این پروژه نظر ثبت کرده‌اید.</p>
          <Link href="/exhibitor/dashboard" className="text-blue-600 hover:underline">
            بازگشت
          </Link>
        </div>
      </div>
    );
  }

  if (error && !projectTitle) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/exhibitor/dashboard" className="text-blue-600 hover:underline">
            بازگشت
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl font-bold">ثبت نظر و امتیاز</h1>
          <Link
            href={`/exhibitor/projects/${id}`}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت
          </Link>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <p className="text-sm text-gray-500 mb-5">{projectTitle}</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <ScoreInput
              label="کیفیت اجرا"
              value={qualityScore}
              onChange={setQualityScore}
            />
            <ScoreInput
              label="تعهد به زمان تحویل"
              value={timeScore}
              onChange={setTimeScore}
            />
            <ScoreInput
              label="کیفیت طراحی"
              value={designScore}
              onChange={setDesignScore}
            />
            <ScoreInput
              label="قیمت"
              value={priceScore}
              onChange={setPriceScore}
            />
            <ScoreInput
              label="پشتیبانی و برخورد"
              value={supportScore}
              onChange={setSupportScore}
            />

            <div>
              <label className="block text-sm font-medium mb-1">نظر شما</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                placeholder="تجربه خود را بنویسید..."
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {submitting ? "در حال ثبت..." : "ثبت نظر"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}