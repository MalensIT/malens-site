import Link from "next/link";
import { CallToAction, PageHero } from "./PageBits";
import BranchList from "./BranchList";
import { AppointmentForm, ContactEnquiryForm } from "./ContactForms";
import ImageSlideshow from "./ImageSlideshow";
import PackageList from "./PackageList";
import ServiceDirectory from "./ServiceDirectory";

const homeServices = [
  ["01", "LABORATORY", "Laboratory testing", "Blood, urine and microbiology testing, handled with care.", "/services"],
  ["02", "IMAGING", "Imaging and scans", "X-ray, ultrasound and advanced imaging services.", "/services"],
  ["03", "SCREENING", "Health screening", "Thoughtfully grouped checks for individuals and families.", "/packages"],
  ["04", "AT HOME", "Home sample collection", "A trained professional can come to your home or office.", "/services"],
  ["05", "FOR TEAMS", "Corporate wellness", "Screening and healthcare programmes for organisations.", "/contact"],
  ["06", "CLINICAL", "Consultation", "Speak with a clinician about tests and results.", "/contact"],
] as const;

export function HomePage() {
  return (
    <main>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <span className="eyebrow">Expertise, service and accuracy</span>
            <h1>Clear answers.<span>Caring hands.</span></h1>
            <p className="lead">Modern diagnostics, delivered with the warmth and attention your health deserves. We are here for you and your family across Lagos.</p>
            <div className="hero-actions">
              <Link className="btn btn-red" href="/appointment">Book an appointment <span aria-hidden="true">→</span></Link>
              <Link className="home-secondary-link" href="/services">Explore our services</Link>
            </div>
            <p className="home-location-note"><span aria-hidden="true">●</span> Ikorodu and Lekki, Lagos</p>
          </div>
          <div className="home-hero-media">
            <div className="home-hero-image">
              <img src="/images/lab-scientist.jpg" alt="Black laboratory scientist handling a sample" fetchPriority="high" />
            </div>
            <div className="home-hero-card">
              <span className="home-hero-card-mark" aria-hidden="true">6</span>
              <span><strong>Centres close to you</strong><small>Care across Ikorodu and Lekki</small></span>
            </div>
          </div>
        </div>
      </section>
      <section className="home-proof" aria-label="What you can expect from Malens">
        <div className="container home-proof-grid">
          <div className="home-proof-item"><span className="home-proof-index">01</span><span><strong>Fast results</strong><small>Same-day results for many common tests</small></span></div>
          <div className="home-proof-item"><span className="home-proof-index">02</span><span><strong>Care at home</strong><small>Home sample collection, where available</small></span></div>
          <div className="home-proof-item"><span className="home-proof-index">03</span><span><strong>Clear reports</strong><small>Results explained in plain language</small></span></div>
        </div>
      </section>
      <section className="home-services">
        <div className="container">
          <div className="home-section-heading">
            <div><span className="eyebrow">Care, all in one place</span><h2>Healthcare that meets you where you are.</h2></div>
            <Link className="home-services-link" href="/services">See all services <span aria-hidden="true">→</span></Link>
          </div>
          <div className="home-service-grid">
            {homeServices.map(([number, category, title, description, href]) => (
              <Link className="home-service-card" href={href} key={number}>
                <span className="home-service-top"><span className="home-service-index">{number}</span><span className="home-service-category">{category}</span></span>
                <h3>{title}</h3><p>{description}</p>
                <span className="home-service-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="equipment-section">
        <div className="container">
          <span className="eyebrow">Advanced diagnostics</span>
          <h2>Technology that helps bring answers into focus</h2>
          <p className="lead">Explore some of the specialist equipment used across diagnostic, eye and dental care.</p>
          <ImageSlideshow />
          <p className="image-credit">Illustrative images; equipment and services may vary by location.</p>
        </div>
      </section>
      <section className="home-about">
        <div className="container split">
          <div className="about-img"><img src="/images/lab-scientist.jpg" alt="Black laboratory scientist working with diagnostic samples" loading="lazy" /></div>
          <div><span className="eyebrow">About Malens</span><h2>Healthcare you can trust</h2>
            <p className="lead">Our name and our logo say it best: two caring hands around the people we serve. We combine modern diagnostics with warm, respectful service.</p>
            <Link className="btn btn-navy" href="/about">Learn more about us</Link>
          </div>
        </div>
      </section>
      <CallToAction title="Ready to request an appointment?" href="/appointment" label="Request an appointment">
        Tell us which service you need. Our team will contact you to arrange a branch and time.
      </CallToAction>
    </main>
  );
}

export function AboutPage() {
  return (
    <main>
      <PageHero eyebrow="About us" title={<>Care you can trust,<br />results you can rely on.</>} image="/images/lab-scientist.jpg" alt="Black laboratory scientist working with diagnostic samples">
        Malens Diagnostic and Healthcare Services Limited is a diagnostic and healthcare provider serving families and organisations across Ikorodu and Lekki, Lagos.
      </PageHero>
      <section className="strip"><div className="container strip-grid">
        <div><h3>6 centres</h3><p>Across Ikorodu and Lekki, Lagos.</p></div>
        <div><h3>24/7 ambulance</h3><p>Emergency transport whenever it is needed.</p></div>
        <div><h3>Wide range of tests</h3><p>Laboratory, imaging, cardiology and more.</p></div>
      </div></section>
      <section><div className="container split">
        <div className="about-img"><img src="/images/xray-technician.png" alt="Black radiography professional preparing an X-ray machine" loading="lazy" /></div>
        <div><span className="eyebrow">Our story</span><h2>Healthcare built around people</h2>
          <p className="lead">Our logo shows two hands holding a family around a cross. That is how we work: accurate diagnostics delivered with warmth and respect, so you can make confident decisions about your health.</p>
          <Link className="btn btn-navy" href="/contact">Talk to us</Link>
        </div>
      </div></section>
      <section><div className="container vm-grid">
        <div className="vm vision"><span className="eyebrow">Our vision</span><h2>To lead in medical diagnostics and healthcare support across Nigeria.</h2><p>We aim to be sought after for our expertise, service and accuracy in an employee-centric work environment.</p></div>
        <div className="vm mission"><span className="eyebrow">Our mission</span><h2>Quality care powered by technology and empathy.</h2><p>We use state-of-the-art technology with an empathetic and proficient team to deliver quality service to all levels of customers.</p></div>
      </div></section>
      <section><div className="container"><span className="eyebrow">Our values</span><h2>Professional standards and ethical service</h2>
        <p className="lead">We adhere to the most stringent professional standards and ethics, being responsible, accountable and uncompromising in quality and integrity.</p>
      </div></section>
      <section className="community-section"><div className="container community-layout">
        <div className="community-photo"><img src="/images/frontdesk.jpg" alt="Black front-desk professional assisting a caller" loading="lazy" /></div>
        <div><span className="eyebrow">Our people</span><h2>A local team, here to help</h2>
          <p>From the first welcome to your tests and results, our team supports families and organisations across Ikorodu and Lekki.</p>
        </div>
      </div></section>
      <CallToAction title="Experience the Malens difference">Visit any of our centres or send us an enquiry today.</CallToAction>
    </main>
  );
}

const serviceCards = [
  ["Laboratory testing", "/images/sample-tubes.jpg", "Laboratory testing examines samples such as blood and urine. The results can help clinicians investigate symptoms, check health or monitor a condition and its treatment.", ["Blood and urine tests", "Microbiology investigations"]],
  ["Diagnostic imaging", "/images/ct-machine.jpg", "Imaging uses different technologies to create pictures of structures inside the body and help clinicians assess health concerns. Your clinician can advise which examination may be appropriate.", ["CT scan and MRI", "X-ray and ultrasound", "Mammography"]],
  ["Cardiac diagnostics", "/images/ultrasound-scan.jpg", "An ECG records the heart's electrical activity, while an ECHO uses ultrasound to show the heart's structure and movement. A clinician reviews the results alongside your symptoms and health history.", ["ECG", "Echocardiography (ECHO)"]],
  ["Eye care", "/images/eye-doctor.jpg", "Vision and eye-health checks use specialist equipment to assess your eyesight and help identify concerns. Contact us to confirm which examinations are offered at your centre.", []],
  ["Dental care", "/images/dentist.jpg", "A dental assessment focuses on your oral health and can help identify concerns that may need follow-up. Contact our team for available services and appointment details.", []],
  ["Endoscopy and spirometry", "/images/endoscopy.jpg", "Spirometry measures how much air you can breathe out and how quickly. Endoscopy uses a flexible camera to examine inside the body; ask our team which procedures are available and how to prepare.", []],
  ["Health screening packages", "/images/health-screening.jpg", "Screening packages bring selected checks together to give a broader picture of health or assess specific concerns. The tests included depend on the package and your needs.", []],
  ["Home sample collection", "/images/sample-collection.jpg", "Where available, a trained team member can collect a requested sample at your home or office. Contact us to confirm availability, preparation instructions and scheduling.", []],
  ["Corporate wellness", "/images/health-screening.jpg", "We work with organisations to arrange staff screening and healthcare programmes. Contact us to discuss your team's needs, available services and logistics.", []],
  ["Consultation", "/images/eye-doctor-2.jpg", "Speak with a clinician about your concerns, suitable tests or what your results may mean. They can explain possible follow-up options based on your situation.", []],
] as const;

export function ServicesPage() {
  return (
    <main>
      <PageHero eyebrow="Malens Diagnostic and Healthcare" title="Our services" image="/images/ct-machine.jpg" alt="CT scanner in an imaging suite">
        Explore our diagnostic, laboratory and healthcare services, including a detailed catalogue of tests, scans and procedures.
        <br /><Link className="btn btn-red" href="/contact">Ask about a service</Link>
      </PageHero>
      <section className="service-list-section"><div className="container">
        <span className="eyebrow">Care under one roof</span><h2>Explore what we offer</h2>
        <div className="service-catalog">
          {serviceCards.map(([title, image, copy, bullets]) => (
            <article className="service-detail-card" key={title}>
              <img src={image} alt={title} loading="lazy" />
              <div className="service-detail-content"><h3>{title}</h3><p>{copy}</p>
                {bullets.length > 0 && <ul>{bullets.map((item) => <li key={item}>{item}</li>)}</ul>}
                {title === "Health screening packages" && <Link className="text-link" href="/packages">Explore screening packages</Link>}
                {title !== "Health screening packages" && <Link className="text-link" href="/contact">Contact our team</Link>}
              </div>
            </article>
          ))}
        </div>
        <p className="service-availability-note">Service availability may vary by centre. Contact our team or view our locations for more information.</p>
      </div></section>
      <section className="service-list-section" aria-labelledby="local-services-heading"><div className="container">
        <span className="eyebrow">Popular diagnostic services</span><h2 id="local-services-heading">Tests and scans at Malens in Lagos</h2>
        <p className="lead">Explore some of the diagnostic services listed in our catalogue. Service availability can differ by centre, so contact our team before visiting.</p>
        <div className="guide-grid">
          <article className="guide-card"><h3>Ultrasound scans</h3><p>Malens lists abdominal and pelvic ultrasound, obstetric scans, breast and thyroid scans, transvaginal scans and other ultrasound examinations. Your clinician can advise which scan is appropriate and whether preparation is needed.</p></article>
          <article className="guide-card"><h3>CT and MRI scans</h3><p>Our catalogue includes CT and MRI examinations for different parts of the body, including the brain, chest, spine and abdomen. The requested scan should be guided by a qualified healthcare professional.</p></article>
          <article className="guide-card"><h3>Digital X-ray and mammography</h3><p>Listed X-ray examinations include chest, spine, limb and joint imaging, as well as mammography. Tell the imaging team if you may be pregnant before an X-ray examination.</p></article>
          <article className="guide-card"><h3>Cardiac investigations</h3><p>Services listed include resting and stress ECG, echocardiography and 24-hour Holter monitoring. A clinician can help determine which heart test is suitable for your concern.</p></article>
          <article className="guide-card"><h3>Laboratory tests</h3><p>The laboratory catalogue includes blood counts, malaria testing, glucose testing, lipid profiles, liver and renal function tests, microbiology and other investigations.</p></article>
          <article className="guide-card"><h3>Endoscopy</h3><p>Listed procedures include upper gastrointestinal endoscopy (gastroscopy), lower gastrointestinal endoscopy (colonoscopy) and proctosigmoidoscopy. Ask the team about referral, preparation and appointment requirements.</p></article>
        </div>
        <p className="service-availability-note">For directions and branch details, visit our <Link className="text-link" href="/locations">Malens locations page</Link>.</p>
      </div></section>
      <section className="service-directory-section" id="service-catalog"><div className="container">
        <span className="eyebrow">Complete catalogue</span><h2>Browse tests, scans and procedures</h2>
        <p className="lead">Browse the service list provided by Malens, grouped by department.</p>
        <ServiceDirectory />
        <p className="service-availability-note">Availability, preparation and appointment requirements may vary by centre; please contact us to confirm.</p>
      </div></section>
      <CallToAction title="Need help choosing a service?">Tell us what you are looking for and our team will help direct your enquiry.</CallToAction>
    </main>
  );
}

export function PackagesPage() {
  return (
    <main>
      <PageHero eyebrow="Packages" title={<>Screening packages<br />for every need.</>} image="/images/eye-doctor.jpg" alt="Black eye-care professional checking a patient's glasses">
        Choose a package, see exactly which tests it includes, and request an appointment. Our team will confirm the branch and time with you.
      </PageHero>
      <section className="packages-section"><div className="container"><PackageList />
        <p className="note">Prices are in Nigerian naira and may change. Please confirm when you book. All screenings are handled confidentially.</p>
      </div></section>
      <CallToAction title="Not sure which package suits you?" href="/appointment" label="Request an appointment">Tell us what you need and our team will recommend one.</CallToAction>
    </main>
  );
}

export function LocationsPage() {
  return (
    <main>
      <PageHero eyebrow="Our locations" title={<>Six centres,<br />close to you.</>} image="/images/ct-machine.jpg" alt="CT scanner in an imaging suite">
        Visit any Malens centre across Ikorodu and Lekki, Lagos. Tap a branch to get directions or call the team.
      </PageHero>
      <section className="locations-section"><div className="container"><BranchList /></div></section>
      <CallToAction title="Not sure which centre to visit?">Send us an enquiry and we will point you to the nearest branch.</CallToAction>
    </main>
  );
}

export function HealthTipsPage() {
  const tips = [
    ["Check how to prepare", "Some tests require preparation, such as fasting, while others do not. Follow the instructions given for your specific test, and ask us if anything is unclear."],
    ["Share important details", "Tell the healthcare team about medicines you take, allergies and relevant health conditions. Do not stop prescribed medicine unless your clinician advises you to."],
    ["Tell staff before a scan", "Let the team know if you may be pregnant or have an implanted medical device. This is especially important before some imaging procedures, including MRI."],
    ["Bring useful records", "If available, bring your referral and previous test or scan reports. They can help your healthcare professional understand the reason for the new examination."],
    ["Discuss your results", "A test result is only one part of your health picture. Ask a qualified clinician to explain what your results mean for you and whether follow-up is needed."],
    ["Confirm availability", "Services, preparation and appointment requirements can vary by centre. Contact Malens to check the details before you visit."],
  ];
  const guides = [
    ["Blood, urine and samples", "Laboratory tests", "Laboratory teams examine samples to provide information that can support a clinician's assessment.", [["Malaria parasite test", "Examines a blood sample for evidence of malaria parasites. A clinician interprets the result along with symptoms and other relevant information."], ["Full blood count", "Measures different types of blood cells, including red cells, white cells and platelets. It can help clinicians assess a range of health concerns."], ["Lipid profile", "Measures fats such as cholesterol and triglycerides in the blood. A clinician may use the results when discussing heart and blood-vessel health."], ["Fasting blood sugar", "Measures glucose in a blood sample after fasting as instructed. Check with the team about preparation before your appointment."], ["Liver function tests", "Measures substances in the blood, such as liver enzymes and proteins, to help a clinician assess liver health."], ["Urine and microbiology tests", "Depending on the test, a sample may be checked for chemical changes or microorganisms. The team will explain how to collect your sample."]]],
    ["A closer look inside the body", "Scans and imaging", "Different imaging methods create pictures of internal structures. The right scan depends on the clinical question.", [["X-ray", "Uses X-rays to create images of areas such as bones or the chest. Tell staff if you may be pregnant."], ["CT scan", "Combines X-ray images taken from different angles to create detailed cross-sectional pictures inside the body."], ["MRI scan", "Uses a strong magnetic field and radio waves to produce detailed images. Tell staff about implants or medical devices before the scan."], ["Ultrasound", "Uses sound waves to create images of structures inside the body. Preparation depends on the area being examined."], ["Doppler ultrasound", "Uses ultrasound to help assess the direction and movement of blood flow."], ["Mammography", "Uses X-ray images to examine breast tissue. A clinician may recommend it for screening or to assess a specific concern."]]],
    ["Heart and lung assessments", "Other diagnostic tests", "These procedures measure specific body functions or help a clinician examine an area in more detail.", [["ECG", "An electrocardiogram records the heart's electrical activity using small sensors placed on the skin."], ["Echocardiogram (ECHO)", "Uses ultrasound to create images of the heart, helping a clinician assess its structure and movement."], ["Spirometry", "Measures how much air you can breathe out and how quickly, providing information about lung function."], ["Endoscopy", "Uses a flexible viewing instrument with a camera to examine inside the body. Preparation depends on the procedure."]]],
  ] as const;

  return (
    <main>
      <PageHero eyebrow="Helpful health information" title="Health tips & test guide" image="/images/lab-scientist.jpg" alt="Black laboratory scientist working with diagnostic samples">
        Get ready for your appointment and learn, in plain language, what some of the tests and scans listed by Malens are used to examine.
        <div className="hero-actions"><a className="btn btn-red" href="#tests-and-scans">Explore tests and scans</a><Link className="hero-health-link" href="/contact">Ask our team</Link></div>
      </PageHero>
      <section className="health-tips-section"><div className="container"><span className="eyebrow">Before your appointment</span><h2>Helpful health tips</h2>
        <div className="health-tip-grid">{tips.map(([title, copy]) => <article className="health-tip-card" key={title}><span className="tip-icon" aria-hidden="true">✓</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
      </div></section>
      <section className="service-list-section" id="tests-and-scans"><div className="container">
        <span className="eyebrow">Understand your options</span><h2>Tests and scans listed by Malens</h2>
        <p className="lead">These short explanations are general guides, not a diagnosis. <Link className="text-link" href="/services#service-catalog">Browse the complete service catalogue</Link></p>
        {guides.map(([eyebrow, title, intro, items]) => <div className="guide-group" key={title}>
          <div className="guide-group-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{intro}</p></div></div>
          <div className="guide-grid">{items.map(([name, copy]) => <article className="guide-card" key={name}><h3>{name}</h3><p>{copy}</p></article>)}</div>
        </div>)}
        <p className="health-info-note">Service availability may vary by centre. This guide provides general explanations and does not replace advice from a qualified healthcare professional.</p>
      </div></section>
      <CallToAction title="Need help with a test or scan?">Contact our team to ask about services, appointment details and preparation at your centre.</CallToAction>
    </main>
  );
}

export function ContactPage() {
  return (
    <main>
      <PageHero eyebrow="Contact us" title="We are here to help." image="/images/frontdesk.jpg" alt="Black Malens front-desk professional assisting a caller">
        Ask us about a test, screening package, or the Malens centre nearest to you. Our team will be glad to assist.
        <div className="contact-quick-links"><a className="btn btn-red" href="tel:+2348150802089">Call 0815 080 2089</a><a className="btn btn-ghost" href="tel:+2349167673101">Call 0916 767 3101</a><a className="btn btn-ghost" href="mailto:malensdiagnosticsolutions16@gmail.com">Email us</a></div>
      </PageHero>
      <ContactEnquiryForm />
    </main>
  );
}

export function AppointmentPage() {
  return (
    <main>
      <PageHero eyebrow="Appointments" title="Request an appointment." image="/images/frontdesk.jpg" alt="Black Malens front-desk professional assisting a caller">
        Tell us which service you need and how to reach you. Our team will contact you to arrange a branch and convenient time.
      </PageHero>
      <AppointmentForm />
    </main>
  );
}
