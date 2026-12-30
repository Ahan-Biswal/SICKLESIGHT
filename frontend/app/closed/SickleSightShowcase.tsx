"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Download } from "lucide-react";

const ANDROID_RELEASE_URL =
  "https://github.com/Ahan-Biswal/SICKLESIGHT/releases/latest/download/SickleSight-v1.0.0.apk";
const RELEASES_PAGE_URL =
  "https://github.com/Ahan-Biswal/SICKLESIGHT/releases";

export function SickleSightShowcase() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !rootRef.current) return;

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Gentle hero settle from visible default (no hidden blank rest state)
      gsap.from(".ss-hero-anim", {
        y: 18,
        opacity: 0.85,
        duration: 0.75,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "transform,opacity",
      });

      // Scroll-scrubbed lens depth drift inside the hero stage
      gsap.to(".ss-hero-img", {
        scale: 1.06,
        yPercent: 4,
        ease: "none",
        scrollTrigger: {
          trigger: ".ss-hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Scroll-linked subtle parallax on optical plates in the story chapter
      gsap.utils.toArray<HTMLElement>(".ss-parallax-img").forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 1.06, yPercent: -3 },
          {
            scale: 1.0,
            yPercent: 3,
            ease: "none",
            scrollTrigger: {
              trigger: el.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });

      // Gentle entrance on stages & validation strip
      gsap.utils.toArray<HTMLElement>(".ss-reveal-block").forEach((block) => {
        gsap.from(block, {
          y: 22,
          opacity: 0.82,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: block,
            start: "top 86%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={rootRef} className="ss-page">
      {/* Minimal Edge-Aligned Header */}
      <header className="ss-nav">
        <div className="ss-container ss-nav-inner">
          <a href="#top" className="ss-brand" aria-label="SickleSight home">
            <Image
              src="/logo.svg"
              alt=""
              width={34}
              height={26}
              priority
            />
            <span className="ss-wordmark">
              <span className="ss-wm-sickle">SICKLE</span>
              <span className="ss-wm-sight">SIGHT</span>
            </span>
          </a>

          <a href={ANDROID_RELEASE_URL} className="ss-btn-nav">
            Download
          </a>
        </div>
      </header>

      <main id="top">
        {/* Hero Stage */}
        <section className="ss-hero">
          <div className="ss-container ss-hero-grid">
            <div className="ss-hero-copy">
              <h1 className="ss-h1 ss-hero-anim">
                Microscopy, distilled to a single frame.
              </h1>
              <p className="ss-hero-lede ss-hero-anim">
                Screen blood smears for Sickle Cell Anemia with quality checks
                and reports.
              </p>
              <div className="ss-actions ss-hero-anim">
                <a href={ANDROID_RELEASE_URL} className="ss-btn-primary">
                  <Download size={18} strokeWidth={2} aria-hidden="true" />
                  <span>Download for Android</span>
                </a>
                <a href="#download" className="ss-btn-secondary">
                  Windows coming soon
                </a>
              </div>
              <p className="ss-hero-meta ss-hero-anim">
                Android 8.0 or later. Version 1.0.0, 39&nbsp;MB installer.
              </p>
            </div>

            <div className="ss-hero-visual ss-hero-anim">
              <img
                src="/product/hero-optics.jpg"
                alt="Floating glass microscope lens ring framing a teal biconcave disc and a crimson crescent"
                width={1200}
                height={900}
                fetchPriority="high"
                className="ss-hero-img"
              />
            </div>
          </div>
        </section>

        {/* Pinned Optical Chapter */}
        <section id="instrument" className="ss-section ss-section-warm">
          <div className="ss-container ss-chapter-grid">
            <div className="ss-chapter-sticky">
              <h2 className="ss-h2">
                Built to ignore the rim and read the cell.
              </h2>
              <p className="ss-prose">
                Every smear moves through four quiet stages before a screening
                report reaches your hand.
              </p>
              <ol className="ss-stage-list">
                <li className="ss-stage-item ss-reveal-block">
                  <div className="ss-stage-body">
                    <h3 className="ss-h3">Capture</h3>
                    <p className="ss-prose">
                      Align the microscope eyepiece inside the live camera ring
                      or select an existing smear photograph.
                    </p>
                  </div>
                </li>
                <li className="ss-stage-item ss-reveal-block">
                  <div className="ss-stage-body">
                    <h3 className="ss-h3">Quality gate</h3>
                    <p className="ss-prose">
                      Checks focus, brightness, stain visibility, cell count,
                      and clumping in plain language before screening.
                    </p>
                  </div>
                </li>
                <li className="ss-stage-item ss-reveal-block">
                  <div className="ss-stage-body">
                    <h3 className="ss-h3">Isolate</h3>
                    <p className="ss-prose">
                      Steps inward from distorted bezel edges, splits touching
                      pairs, and excludes rounded ovalocytes.
                    </p>
                  </div>
                </li>
                <li className="ss-stage-item ss-reveal-block">
                  <div className="ss-stage-body">
                    <h3 className="ss-h3">Report</h3>
                    <p className="ss-prose">
                      Exports a two-page A4 screening report with reference
                      ranges, marked cell overlays, and flagged crops.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <div className="ss-chapter-media">
              <figure className="ss-figure ss-reveal-block">
                <div className="ss-frame-wide">
                  <img
                    src="/product/optical-dish.jpg"
                    alt="Crystal optical dish separating frosted teal discs from one curved crimson crescent"
                    width={1200}
                    height={800}
                    loading="lazy"
                    className="ss-parallax-img"
                  />
                </div>
                <figcaption className="ss-caption">
                  Separating healthy discocytes from pointed crescent
                  morphology across each microscope field.
                </figcaption>
              </figure>

              <figure className="ss-figure ss-reveal-block">
                <div className="ss-frame-wide">
                  <img
                    src="/samples/sickle_sample.jpg"
                    alt="Stained peripheral blood smear showing normal and elongated sickled red blood cells"
                    width={1200}
                    height={800}
                    loading="lazy"
                    className="ss-parallax-img"
                  />
                </div>
                <figcaption className="ss-caption">
                  Reference peripheral blood smear from the validation corpus,
                  analyzed inside the inner optical field.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Validation Ledger */}
        <section id="validation" className="ss-section">
          <div className="ss-container">
            <div className="ss-ledger-head ss-reveal-block">
              <h2 className="ss-h2">
                Measured on 1,808 blood smears across three public corpora.
              </h2>
              <p className="ss-prose">
                Five-fold cross-validation of the calibrated LightGBM model
                using 25 shape and tip-curvature measurements.
              </p>
            </div>

            <div className="ss-stat-strip ss-reveal-block">
              <div className="ss-stat">
                <span className="ss-stat-num">92.09%</span>
                <span className="ss-stat-label">Balanced accuracy</span>
              </div>
              <div className="ss-stat">
                <span className="ss-stat-num">92.15%</span>
                <span className="ss-stat-label">Sensitivity</span>
              </div>
              <div className="ss-stat">
                <span className="ss-stat-num">92.03%</span>
                <span className="ss-stat-label">Specificity</span>
              </div>
              <div className="ss-stat">
                <span className="ss-stat-num">0.9741</span>
                <span className="ss-stat-label">ROC-AUC score</span>
              </div>
            </div>

            <div className="ss-dataset-note ss-reveal-block">
              <div className="ss-dataset-col">
                <p className="ss-dataset-name">Kaggle Sickle Cell Dataset</p>
                <p className="ss-dataset-desc">
                  Leishman and Field&apos;s stained blood smears from Eastern
                  Uganda captured through mobile optics.
                </p>
              </div>
              <div className="ss-dataset-col">
                <p className="ss-dataset-name">Chula-RBC-12</p>
                <p className="ss-dataset-desc">
                  Multi-class red blood cell morphology benchmark from
                  Chulalongkorn University at 1000× magnification.
                </p>
              </div>
              <div className="ss-dataset-col">
                <p className="ss-dataset-name">ErythrocytesIDB</p>
                <p className="ss-dataset-desc">
                  Giemsa-stained sickle cell peripheral blood smears from
                  Santiago de Cuba.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Download Section */}
        <section id="download" className="ss-section ss-section-warm">
          <div className="ss-container ss-download-grid">
            <div className="ss-reveal-block">
              <h2 className="ss-h2">Bring SickleSight to the bench.</h2>
              <p className="ss-prose" style={{ marginTop: "var(--space-md)" }}>
                Install the Android app today for direct eyepiece screening. The
                Windows desktop edition follows next.
              </p>

              <table className="ss-platform-table">
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Package</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Android 8.0+</td>
                    <td>Android package (39&nbsp;MB)</td>
                    <td>
                      <a href={ANDROID_RELEASE_URL} className="ss-text-link">
                        Download v1.0.0
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td>Windows 10/11</td>
                    <td>Installer (.exe)</td>
                    <td>
                      <span className="ss-muted-state">Coming soon</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <ol className="ss-install-list">
                <li>Download the Android APK directly onto your phone.</li>
                <li>
                  Open the file and permit installation from your browser when
                  asked.
                </li>
                <li>
                  Enter patient details, capture a smear through the eyepiece,
                  and export the report.
                </li>
              </ol>
            </div>

            <figure className="ss-figure ss-reveal-block">
              <div className="ss-frame-wide">
                <img
                  src="/product/prism-device.jpg"
                  alt="Minimalist titanium smartphone hovering beside a crystal prism casting soft daylight light"
                  width={1200}
                  height={800}
                  loading="lazy"
                  className="ss-parallax-img"
                />
              </div>
            </figure>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="ss-footer">
        <div className="ss-container ss-footer-inner">
          <div>
            <span className="ss-wordmark">
              <span className="ss-wm-sickle">SICKLE</span>
              <span className="ss-wm-sight">SIGHT</span>
            </span>
            <div className="ss-footer-links">
              <a
                href={RELEASES_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Releases
              </a>
              <a href="#validation">Validation</a>
              <a href="#download">Download</a>
            </div>
          </div>

          <p className="ss-disclaimer">
            Medical screening notice: SickleSight is a visual screening aid and
            does not replace a medical diagnosis. Positive or uncertain results
            require review by a qualified healthcare professional alongside
            standard laboratory tests such as HPLC or hemoglobin
            electrophoresis.
          </p>
        </div>
      </footer>
    </div>
  );
}
