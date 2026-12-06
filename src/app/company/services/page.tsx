"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Service = {
  id: string;
  service_type: string;
  description: string | null;
};

export default function CompanyServicesPage() {
  const supabase = createClient();
  const router = useRouter();

  const [services, setServices] = useState<Service[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [serviceType, setServiceType] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fetchServices = async () => {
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
      .from("company_services")
      .select("id, service_type, description")
      .eq("company_id", company.id)
      .order("created_at", { ascending: false });

    if (data) setServices(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !serviceType.trim()) return;

    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("company_services").insert({
      company_id: companyId,
      service_type: serviceType.trim(),
      description: description.trim() || null,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setServiceType("");
      setDescription("");
      setMessage("خدمت اضافه شد");
      await fetchServices();
    }

    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("company_services").delete().eq("id", id);
    await fetchServices();
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">خدمات شرکت</h1>
          <Link href="/company/dashboard" className="text-sm text-gray-500 hover:text-blue-600">
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* فرم افزودن */}
        <form onSubmit={handleAdd} className="bg-white rounded-xl border p-6 space-y-4">
          <h2 className="font-semibold">افزودن خدمت جدید</h2>

          <div>
            <label className="block text-sm mb-1">نوع خدمت</label>
            <input
              type="text"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              required
              placeholder="مثلاً: طراحی غرفه، ساخت غرفه، دکوراسیون"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">توضیحات (اختیاری)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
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

        {/* لیست خدمات */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold mb-4">خدمات ثبت‌شده</h2>

          {services.length === 0 ? (
            <p className="text-gray-500 text-sm">هنوز خدمتی ثبت نشده است.</p>
          ) : (
            <div className="space-y-3">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="flex justify-between items-start border rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium">{s.service_type}</p>
                    {s.description && (
                      <p className="text-sm text-gray-500 mt-0.5">{s.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(s.id)}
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