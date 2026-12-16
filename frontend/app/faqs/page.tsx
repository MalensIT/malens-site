import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Frequently Asked Questions About Scans, Tests & Clinic Services",
  description:
    "Find answers to common questions about diagnostic scans, laboratory tests, eye and dental care, appointments and Malens Diagnostics centres in Ikorodu and Lekki, Lagos.",
  alternates: { canonical: "/faqs" },
  openGraph: {
    title: "Frequently Asked Questions | Malens Diagnostics",
    description:
      "Helpful answers about medical scans, laboratory tests, appointments and our diagnostic centres in Lagos.",
    url: "/faqs",
  },
};

const groups = [
  {
    title: "Scans & diagnostic imaging",
    intro: "Understand common imaging tests and what to expect before your visit.",
    items: [
      ["What is an ultrasound scan?", "An ultrasound scan uses high-frequency sound waves to create images of structures inside the body. It does not use ionising radiation. The type of scan and the area being examined depend on your clinician’s request."],
      ["Do I need to prepare before an ultrasound?", "Preparation depends on the type of ultrasound. Some examinations may require a full bladder or a period without food, while others need no special preparation. Please follow the instructions given when you book or contact the centre before your appointment."],
      ["What is the difference between a CT scan and an MRI?", "A CT scan uses X-rays to create detailed cross-sectional images. An MRI uses a strong magnetic field and radio waves. The most suitable examination depends on the medical question, your history and the clinician’s request."],
      ["Is a CT scan painful?", "The scan itself is usually painless. You may need to lie still on a table, and some CT examinations use contrast material. Tell the team about allergies, previous reactions to contrast, pregnancy or any relevant medical condition before the examination."],
      ["Do X-rays use radiation?", "Yes. X-rays use a small amount of ionising radiation to produce images. The team will use the examination only when appropriate and follow safety procedures to keep exposure as low as reasonably achievable. Tell staff if you are or may be pregnant."],
      ["What is a mammogram?", "A mammogram is an X-ray examination of the breast. It can be used for breast screening or to investigate a breast concern. Your clinician can advise which type of mammogram is appropriate."],
      ["How long does a scan take?", "The time varies by examination and whether preparation or contrast is required. When booking, ask our team for the expected appointment duration for your specific test."],
      ["Can I eat or drink before a scan?", "It depends on the examination. Some scans require fasting, while others do not. Do not assume that fasting is necessary; confirm the preparation instructions for your specific appointment."],
    ],
  },
  {
    title: "Laboratory tests & results",
    intro: "General information about giving samples and receiving laboratory results.",
    items: [
      ["Do all laboratory tests require fasting?", "No. Many tests do not require fasting, but some do. Follow the instructions provided for the exact test and tell the team about any medication you take. Do not stop prescribed medication unless your clinician tells you to."],
      ["What is a full blood count (FBC)?", "A full blood count is a blood test that measures different types of blood cells, including red cells, white cells and platelets. It can help clinicians assess several aspects of health, but it does not diagnose every condition on its own."],
      ["What is an MCS test?", "MCS means microscopy, culture and sensitivity. A sample is examined for signs of infection, cultured where appropriate to identify microorganisms, and tested to help determine which antimicrobial medicines may work against them."],
      ["How long will my laboratory results take?", "Turnaround time depends on the test, the sample and whether further analysis is needed. Our team will advise you of the expected timeframe when your sample is received. Some specialised tests may take longer."],
      ["Can someone else collect my result for me?", "Please contact the centre where your test was done to confirm its result-collection and identity-verification requirements. Medical results are confidential and may only be released through an approved process."],
      ["Can I understand my results without seeing a doctor?", "A laboratory result should be interpreted alongside your symptoms, medical history and other findings. Please discuss your report with a qualified healthcare professional rather than relying on a single value or reference range."],
    ],
  },
  {
    title: "Eye & dental care",
    intro: "Answers to common questions about routine eye and dental services.",
    items: [
      ["How often should I have an eye examination?", "The right interval depends on your age, vision, health and risk factors. If you notice a change in vision, eye pain, flashes, sudden floaters or sudden loss of vision, seek prompt professional assessment rather than waiting for a routine check."],
      ["What are common signs that I may need glasses?", "Blurred distance or near vision, squinting, headaches during visual tasks and eye strain can be reasons to arrange an eye examination. Only an eye-care professional can determine whether glasses are needed."],
      ["What is scaling and polishing?", "Scaling removes hardened deposits (tartar) from the teeth, while polishing helps smooth the tooth surfaces. Your dental professional can advise how often it is appropriate based on your oral health."],
      ["Does tooth extraction hurt?", "The area is usually numbed with local anaesthetic, so you should not feel sharp pain during the procedure, although pressure may be felt. The dentist will explain the procedure, risks and aftercare based on your individual situation."],
      ["How often should I visit the dentist?", "Regular dental check-ups help identify problems early. The recommended interval varies according to your oral health, risk factors and your dentist’s advice."],
      ["Can I book an eye or dental appointment?", "Yes. Use the website’s appointment or contact page to send an enquiry. Our team can help confirm the service, available centre and appointment details."],
    ],
  },
  {
    title: "Appointments, locations & services",
    intro: "Practical information for planning a visit to a Malens centre.",
    items: [
      ["How do I book an appointment at Malens?", "You can send an appointment request through our online appointment page or contact our team. Please include the test or service requested and your preferred centre so the team can guide you."],
      ["Where are Malens centres located?", "Malens has centres in Ikorodu and Lekki, Lagos. Visit our Locations page for the branch addresses and directions."],
      ["Are all tests available at every Malens branch?", "Not necessarily. Service availability may differ by centre and can change. Please confirm that your requested test or service is available at your preferred branch before visiting."],
      ["Do I need a doctor’s request for a scan or test?", "Some examinations require a clinician’s request, while requirements vary by service and clinical circumstances. Contact our team with the test name so we can explain what is needed before your visit."],
      ["What should I bring for my appointment?", "Bring any referral or test request, relevant previous reports or images, and the information provided when you booked. For some examinations, additional preparation or documents may be needed."],
      ["How can I contact Malens Diagnostics?", "Use the Contact page on this website to send an enquiry or find our contact details. For a specific test, include the test name and your preferred branch so we can direct your enquiry appropriately."],
    ],
  },
];


const faqStructuredData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: groups.flatMap((group) =>
    group.items.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer,
      },
    }))
  ),
};

export default function FAQsPage() {
  const totalQuestions = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <main className="faq-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <section className="page-head faq-hero">
        <div className="container">
          <div className="faq-hero-copy">
            <span className="eyebrow">Here to help</span>
            <h1>Frequently asked questions</h1>
            <p className="lead">
              Clear, practical answers to common questions about diagnostic tests,
              scans, eye and dental care, and visiting a Malens centre.
            </p>
            <div className="faq-hero-meta">
              <span>{totalQuestions} helpful answers</span>
              <span>•</span>
              <span>Four topic areas</span>
            </div>
          </div>
        </div>
      </section>

      <section className="faq-content-section">
        <div className="container">
          <div className="faq-intro">
            <div>
              <span className="eyebrow">Find what you need</span>
              <h2>Answers, made easier</h2>
              <p>Choose a topic below and open any question to read the answer.</p>
            </div>
            <Link className="btn btn-ghost" href="/services">Explore our services</Link>
          </div>

          <div className="faq-groups">
            {groups.map((group, index) => (
              <section className="faq-group" key={group.title} aria-labelledby={`faq-group-${index}`}>
                <div className="faq-group-heading">
                  <span className="faq-group-number">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h2 id={`faq-group-${index}`}>{group.title}</h2>
                    <p>{group.intro}</p>
                  </div>
                </div>
                <div className="faq-list">
                  {group.items.map(([question, answer]) => (
                    <details className="faq-item" key={question}>
                      <summary>{question}</summary>
                      <div className="faq-answer"><p>{answer}</p></div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <aside className="faq-medical-note">
            <strong>A note about medical information</strong>
            <p>
              These answers provide general information and are not a substitute
              for a consultation, diagnosis or personalised medical advice.
              Preparation instructions vary by test and individual circumstances.
              Please follow the guidance from your referring clinician and our
              team for your specific appointment.
            </p>
          </aside>

          <div className="faq-contact-cta">
            <div>
              <span className="eyebrow">Still have a question?</span>
              <h2>Our team is happy to guide you.</h2>
              <p>Tell us what service you need and which centre you would like to visit.</p>
            </div>
            <div className="faq-cta-actions">
              <Link className="btn btn-red" href="/contact">Contact us</Link>
              <Link className="faq-secondary-link" href="/locations">View our locations</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
