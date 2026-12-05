import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* هدر ساده */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-600">غرفه بازار</h1>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-100"
            >
              ورود
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              ثبت‌نام
            </Link>
          </div>
        </div>
      </header>

      {/* بخش اصلی */}
      <main className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-4xl font-bold mb-4">
          مارکت‌پلیس طراحی و ساخت غرفه نمایشگاهی
        </h2>
        <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
          غرفه‌داران درخواست ثبت می‌کنند، شرکت‌های طراحی و ساخت پیشنهاد قیمت می‌دهند.
        </p>

        <div className="flex justify-center gap-4">
          <Link
            href="/register"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            شروع کنید
          </Link>
        </div>
      </main>
    </div>
  );
}