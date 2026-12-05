"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function NewProjectPage() {
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [exhibitionName, setExhibitionName] = useState("");
  const [exhibitionDate, setExhibitionDate] = useState("");
  const [boothSize, setBoothSize] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [deadline, setDeadline] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("لطفاً دوباره وارد شوید");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("projects").insert({
      exhibitor_id: user.id,
      title,
      description,
      exhibition_name: exhibitionName || null,
      exhibition_date: exhibitionDate || null,
      booth_size: boothSize || null,
      budget_min: budgetMin ? Number(budgetMin) : null,
      budget_max: budgetMax ? Number(budgetMax) : null,
      deadline: deadline || null,
      province: province || null,
      city: city || null,
      is_urgent: isUrgent,
      status: "open",
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/exhibitor/dashboard");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">ثبت درخواست جدید</h1>
          <Link
            href="/exhibitor/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* عنوان */}
          <div>
            <label className="block text-sm font-medium mb-1">
              عنوان پروژه <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="مثلاً: طراحی و ساخت غرفه نمایشگاه صنعت ساختمان"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* توضیحات */}
          <div>
            <label className="block text-sm font-medium mb-1">
              توضیحات کامل <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={5}
              placeholder="جزئیات پروژه، نیازمندی‌ها، سبک مورد نظر و ..."
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* نام نمایشگاه + تاریخ نمایشگاه */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">نام نمایشگاه</label>
              <input
                type="text"
                value={exhibitionName}
                onChange={(e) => setExhibitionName(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">تاریخ نمایشگاه</label>
              <input
                type="date"
                value={exhibitionDate}
                onChange={(e) => setExhibitionDate(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* ابعاد غرفه */}
          <div>
            <label className="block text-sm font-medium mb-1">ابعاد غرفه</label>
            <input
              type="text"
              value={boothSize}
              onChange={(e) => setBoothSize(e.target.value)}
              placeholder="مثال: ۶×۳ متر"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* بودجه */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">حداقل بودجه (تومان)</label>
              <input
                type="number"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                placeholder="مثلاً ۵۰٬۰۰۰٬۰۰۰"
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">حداکثر بودجه (تومان)</label>
              <input
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="مثلاً ۱۲۰٬۰۰۰٬۰۰۰"
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* مهلت ارسال پیشنهاد */}
          <div>
            <label className="block text-sm font-medium mb-1">مهلت دریافت پیشنهاد</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* استان و شهر */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">استان</label>
              <input
                type="text"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">شهر</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* فوری بودن */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isUrgent"
              checked={isUrgent}
              onChange={(e) => setIsUrgent(e.target.checked)}
              className="w-4 h-4"
            />
            <label htmlFor="isUrgent" className="text-sm">
              این درخواست فوری است
            </label>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {loading ? "در حال ثبت..." : "ثبت درخواست"}
          </button>
        </form>
      </div>
    </div>
  );
}