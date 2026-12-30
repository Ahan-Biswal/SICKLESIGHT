import type { Metadata } from "next";
import "./product.css";
import { SickleSightShowcase } from "./SickleSightShowcase";

export const metadata: Metadata = {
  title: "SickleSight | Peripheral Blood Smear Screening",
  description:
    "Download SickleSight for Android to screen peripheral blood smears for Sickle Cell Anemia with quality checks and two-page clinical reports.",
};

export default function ProductPage() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600&display=swap"
      />
      <SickleSightShowcase />
    </>
  );
}
