import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "غرفه‌بازار | مارکت‌پلیس طراحی و ساخت غرفه",
  description: "پلتفرم ارتباط غرفه‌داران و شرکت‌های طراحی و ساخت غرفه نمایشگاهی",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-gray-50 antialiased">
        {children}
      </body>
    </html>
  );
}