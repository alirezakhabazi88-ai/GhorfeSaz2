"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type ProjectFile = {
  id: string;
  file_url: string;
  file_name: string | null;
  created_at: string;
};

export default function ProjectFilesPage() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchFiles = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data: project } = await supabase
      .from("projects")
      .select("id")
      .eq("id", id)
      .eq("exhibitor_id", user.id)
      .single();

    if (!project) {
      setError("پروژه یافت نشد");
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from("project_files")
      .select("id, file_url, file_name, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false });

    if (data) setFiles(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchFiles();
  }, [id]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage("");
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const fileExt = file.name.split(".").pop();
    const fileName = `${id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("project-files")
      .upload(fileName, file);

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("project-files")
      .getPublicUrl(fileName);

    const { error: insertError } = await supabase.from("project_files").insert({
      project_id: id as string,
      uploaded_by: user.id,
      file_url: urlData.publicUrl,
      file_name: file.name,
    });

    if (insertError) {
      setError(insertError.message);
    } else {
      setMessage("فایل با موفقیت آپلود شد");
      await fetchFiles();
    }

    setUploading(false);
  };

  const handleDelete = async (fileId: string) => {
    await supabase.from("project_files").delete().eq("id", fileId);
    await fetchFiles();
  };

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;
  if (error && files.length === 0 && !message)
    return <div className="p-8 text-center text-red-600">{error}</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href={`/exhibitor/projects/${id}`} className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">فایل‌های پروژه</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-white rounded-xl border p-6">
          <label className="block text-sm font-medium mb-2">آپلود فایل جدید</label>
          <input
            type="file"
            onChange={handleUpload}
            disabled={uploading}
            className="block w-full text-sm"
          />
          {uploading && <p className="text-sm text-blue-600 mt-2">در حال آپلود...</p>}
          {message && <p className="text-sm text-green-600 mt-2">{message}</p>}
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold mb-4">فایل‌های آپلود شده</h2>
          {files.length === 0 ? (
            <p className="text-gray-500 text-sm">هنوز فایلی آپلود نشده است.</p>
          ) : (
            <div className="space-y-2">
              {files.map((f) => (
                <div
                  key={f.id}
                  className="flex justify-between items-center border rounded-lg p-3"
                >
                  <a
                    href={f.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {f.file_name || "فایل"}
                  </a>
                  <button
                    onClick={() => handleDelete(f.id)}
                    className="text-xs text-red-600 hover:underline"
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