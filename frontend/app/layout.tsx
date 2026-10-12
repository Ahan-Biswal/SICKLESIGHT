import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fira_Code } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const firaCode = Fira_Code({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-telemetry",
  weight: ["400", "500", "600", "700"],
});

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
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${firaCode.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-sky-500 selection:text-white transition-colors duration-200 font-sans">
        <script
          dangerouslySetInnerHTML={{
            __html: `try{fetch("https://sicklesight-api.onrender.com/api/health",{mode:"no-cors"}).catch(()=>{})}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  );
}

