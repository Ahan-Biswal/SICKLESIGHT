import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";

const plusJakartaSans = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  display: "swap",
  variable: "--font-sans",
  weight: "300 800",
});

const firaCode = localFont({
  src: "./fonts/fira-code.woff2",
  display: "swap",
  variable: "--font-telemetry",
  weight: "400 700",
});

export const metadata: Metadata = {
  title: "SickleSight |  Vision & Erythrocyte Morphology AI",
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
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#FAF8F5] text-[#2C221E] antialiased selection:bg-[#C81E32] selection:text-[#FAF8F5] transition-colors duration-200 font-sans">
        {children}
        {process.env.NODE_ENV === "development" && (
          <Script src="http://127.0.0.1:3099/overlay.js" strategy="afterInteractive" />
        )}
      </body>
    </html>
  );
}

