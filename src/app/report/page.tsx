"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ReportPage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  const reportedUserId = searchParams.get("user");
  const reportedCompanyId = searchParams.get("company");
  const relatedProjectId = searchParams.get("project");

  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { error: insertError } = await supabase.from("reports").insert({
      reporter_id: user.id,
      reported_user_id: reportedUserId || null,
      reported_company_id: reportedCompanyId || null,
      related_project_id: relatedProjectId || null,
      reason,
      description: description || null,
      status: "pending",
    });

    if (insertError) {
      setError(insertError.message);
    } else {
      setMessage("گزارش شما ثبت شد و توسط ادمین بررسی خواهد شد.");
      setReason("");
      setDescription("");
    }

    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">ارسال گزارش</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-8">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">دلیل گزارش</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">انتخاب کنید</option>
              <option value="spam">اسپم</option>
              <option value="contact_info">ارسال اطلاعات تماس</option>
              <option value="inappropriate">محتوای نامناسب</option>
              <option value="fraud">کلاهبرداری</option>
              <option value="other">سایر</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">توضیحات</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="جزئیات بیشتر..."
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {message && <p className="text-green-600 text-sm">{message}</p>}
          {error && <p className="text-red-600 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 text-white py-2.5 rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {submitting ? "در حال ارسال..." : "ارسال گزارش"}
          </button>
        </form>
      </main>
    </div>
  );
}