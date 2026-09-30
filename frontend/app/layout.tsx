import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SickleSight | Clinical Hematology Vision & Erythrocyte Morphology AI",
  description:
    "Clinical-grade automated erythrocyte morphology analysis and Sickle Cell screening platform using computer vision and ensemble machine learning.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-sky-500 selection:text-white transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}

