"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type PortfolioItem = {
  id: string;
  title: string;
  description: string | null;
  year: number | null;
  exhibition_name: string | null;
  image_urls: string[] | null;
};

export default function CompanyPortfolioPage() {
  const supabase = createClient();
  const router = useRouter();

  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [year, setYear] = useState("");
  const [exhibitionName, setExhibitionName] = useState("");

  const fetchItems = async () => {
    const { data: { user } } = await supabase.auth.getUser();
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

    const { data } = await supabase
      .from("company_portfolio")
      .select("id, title, description, year, exhibition_name, image_urls")
      .eq("company_id", company.id)
      .order("created_at", { ascending: false });

    if (data) setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !title.trim()) return;

    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("company_portfolio").insert({
      company_id: companyId,
      title: title.trim(),
      description: description.trim() || null,
      year: year ? Number(year) : null,
      exhibition_name: exhibitionName.trim() || null,
      image_urls: [],
    });

    if (error) {
      setMessage(error.message);
    } else {
      setTitle("");
      setDescription("");
      setYear("");
      setExhibitionName("");
      setMessage("نمونه‌کار اضافه شد");
      await fetchItems();
    }

    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("company_portfolio").delete().eq("id", id);
    await fetchItems();
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">نمونه‌کارها</h1>
          <Link href="/company/dashboard" className="text-sm text-gray-500 hover:text-blue-600">
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* فرم افزودن */}
        <form onSubmit={handleAdd} className="bg-white rounded-xl border p-6 space-y-4">
          <h2 className="font-semibold">افزودن نمونه‌کار</h2>

          <div>
            <label className="block text-sm mb-1">عنوان</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="مثلاً: غرفه شرکت الف در نمایشگاه تهران"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">توضیحات</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1">سال</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="۱۴۰۳"
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">نام نمایشگاه</label>
              <input
                type="text"
                value={exhibitionName}
                onChange={(e) => setExhibitionName(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {message && <p className="text-sm text-blue-600">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "در حال افزودن..." : "افزودن"}
          </button>
        </form>

        {/* لیست */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold mb-4">نمونه‌کارهای ثبت‌شده</h2>

          {items.length === 0 ? (
            <p className="text-gray-500 text-sm">هنوز نمونه‌کاری ثبت نشده است.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-start border rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium">{item.title}</p>
                    {item.exhibition_name && (
                      <p className="text-sm text-gray-500">{item.exhibition_name}</p>
                    )}
                    {item.year && (
                      <p className="text-xs text-gray-400">سال {item.year}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    حذف
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}