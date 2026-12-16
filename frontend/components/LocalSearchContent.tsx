import Link from "next/link";

export function LocalServiceContent() {
  return (
    <section className="service-directory-section" aria-labelledby="local-services-heading">
      <div className="container">
        <span className="eyebrow">Diagnostic services in Lagos</span>
        <h2 id="local-services-heading">Diagnostic tests and scans at Malens</h2>
        <p className="lead">
          Malens Diagnostic and Healthcare Services Limited provides a broad range of laboratory
          investigations and diagnostic procedures for people in Ikorodu and Lekki, Lagos.
          The service catalogue below covers tests and procedures across several departments.
        </p>
        <div className="guide-grid">
          <article className="guide-card">
            <h3>Laboratory tests</h3>
            <p>
              Laboratory investigations include blood and urine tests, full blood count,
              glucose testing, lipid profile, liver and kidney function tests, hormone testing,
              microbiology and culture investigations. The test you need depends on your
              clinician's request and your health concerns.
            </p>
          </article>
          <article className="guide-card">
            <h3>Ultrasound and Doppler scans</h3>
            <p>
              The catalogue includes abdominal and pelvic ultrasound, obstetric scans,
              transvaginal scans, breast and thyroid scans, and Doppler examinations.
              Your referral or clinician can help identify the appropriate examination
              and any preparation required.
            </p>
          </article>
          <article className="guide-card">
            <h3>CT, MRI and X-ray imaging</h3>
            <p>
              Imaging options listed by Malens include CT scans, MRI examinations,
              digital X-ray studies and mammography. The imaging method selected depends
              on the area being examined and the clinical question.
            </p>
          </article>
          <article className="guide-card">
            <h3>Heart and lung investigations</h3>
            <p>
              Cardiac and respiratory investigations in the catalogue include ECG,
              echocardiography, stress ECG, Holter monitoring and spirometry.
              A qualified healthcare professional can advise which test is suitable.
            </p>
          </article>
          <article className="guide-card">
            <h3>Endoscopy and tissue investigations</h3>
            <p>
              Listed procedures include upper gastrointestinal endoscopy, colonoscopy,
              proctosigmoidoscopy, histology and cytology investigations. Preparation
              instructions and appointment requirements depend on the procedure.
            </p>
          </article>
          <article className="guide-card">
            <h3>Eye, dental and screening services</h3>
            <p>
              Malens also lists eye care, dental care and health screening packages.
              Contact the team to confirm the specific service, branch availability,
              fees and appointment arrangements before visiting.
            </p>
          </article>
        </div>
        <p className="service-availability-note">
          Not every test or procedure is necessarily available at every branch. Please
          confirm availability, preparation instructions and appointment requirements
          with the team before your visit.
        </p>
        <p><Link className="text-link" href="/locations">View Malens branches in Ikorodu and Lekki</Link></p>
      </div>
    </section>
  );
}

export function LocalLocationContent() {
  return (
    <section className="service-directory-section" aria-labelledby="local-centres-heading">
      <div className="container">
        <span className="eyebrow">Serving Ikorodu and Lekki</span>
        <h2 id="local-centres-heading">Find a Malens diagnostic centre near you</h2>
        <p className="lead">
          Malens has five listed branch locations across Ikorodu — Ijede, Library,
          Ebute, Agric and Odogunyan — and a Lekki branch around Igbo Efon.
          Use the branch cards above to check each address, call the team or open
          directions in Google Maps.
        </p>
        <p>
          If you are looking for a diagnostic centre in Ikorodu or a healthcare
          facility in Lekki, contact Malens before travelling to confirm that the
          test, scan or procedure you need is available at your preferred branch.
        </p>
        <p><Link className="text-link" href="/services">Explore Malens diagnostic tests and services</Link></p>
      </div>
    </section>
  );
}
