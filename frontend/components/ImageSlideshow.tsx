"use client";

import { useEffect, useState } from "react";

const slides = [
  {
    src: "/images/lab-scientist.jpg",
    alt: "Black laboratory scientist handling a sample",
    title: "Laboratory services",
    description: "Careful sample handling by trained professionals",
  },
  {
    src: "/images/ultrasound-scan.jpg",
    alt: "Ultrasound scanning equipment",
    title: "Ultrasound",
    description: "Imaging to support clinical assessment",
  },
  {
    src: "/images/ct-machine.jpg",
    alt: "CT scanner in a modern imaging room",
    title: "CT scanning",
    description: "Detailed cross-sectional imaging",
  },
  {
    src: "/images/xray-machine.jpg",
    alt: "X-ray machine in a radiology room",
    title: "X-ray imaging",
    description: "Diagnostic imaging services",
  },
  {
    src: "/images/xray-technician.png",
    alt: "Black radiography professional operating an X-ray machine",
    title: "Radiography team",
    description: "Skilled staff supporting diagnostic imaging",
  },
  {
    src: "/images/eye-doctor.jpg",
    alt: "Black female eye-care professional wearing glasses",
    title: "Eye care",
    description: "Professional vision and eye-health checks",
  },
  {
    src: "/images/eye-doctor-2.jpg",
    alt: "Black male healthcare professional",
    title: "Care from our team",
    description: "Qualified professionals supporting your health",
  },
  {
    src: "/images/dentist.jpg",
    alt: "Black dentist caring for a patient",
    title: "Dental care",
    description: "Oral health assessments and care",
  },
  {
    src: "/images/frontdesk.jpg",
    alt: "Black front-desk professional assisting a caller",
    title: "A warm welcome",
    description: "Our team is ready to help with your visit",
  },
  {
    src: "/images/xray-patient.jpg",
    alt: "Patient positioned for an X-ray examination",
    title: "X-ray examination",
    description: "Imaging carried out by trained professionals",
  },
  {
    src: "/images/sample-tubes.jpg",
    alt: "Laboratory sample tubes prepared for testing",
    title: "Laboratory samples",
    description: "Samples prepared for diagnostic testing",
  },
  {
    src: "/images/sample-collection.jpg",
    alt: "Black healthcare professional taking a blood sample from a patient",
    title: "Sample collection",
    description: "Professional sample collection in a clinical setting",
  },
  {
    src: "/images/health-screening.jpg",
    alt: "Blood-pressure check during a health screening",
    title: "Health screening",
    description: "Routine checks to support a broader picture of health",
  },
  {
    src: "/images/endoscopy.jpg",
    alt: "Black clinical professional assisting with an endoscopy procedure",
    title: "Endoscopy",
    description: "A clinician uses a flexible camera to examine inside the body",
  },
  {
    src: "/images/spirometry.jpg",
    alt: "Spirometry test results on a computer monitor",
    title: "Spirometry",
    description: "A breathing test measures how much and how quickly you breathe out",
  },
] as const;

export default function ImageSlideshow() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (isPaused || isHovered || isFocused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isFocused, isHovered, isPaused, prefersReducedMotion]);

  const moveSlide = (offset: number) => {
    setActiveIndex((current) => (current + offset + slides.length) % slides.length);
  };
  const slide = slides[activeIndex];

  return (
    <div
      className="image-slideshow"
      role="region"
      aria-roledescription="carousel"
      aria-label="Malens diagnostic and healthcare services"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <figure key={slide.src} className="slideshow-slide" aria-label={`Slide ${activeIndex + 1} of ${slides.length}`}>
        <img src={slide.src} alt={slide.alt} />
        <figcaption>
          <strong>{slide.title}</strong>
          <span>{slide.description}</span>
        </figcaption>
      </figure>
      <div className="slideshow-controls">
        <div className="slideshow-buttons">
          <button type="button" aria-label="Previous slide" onClick={() => moveSlide(-1)}>‹</button>
          <button
            type="button"
            className="slideshow-toggle"
            aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setIsPaused((paused) => !paused)}
          >
            {isPaused ? "Play" : "Pause"}
          </button>
          <button type="button" aria-label="Next slide" onClick={() => moveSlide(1)}>›</button>
        </div>
        <div className="slideshow-dots" aria-label="Choose a slide">
          {slides.map((item, index) => (
            <button
              type="button"
              key={item.src}
              className={index === activeIndex ? "active" : ""}
              aria-label={`Show slide ${index + 1}: ${item.title}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
