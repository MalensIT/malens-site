"use client";

import { FormEvent, useEffect, useState } from "react";

type ContactResponse = { detail?: string; reference?: string };

function messageFrom(result: ContactResponse, fallback: string) {
  return typeof result.detail === "string" ? result.detail : fallback;
}

export function AppointmentForm() {
  const [service, setService] = useState("");
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const requestedService = new URLSearchParams(window.location.search).get("service");
    if (requestedService) setService(requestedService.slice(0, 90));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const payload = {
      ...values,
      service: String(values.service ?? ""),
      message: "Appointment request. Please contact me to arrange a branch and time.",
      submission_type: "appointment",
    };

    setSending(true);
    setStatus("Sending your appointment request...");
    setIsError(false);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let result: ContactResponse;
      try {
        result = await response.json();
      } catch {
        throw new Error("The server returned an invalid response. Please call or email our team.");
      }
      if (!response.ok) throw new Error(messageFrom(result, "Please check your details and try again."));
      const reference = typeof result.reference === "string" ? result.reference : "";
      if (!/^AP-[A-F0-9]{16}$/.test(reference)) {
        form.reset();
        setService("");
        throw new Error("Your request was received, but a valid reference number was not returned. Please contact Malens before submitting again.");
      }
      form.reset();
      setService("");
      setStatus(`Your appointment request has been received. Reference: ${reference}. Keep this number if you contact us. Our team will contact you to arrange a branch and time. Your appointment is not confirmed until our team follows up.`);
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : "We couldn't send your request. Please call or email our team.");
      setIsError(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="contact-section"><div className="container contact-layout">
      <div className="contact-form-card">
        <span className="eyebrow">Appointment request</span><h2>How can we contact you?</h2>
        <p className="contact-intro">This is a request, not a confirmed appointment. Our team will follow up to arrange your branch and appointment time.</p>
        <form onSubmit={submit}>
          <div className="contact-trap" aria-hidden="true"><label>Leave this field empty<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
          <div className="contact-form-grid">
            <label>Your name<input name="name" type="text" autoComplete="name" maxLength={100} required /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></label>
            <label className="contact-wide">Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label className="contact-wide">Service or test<input name="service" type="text" maxLength={90} placeholder="What would you like an appointment for?" required value={service} onChange={(event) => setService(event.target.value)} /></label>
          </div>
          <button className="btn btn-red" type="submit" disabled={sending}>{sending ? "Sending..." : "Send appointment request"}</button>
          <p className="contact-form-note">Please don’t include symptoms, diagnoses, test results, or other sensitive medical information.</p>
          <p className={`contact-status${isError ? " error" : ""}`} role="status" aria-live="polite">{status}</p>
        </form>
      </div>
      <aside className="contact-info-card">
        <span className="eyebrow">Need help now?</span><h2>Talk to our team.</h2>
        <div className="contact-detail"><span>Call our team</span><a href="tel:+2348150802089">+234 815 080 2089</a><a href="tel:+2349167673101">+234 916 767 3101</a></div>
        <div className="contact-detail"><span>Email</span><a href="mailto:malensdiagnosticsolutions16@gmail.com">malensdiagnosticsolutions16@gmail.com</a></div>
        <a className="btn btn-light" href="/locations">View all locations</a>
      </aside>
    </div></section>
  );
}

export function ContactEnquiryForm() {
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [sending, setSending] = useState(false);
  const [service, setService] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  useEffect(() => {
    const packageName = new URLSearchParams(window.location.search).get("package");
    if (packageName) setService(packageName.slice(0, 120));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) || "").trim();
    const whatsappText = [
      "Hello Malens, I have an enquiry from your website.",
      `Name: ${value("name")}`,
      `Email: ${value("email")}`,
      `Phone: ${value("phone") || "Not provided"}`,
      `Preferred area: ${value("area") || "Not specified"}`,
      `Test or package: ${value("service") || "Not specified"}`,
      "",
      "Message:",
      value("message"),
    ].join("\n");
    const whatsappUrl = `https://wa.me/2349167673101?text=${encodeURIComponent(whatsappText)}`;
    const whatsappWindow = window.open("about:blank", "_blank");
    setWhatsappUrl("");
    setSending(true);
    setStatus("Saving your enquiry...");
    setIsError(false);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data.entries())),
      });
      let result: ContactResponse;
      try {
        result = await response.json();
      } catch {
        throw new Error("The server returned an invalid response. Please email or call our team.");
      }
      if (!response.ok) throw new Error(messageFrom(result, "Please check your details and try again."));
      form.reset();
      setService("");
      setWhatsappUrl(whatsappUrl);
      setStatus("Your enquiry was saved. WhatsApp is opening; tap Send there to message our team.");
      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.opener = null;
        whatsappWindow.location.href = whatsappUrl;
      } else {
        setStatus("Your enquiry was saved. Continue to WhatsApp and tap Send to message our team.");
      }
    } catch (reason) {
      if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
      setWhatsappUrl(whatsappUrl);
      setStatus(reason instanceof Error ? reason.message : "We couldn't save your enquiry.");
      setIsError(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="contact-section"><div className="container contact-layout">
      <div className="contact-form-card">
        <span className="eyebrow">Send an enquiry</span><h2>How can we help?</h2>
        <p className="contact-intro">Fill in the details, then continue to WhatsApp to send your enquiry to our team.</p>
        <form onSubmit={submit}>
          <div className="contact-trap" aria-hidden="true"><label>Leave this field empty<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
          <div className="contact-form-grid">
            <label>Your name<input name="name" type="text" autoComplete="name" maxLength={100} required /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label>Phone number <span className="optional">(optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
            <label>Preferred area<select name="area"><option value="">Not sure yet</option><option>Ikorodu</option><option>Lekki</option></select></label>
            <label className="contact-wide">Test or package<input name="service" type="text" maxLength={120} placeholder="What would you like to ask about?" value={service} onChange={(event) => setService(event.target.value)} /></label>
            <label className="contact-wide">Your message<textarea name="message" rows={5} maxLength={1500} required placeholder="How can our team help?" /></label>
          </div>
          <button className="btn btn-red" type="submit" disabled={sending}>{sending ? "Saving..." : "Continue to WhatsApp"}</button>
          <p className="contact-form-note">Your enquiry is saved on our server, then WhatsApp opens with the details filled in. Tap Send in WhatsApp to message us. Please don't include sensitive medical information.</p>
          <p className={`contact-status${isError ? " error" : ""}`} role="status" aria-live="polite">
            {status}{whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"> Open WhatsApp</a>}
          </p>
        </form>
      </div>
      <aside className="contact-info-card">
        <span className="eyebrow">Get in touch</span><h2>We are just a call away.</h2>
        <div className="contact-detail"><span>Call our team</span><a href="tel:+2348150802089">+234 815 080 2089</a><a href="tel:+2349167673101">+234 916 767 3101</a></div>
        <div className="contact-detail"><span>Email</span><a href="mailto:malensdiagnosticsolutions16@gmail.com">malensdiagnosticsolutions16@gmail.com</a></div>
        <div className="contact-detail"><span>Visit us</span><p>Six centres across Ikorodu and Lekki, Lagos.</p></div>
        <a className="btn btn-light" href="/locations">View all locations</a>
      </aside>
    </div></section>
  );
}
