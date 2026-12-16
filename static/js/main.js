const NAV = [
  ["Home", "/"], ["About", "/about.html"], ["Packages", "/packages.html"],
  ["Locations", "/locations.html"], ["Health tips", "/health-tips.html"],
  ["Appointments", "/appointment.html"], ["Contact", "/contact.html"],
];

function renderHeader() {
  const el = document.getElementById("site-header");
  if (!el) return;
  const path = location.pathname === "/index.html" ? "/" : location.pathname;
  const links = NAV.map(([name, href]) =>
    `<li><a href="${href}" class="${href === path ? "active" : ""}">${name}</a></li>`).join("");
  el.innerHTML = `
  <header class="site-header"><div class="container nav">
    <a class="brand" href="/"><img src="/images/logo.png" alt="Malens logo">
      <span class="brand-name">MALENS DIAGNOSTIC<small>AND HEALTHCARE SERVICES LIMITED</small></span></a>
    <button class="menu-btn" aria-label="Open menu" aria-expanded="false">&#9776;</button>
    <ul class="nav-links">${links}<li><a class="btn btn-red" href="/services.html" style="color:#fff">Our services</a></li></ul>
  </div></header>`;
  const btn = el.querySelector(".menu-btn"), list = el.querySelector(".nav-links");
  btn.addEventListener("click", () => {
    const open = list.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.innerHTML = `
  <footer class="site-footer"><div class="container">
    <div class="footer-grid">
      <div<p>Expertise, Service and Accuracy</p>
        <p>Accurate results. Caring hands.</p></div>
      <div><h3>Pages</h3><ul>${NAV.map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join("")}</ul></div>
      <div><h3>Contact</h3><ul>
        <li><a href="tel:+2348150802089">0815 080 2089</a></li>
        <li><a href="tel:+2349167673101">0916 767 3101</a></li>
        <li><a href="mailto:malensdiagnosticsolutions16@gmail.com">malensdiagnosticsolutions16@gmail.com</a></li>
        <li><a href="/locations.html">Ikorodu &amp; Lekki, Lagos</a></li>
      </ul></div>
    </div>
    <div class="copy">&copy; ${new Date().getFullYear()} Malens Diagnostic and Healthcare Services Limited. All rights reserved.</div>
  </div></footer>`;
}

function renderSocialLinks() {
  const social = document.createElement("aside");
  social.className = "social-connect";
  social.setAttribute("aria-label", "Connect with Malens on social media");
  social.innerHTML = `
    <p class="social-connect-label">Connect with us</p>
    <div class="social-connect-links">
      <a href="https://www.instagram.com/malensmedcare/" target="_blank" rel="noopener noreferrer" aria-label="Visit Malens on Instagram (opens in a new tab)">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="5"></rect>
          <circle cx="12" cy="12" r="4"></circle>
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"></circle>
        </svg>
        <span>Instagram</span>
      </a>
      <a href="https://www.tiktok.com/@malensdiagnostics" target="_blank" rel="noopener noreferrer" aria-label="Visit Malens on TikTok (opens in a new tab)">
        <span class="social-tiktok-icon" aria-hidden="true">♪</span>
        <span>TikTok</span>
      </a>
    </div>`;
  document.body.appendChild(social);
}

function renderChat() {
  const wrap = document.createElement("div");
  wrap.innerHTML = `
  <div class="chat-panel" id="chat-panel" role="dialog" aria-modal="false" aria-labelledby="chat-title" aria-hidden="true">
    <div class="chat-head">
      <div><h2 id="chat-title">Malens Assistant</h2><span>Private website helper</span></div>
      <button class="chat-close" id="chat-close" type="button" aria-label="Close assistant">&#10005;</button>
    </div>
    <p class="chat-privacy">Messages stay in this browser during your visit. They are not sent to an AI service or saved by the assistant. Do not share private medical details. This is not medical advice.</p>
    <div class="chat-body" id="chat-body" role="log" aria-live="polite" aria-relevant="additions"></div>
    <div class="chat-prompts" id="chat-prompts" aria-label="Suggested questions">
      <button type="button" data-chat-prompt="What tests and scans do you offer?">Tests and scans</button>
      <button type="button" data-chat-prompt="Where are your branches?">Locations</button>
      <button type="button" data-chat-prompt="Tell me about your packages">Packages</button>
      <button type="button" data-chat-prompt="How do I request an appointment?">Appointments</button>
      <button type="button" data-chat-prompt="How can I check if my result is ready?">Results help</button>
      <button type="button" data-chat-prompt="How can I contact Malens?">Contact</button>
    </div>
    <form class="chat-form" id="chat-form">
      <input id="chat-input" aria-label="Ask about Malens services" placeholder="Ask about tests, packages..." autocomplete="off" maxlength="300" required>
      <button type="submit">Send</button>
    </form>
  </div>
  <button class="chat-fab" id="chat-fab" aria-label="Open assistant" aria-expanded="false" aria-controls="chat-panel">&#128172;</button>`;
  document.body.appendChild(wrap);
  const panel = document.getElementById("chat-panel"), fab = document.getElementById("chat-fab");
  const body = document.getElementById("chat-body");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const promptBox = document.getElementById("chat-prompts");
  const closeButton = document.getElementById("chat-close");
  const knowledge = { branches: [], packages: [], catalog: null };
  const knowledgeState = { branches: "loading", packages: "loading", catalog: "loading" };

  function addMessage(text, sender, links = []) {
    const message = document.createElement("div");
    message.className = sender === "user" ? "msg me" : "msg";
    message.textContent = text;
    for (const link of links) {
      const anchor = document.createElement("a");
      anchor.className = "chat-answer-link";
      anchor.href = link.href;
      anchor.textContent = link.label;
      message.append(document.createElement("br"), anchor);
    }
    body.appendChild(message);
    body.scrollTop = body.scrollHeight;
  }

  async function loadJson(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
    return response.json();
  }

  loadJson("/data/branches.json").then((branches) => {
    knowledge.branches = branches;
    knowledgeState.branches = "ready";
  }).catch((error) => {
    knowledgeState.branches = "error";
    console.error("Assistant could not load branch information.", error);
  });

  loadJson("/data/packages.json").then((packages) => {
    knowledge.packages = packages;
    knowledgeState.packages = "ready";
  }).catch((error) => {
    knowledgeState.packages = "error";
    console.error("Assistant could not load package information.", error);
  });

  loadJson("/data/services.json").then((catalog) => {
    if (!Array.isArray(catalog.categories)) throw new Error("Service catalogue data has an invalid format.");
    knowledge.catalog = catalog;
    knowledgeState.catalog = "ready";
  }).catch((error) => {
    knowledgeState.catalog = "error";
    console.error("Assistant could not load service catalogue information.", error);
  });

  const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const hasAny = (value, terms) => terms.some((term) =>
    term.length <= 3 ? value.split(" ").includes(term) : value.includes(term));
  const hasWord = (value, terms) => terms.some((term) => value.split(" ").includes(term));
  const testGuides = [
    { terms: ["malaria"], answer: "A malaria parasite test examines a blood sample for evidence of malaria parasites. A clinician interprets the result with your symptoms and other information." },
    { terms: ["full blood count", "fbc"], answer: "A full blood count measures red blood cells, white blood cells and platelets. A clinician uses the result as one part of assessing your health." },
    { terms: ["lipid profile", "cholesterol"], answer: "A lipid profile measures fats such as cholesterol and triglycerides in your blood. A clinician may use it when discussing heart and blood-vessel health." },
    { terms: ["fasting blood sugar", "blood sugar", "glucose"], answer: "A fasting blood sugar test measures glucose in a blood sample after fasting as instructed. Please confirm preparation with the team before your visit." },
    { terms: ["liver function", "liver test"], answer: "Liver function tests measure substances in the blood, such as enzymes and proteins, to help a clinician assess liver health." },
    { terms: ["urine", "urinalysis", "microbiology"], answer: "Urine and microbiology tests examine a sample for different signs, depending on the test. The team can explain how to collect and provide your sample." },
    { terms: ["mammography", "mammogram"], answer: "Mammography uses X-ray images to examine breast tissue. A clinician may recommend it for screening or to assess a specific concern." },
    { terms: ["ultrasound", "sonogram"], answer: "Ultrasound uses sound waves to create images of structures inside the body. Preparation depends on the area being examined." },
    { terms: ["x ray", "xray"], answer: "An X-ray uses radiation to create images of areas such as bones or the chest. Tell staff if you may be pregnant and follow the instructions for your examination." },
    { terms: ["ct scan", "ct"], answer: "A CT scan combines X-ray images taken from different angles to create detailed cross-sectional pictures inside the body. Some CT examinations need special preparation." },
    { terms: ["mri"], answer: "An MRI uses a strong magnetic field and radio waves to produce detailed images. Tell staff about implants or medical devices before the scan." },
    { terms: ["ecg", "electrocardiogram"], answer: "An ECG records the heart's electrical activity using small sensors placed on the skin." },
    { terms: ["echocardiogram", "echo"], answer: "An echocardiogram uses ultrasound to create images of the heart and help a clinician assess its structure and movement." },
    { terms: ["spirometry", "lung function"], answer: "Spirometry measures how much air you can breathe out and how quickly, providing information about lung function." },
    { terms: ["endoscopy"], answer: "Endoscopy uses a flexible viewing instrument with a camera to examine inside the body. Preparation depends on the type of procedure." },
  ];
  const catalogStopWords = new Set(["what", "is", "the", "for", "do", "you", "offer", "offered", "have", "can", "i", "get", "a", "an", "does", "tell", "me", "about", "please", "which", "test", "tests", "scan", "scans", "service", "services", "exam", "exams", "procedure", "procedures", "show", "list", "available", "malens", "our", "your", "there", "and", "of", "some", "options"]);
  const shortCatalogTerms = new Set(["ct", "t3", "t4", "rf", "ca"]);
  const broadCatalogTerms = new Set(["blood", "urine", "scan", "test", "service", "lab", "imaging", "radiology", "cardiac", "heart", "mri", "ct", "xray", "ultrasound", "chemistry", "immunology", "haematology", "endoscopy", "histology", "microbiology", "doppler"]);
  const catalogCategoryTerms = [
    { name: "Chemistry", terms: ["chemistry"] },
    { name: "Immunology", terms: ["immunology"] },
    { name: "Ultrasound (USS)", terms: ["ultrasound", "uss"] },
    { name: "Histology", terms: ["histology"] },
    { name: "Microbiology", terms: ["microbiology"] },
    { name: "X-ray", terms: ["xray", "x ray"] },
    { name: "Cardiology", terms: ["cardiology"] },
    { name: "CT scans", terms: ["ct"] },
    { name: "Doppler studies", terms: ["doppler"] },
    { name: "MRI scans", terms: ["mri"] },
    { name: "Haematology", terms: ["haematology", "hematology"] },
    { name: "Endoscopy", terms: ["endoscopy"] },
  ];

  function findCatalogMatches(query) {
    if (knowledgeState.catalog !== "ready" || !knowledge.catalog) return [];
    const searchableQuery = query.replace(/\bx ray\b/g, "xray");
    const terms = searchableQuery.split(" ").filter((term) =>
      !catalogStopWords.has(term) && (term.length > 2 || shortCatalogTerms.has(term) || /^\d+$/.test(term)));
    if (terms.length === 0) return [];

    if (terms.length === 1) {
      const categoryTerm = catalogCategoryTerms.find((item) => item.terms.includes(terms[0]));
      const category = categoryTerm && knowledge.catalog.categories.find((item) => item.name === categoryTerm.name);
      if (category) return category.items.slice(0, 5).map((name) => ({ name, category: category.name, score: 1 }));
      if (broadCatalogTerms.has(terms[0])) return [];
    }

    const results = [];
    for (const category of knowledge.catalog.categories) {
      for (const item of category.items) {
        const words = new Set(`${normalize(item)} ${normalize(category.name)}`.split(" "));
        const score = terms.filter((term) => words.has(term)).length;
        if (score > 0) results.push({ name: item, category: category.name, score });
      }
    }
    results.sort((first, second) => second.score - first.score);
    const bestScore = results.length ? results[0].score : 0;
    return results.filter((item) => item.score === bestScore).slice(0, 5);
  }

  function packageAnswer(query) {
    if (knowledgeState.packages !== "ready") {
      const text = knowledgeState.packages === "loading"
        ? "I'm loading the package information. Please try again in a moment."
        : "I can't load package details right now. You can view the Packages page or contact our team.";
      return { text, links: [{ label: "View packages", href: "/packages.html" }, { label: "Contact us", href: "/contact.html" }] };
    }

    let matches = knowledge.packages;
    if (hasAny(query, ["cardiac", "heart"])) matches = matches.filter((item) => item.category === "cardiac");
    else if (hasAny(query, ["diabetes", "diabetic", "sugar"])) matches = matches.filter((item) => item.category === "diabetes");
    else if (hasAny(query, ["wellness", "general", "checkup", "check up"])) matches = matches.filter((item) => item.category === "wellness");
    else return {
      text: "Our Packages page shows the current package names, included checks and listed prices. Which type are you interested in: wellness, cardiac or diabetes?",
      links: [{ label: "Explore packages", href: "/packages.html" }],
    };

    if (hasWord(query, ["female", "women", "woman"])) matches = matches.filter((item) => item.audience === "female" || item.audience === "all");
    if (hasWord(query, ["male", "men", "man"])) matches = matches.filter((item) => item.audience === "male" || item.audience === "all");
    const examples = matches.slice(0, 4).map((item) => {
      const price = item.price == null ? "price on request" : `\u20A6${Number(item.price).toLocaleString("en-NG")}`;
      const audience = item.audience === "all" ? "" : ` (${item.audience})`;
      return `${item.name}${audience}: ${price}`;
    });
    const text = examples.length
      ? `Here are some matching packages:\n${examples.join("\n")}\nPlease confirm current prices and availability with our team.`
      : "I couldn't find a matching package in that category. Please check the Packages page or contact our team.";
    return { text, links: [{ label: "View all packages", href: "/packages.html" }, { label: "Contact us", href: "/contact.html" }] };
  }

  function locationAnswer(query) {
    if (knowledgeState.branches !== "ready") {
      const text = knowledgeState.branches === "loading"
        ? "I'm loading the branch information. Please try again in a moment."
        : "I can't load branch details right now. You can view all locations or call our team.";
      return { text, links: [{ label: "View locations", href: "/locations.html" }, { label: "Call 0916 767 3101", href: "tel:+2349167673101" }] };
    }

    const branches = knowledge.branches;
    const exact = branches.filter((branch) => query.includes(normalize(branch.name.replace(/branch/i, "")).trim()));
    if (exact.length) {
      const details = exact.map((branch) => `${branch.name}: ${branch.address}${branch.phone ? ` Phone: ${branch.phone}` : ""}`);
      return { text: details.join("\n"), links: [{ label: "View locations and directions", href: "/locations.html" }] };
    }

    const area = hasAny(query, ["lekki"]) ? "Lekki" : hasAny(query, ["ikorodu", "ijede", "ebute", "agric", "library", "odogunyan"]) ? "Ikorodu" : "";
    const matches = area ? branches.filter((branch) => branch.area.toLowerCase() === area.toLowerCase()) : branches;
    const names = matches.map((branch) => branch.name).join(", ");
    const lead = area ? `${area} branches include` : "Our listed branches include";
    return { text: `${lead}: ${names}. Ask for a specific branch address or directions.`, links: [{ label: "View all locations", href: "/locations.html" }] };
  }

  function replyFor(message) {
    const query = normalize(message);
    if (hasAny(query, ["chest pain", "trouble breathing", "cannot breathe", "can t breathe", "cant breathe", "severe bleeding", "unconscious", "seizure"])) {
      return { text: "I can't assess emergencies in chat. Please seek urgent medical care now or call your local emergency number." };
    }
    if (hasAny(query, ["result", "results", "report", "reports"]) &&
        hasAny(query, ["ready", "receive", "collect", "get", "access", "download", "status", "copy", "send", "when", "where"])) {
      return { text: "To check whether a result is ready or request a copy, please contact Malens directly. This chat cannot access, send or explain personal results. Please don't paste or upload a report or private medical details here.", links: [{ label: "Contact Malens", href: "/contact.html" }, { label: "Call 0815 080 2089", href: "tel:+2348150802089" }] };
    }
    if (hasAny(query, ["diagnose", "diagnosis", "treatment", "medicine", "medication", "prescription", "drug", "dosage", "symptom", "result", "interpret", "is this normal"])) {
      return { text: "I can't diagnose, interpret personal results or recommend treatment. Please discuss this with a qualified clinician. I can explain what a test is generally used for, but not what your result means.", links: [{ label: "Contact Malens", href: "/contact.html" }, { label: "Read the test guide", href: "/health-tips.html" }] };
    }
    if (hasAny(query, ["book", "schedule", "request an appointment"])) {
      return { text: "You can send an appointment request and our team will contact you to arrange a branch and time. The chat does not book or confirm appointments.", links: [{ label: "Request an appointment", href: "/appointment.html" }, { label: "Contact Malens", href: "/contact.html" }] };
    }
    if (hasAny(query, ["package", "packages", "wellness"]) ||
        (hasAny(query, ["price", "cost"]) && hasAny(query, ["screening", "cardiac", "diabetes"]))) return packageAnswer(query);
    if (hasAny(query, ["location", "locations", "branch", "branches", "address", "where", "lekki", "ikorodu", "ijede", "ebute", "agric", "library", "odogunyan"])) {
      if (hasAny(query, ["hour", "hours", "open", "opening"])) {
        return { text: "Opening hours are not listed in the information I have. Please call the branch to confirm before visiting.", links: [{ label: "View locations", href: "/locations.html" }, { label: "Call 0916 767 3101", href: "tel:+2349167673101" }] };
      }
      return locationAnswer(query);
    }
    if (hasAny(query, ["phone", "call", "email", "contact", "number"])) {
      return { text: "You can call Malens on 0815 080 2089 or 0916 767 3101, or email malensdiagnosticsolutions16@gmail.com.", links: [{ label: "Contact us", href: "/contact.html" }, { label: "Email Malens", href: "mailto:malensdiagnosticsolutions16@gmail.com" }] };
    }

    const guide = testGuides.find((item) => hasAny(query, item.terms));
    if (guide) {
      const priceNote = hasAny(query, ["price", "cost"])
        ? " For current pricing, please contact our team."
        : "";
      const matches = findCatalogMatches(query);
      const listed = matches.length
        ? `\nThe catalogue also lists: ${matches.map((item) => `${item.name} (${item.category})`).join("; ")}.`
        : "";
      return { text: `${guide.answer}${listed} Availability and preparation can vary by centre; please confirm with our team.${priceNote}`, links: [{ label: "Read the full test guide", href: "/health-tips.html" }, { label: "Ask Malens", href: "/contact.html" }] };
    }
    if (hasAny(query, ["health tip", "health advice", "prepare", "preparation"])) {
      return { text: "Our guide covers preparation, what to bring and questions to ask before tests and scans. It is general information, not medical advice.", links: [{ label: "Read health tips", href: "/health-tips.html" }] };
    }
    const catalogMatches = findCatalogMatches(query);
    if (catalogMatches.length) {
      const entries = catalogMatches.map((item) => `${item.name} (${item.category})`).join("\n");
      return { text: `I found these matching entries in the service catalogue:\n${entries}\nPlease contact us to confirm availability and preparation at your centre.`, links: [{ label: "Browse the full service catalogue", href: "/services.html#service-catalog" }, { label: "Contact Malens", href: "/contact.html" }] };
    }
    if (hasAny(query, ["test", "tests", "scan", "scans", "service", "services", "offer", "imaging", "diagnostic"])) {
      const categories = knowledge.catalog ? knowledge.catalog.categories.map((category) => category.name).join(", ") : "";
      const catalogueSummary = knowledge.catalog
        ? `The supplied catalogue contains ${knowledge.catalog.totalEntries} entries across ${categories}.`
        : "The catalogue includes laboratory tests, ultrasound, X-ray, CT, MRI, Doppler, cardiology, histology, microbiology and endoscopy.";
      return { text: `${catalogueSummary} Ask me about a specific exam, or browse the full list. Availability varies by centre.`, links: [{ label: "Browse services", href: "/services.html#service-catalog" }, { label: "Understand tests and scans", href: "/health-tips.html" }] };
    }
    if (hasAny(query, ["appointment", "collect", "collection"])) {
      return { text: "Request an appointment and our team will contact you to arrange a branch and time. Appointments are not confirmed until our team follows up.", links: [{ label: "Request an appointment", href: "/appointment.html" }, { label: "Ask about home sample collection", href: "/contact.html" }] };
    }
    if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(query)) {
      return { text: "Hello! I can help with Malens tests, scans, packages, branches and contact details. What would you like to know?" };
    }
    return { text: "I can help with Malens tests, scans, packages, locations and contact details. I only answer from information on this website; for anything I can't confirm, please contact our team.", links: [{ label: "Browse services", href: "/services.html" }, { label: "Contact Malens", href: "/contact.html" }] };
  }

  function ask(question) {
    const text = question.trim();
    if (!text) return;
    addMessage(text, "user");
    promptBox.hidden = true;
    const reply = replyFor(text);
    addMessage(reply.text, "assistant", reply.links || []);
    input.value = "";
    body.scrollTop = body.scrollHeight;
  }

  addMessage("Hello! I'm a private website helper for Malens services. Ask about tests, scans, packages or branches. I can't give medical advice.", "assistant");
  fab.addEventListener("click", () => {
    const open = !panel.classList.contains("open");
    panel.classList.toggle("open", open);
    panel.setAttribute("aria-hidden", String(!open));
    fab.setAttribute("aria-expanded", String(open));
    fab.setAttribute("aria-label", open ? "Close assistant" : "Open assistant");
    fab.textContent = open ? "\u00D7" : "\uD83D\uDCAC";
    if (open) input.focus();
  });
  closeButton.addEventListener("click", () => {
    panel.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-label", "Open assistant");
    fab.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel.classList.contains("open")) closeButton.click();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
  });
  promptBox.querySelectorAll("[data-chat-prompt]").forEach((button) => {
    button.addEventListener("click", () => ask(button.dataset.chatPrompt));
  });
}

function initHomeSlideshow() {
  const carousel = document.getElementById("home-slideshow");
  if (!carousel) return;

  const slides = Array.from(carousel.querySelectorAll(".slideshow-slide"));
  const dots = Array.from(carousel.querySelectorAll(".slideshow-dots button"));
  const previous = carousel.querySelector("[data-slide-prev]");
  const next = carousel.querySelector("[data-slide-next]");
  const toggle = carousel.querySelector("[data-slide-toggle]");
  if (slides.length < 2 || dots.length !== slides.length || !previous || !next || !toggle) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeIndex = 0;
  let isPlaying = !reducedMotion.matches;
  let isHovered = false;
  let isFocused = false;
  let timer;

  function updateTimer() {
    window.clearInterval(timer);
    toggle.textContent = isPlaying ? "Pause" : "Play";
    toggle.setAttribute("aria-label", isPlaying ? "Pause slideshow" : "Play slideshow");
    if (isPlaying && !isHovered && !isFocused && !reducedMotion.matches) {
      timer = window.setInterval(() => showSlide(activeIndex + 1), 5000);
    }
  }

  function showSlide(index) {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      slide.hidden = slideIndex !== activeIndex;
      slide.setAttribute("aria-label", `Slide ${slideIndex + 1} of ${slides.length}`);
    });
    dots.forEach((dot, dotIndex) => {
      if (dotIndex === activeIndex) {
        dot.classList.add("active");
        dot.setAttribute("aria-current", "true");
      } else {
        dot.classList.remove("active");
        dot.removeAttribute("aria-current");
      }
    });
    updateTimer();
  }

  previous.addEventListener("click", () => showSlide(activeIndex - 1));
  next.addEventListener("click", () => showSlide(activeIndex + 1));
  toggle.addEventListener("click", () => {
    isPlaying = !isPlaying;
    updateTimer();
  });
  dots.forEach((dot, index) => dot.addEventListener("click", () => showSlide(index)));
  carousel.addEventListener("mouseenter", () => {
    isHovered = true;
    updateTimer();
  });
  carousel.addEventListener("mouseleave", () => {
    isHovered = false;
    updateTimer();
  });
  carousel.addEventListener("focusin", () => {
    isFocused = true;
    updateTimer();
  });
  carousel.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) {
      isFocused = false;
      updateTimer();
    }
  });
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) isPlaying = false;
    updateTimer();
  });

  showSlide(0);
}

renderHeader(); renderFooter(); renderSocialLinks(); renderChat(); initHomeSlideshow();