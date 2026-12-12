const loginPanel = document.getElementById("login-panel");
const inboxPanel = document.getElementById("inbox-panel");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const inboxStatus = document.getElementById("inbox-status");
const enquiryList = document.getElementById("enquiry-list");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-term");
const previousButton = document.getElementById("previous-page");
const nextButton = document.getElementById("next-page");
const pageSummary = document.getElementById("page-summary");
const logoutButton = document.getElementById("logout-button");
const appointmentAlert = document.getElementById("appointment-alert");
const appointmentAlertCount = document.getElementById("appointment-alert-count");
const appointmentAlertLabel = document.getElementById("appointment-alert-label");
const appointmentAlertStatus = document.getElementById("appointment-alert-status");
const markAppointmentsSeenButton = document.getElementById("mark-appointments-seen");

const pageSize = 50;
let offset = 0;
let search = "";
let total = 0;

async function responseData(response) {
  try {
    return await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
}

function showLogin(message = "") {
  loginPanel.hidden = false;
  inboxPanel.hidden = true;
  loginStatus.textContent = message;
}

function addDetail(list, label, value) {
  const group = document.createElement("div");
  const term = document.createElement("dt");
  const description = document.createElement("dd");
  term.textContent = label;
  description.textContent = value || "Not provided";
  group.append(term, description);
  list.append(group);
}

function renderEnquiries(items) {
  enquiryList.replaceChildren();
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "status";
    empty.textContent = "No enquiries found.";
    enquiryList.append(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement("article");
    card.className = "enquiry-card";

    const header = document.createElement("header");
    const name = document.createElement("h2");
    const submitted = document.createElement("time");
    name.textContent = item.name;
    submitted.dateTime = item.created_at;
    const submittedAt = new Date(item.created_at);
    submitted.textContent = Number.isNaN(submittedAt.getTime())
      ? item.created_at
      : submittedAt.toLocaleString();
    if (item.submission_type === "appointment") {
      const requestType = document.createElement("span");
      requestType.className = "request-kind-badge";
      requestType.textContent = "Appointment request";
      header.append(name, requestType, submitted);
    } else {
      header.append(name, submitted);
    }

    const details = document.createElement("dl");
    details.className = "enquiry-details";
    addDetail(details, "Email", item.email);
    addDetail(details, "Phone", item.phone);
    addDetail(details, "Preferred area", item.area);
    addDetail(details, "Test or package", item.service);
    if (item.submission_type === "appointment" && item.public_reference) {
      addDetail(details, "Request reference", item.public_reference);
    }

    const messageLabel = document.createElement("p");
    messageLabel.className = "eyebrow";
    messageLabel.textContent = "Message";
    const message = document.createElement("p");
    message.className = "enquiry-message";
    message.textContent = item.message;

    card.append(header, details, messageLabel, message);
    enquiryList.append(card);
  }
}

async function refreshAppointmentAlerts() {
  if (inboxPanel.hidden) return;

  try {
    const response = await fetch("/api/admin/appointment-alerts");
    if (response.status === 401) {
      showLogin("Please sign in to view appointment alerts.");
      return;
    }

    const result = await responseData(response);
    if (!response.ok) {
      throw new Error(typeof result.detail === "string" ? result.detail : "Could not check appointment requests.");
    }
    if (!Number.isInteger(result.count) || result.count < 0) {
      throw new Error("The server returned an invalid appointment alert count.");
    }

    appointmentAlertCount.textContent = String(result.count);
    appointmentAlertLabel.textContent = result.count === 1
      ? "new appointment request needs review"
      : "new appointment requests need review";
    appointmentAlert.hidden = result.count === 0;
    markAppointmentsSeenButton.hidden = result.count === 0;
    appointmentAlertStatus.textContent = "";
    appointmentAlertStatus.classList.remove("error");
  } catch (error) {
    appointmentAlertStatus.textContent = error instanceof Error
      ? error.message
      : "Could not check appointment requests.";
    appointmentAlertStatus.classList.add("error");
  }
}

async function loadEnquiries() {
  inboxStatus.textContent = "Loading enquiries...";
  const parameters = new URLSearchParams({
    limit: String(pageSize),
    offset: String(offset),
    q: search,
  });
  const response = await fetch(`/api/admin/enquiries?${parameters}`);
  if (response.status === 401) {
    showLogin("Please sign in to view enquiries.");
    return;
  }

  const result = await responseData(response);
  if (!response.ok) {
    throw new Error(typeof result.detail === "string" ? result.detail : "Could not load enquiries.");
  }

  total = result.total;
  renderEnquiries(result.items);
  loginPanel.hidden = true;
  inboxPanel.hidden = false;
  inboxStatus.textContent = total === 0
    ? (search ? "No requests match your search." : "No saved enquiries or appointment requests yet.")
    : "";
  pageSummary.textContent = `Showing ${total === 0 ? 0 : offset + 1}-${offset + result.items.length} of ${total}`;
  previousButton.disabled = offset === 0;
  nextButton.disabled = offset + result.items.length >= total;
  await refreshAppointmentAlerts();
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  loginStatus.textContent = "Signing in...";

  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: new FormData(loginForm).get("password") }),
    });
    const result = await responseData(response);
    if (!response.ok) {
      throw new Error(typeof result.detail === "string" ? result.detail : "Sign-in failed.");
    }

    loginForm.reset();
    await loadEnquiries();
  } catch (error) {
    showLogin(error instanceof Error ? error.message : "Sign-in failed.");
  } finally {
    submitButton.disabled = false;
  }
});

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  search = searchInput.value.trim();
  offset = 0;
  try {
    await loadEnquiries();
  } catch (error) {
    inboxStatus.textContent = error instanceof Error ? error.message : "Could not load enquiries.";
  }
});

previousButton.addEventListener("click", async () => {
  offset = Math.max(0, offset - pageSize);
  try {
    await loadEnquiries();
  } catch (error) {
    inboxStatus.textContent = error instanceof Error ? error.message : "Could not load enquiries.";
  }
});

nextButton.addEventListener("click", async () => {
  offset += pageSize;
  try {
    await loadEnquiries();
  } catch (error) {
    inboxStatus.textContent = error instanceof Error ? error.message : "Could not load enquiries.";
  }
});

markAppointmentsSeenButton.addEventListener("click", async () => {
  markAppointmentsSeenButton.disabled = true;
  try {
    const response = await fetch("/api/admin/appointment-alerts/seen", { method: "POST" });
    if (response.status === 401) {
      showLogin("Please sign in to update appointment alerts.");
      return;
    }

    const result = await responseData(response);
    if (!response.ok) {
      throw new Error(typeof result.detail === "string" ? result.detail : "Could not mark requests as reviewed.");
    }

    await refreshAppointmentAlerts();
    appointmentAlertStatus.textContent = result.marked === 1
      ? "1 appointment request marked as reviewed."
      : `${result.marked} appointment requests marked as reviewed.`;
    appointmentAlertStatus.classList.remove("error");
  } catch (error) {
    appointmentAlertStatus.textContent = error instanceof Error
      ? error.message
      : "Could not mark requests as reviewed.";
    appointmentAlertStatus.classList.add("error");
  } finally {
    markAppointmentsSeenButton.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    const response = await fetch("/api/admin/logout", { method: "POST" });
    if (!response.ok) throw new Error("Could not sign out. Please try again.");
    showLogin("You are signed out.");
    enquiryList.replaceChildren();
  } catch (error) {
    inboxStatus.textContent = error instanceof Error ? error.message : "Could not sign out.";
  } finally {
    logoutButton.disabled = false;
  }
});

async function checkSession() {
  const response = await fetch("/api/admin/session");
  const result = await responseData(response);
  if (!response.ok) {
    throw new Error(typeof result.detail === "string" ? result.detail : "Could not check admin session.");
  }
  if (result.authenticated) {
    await loadEnquiries();
  } else {
    showLogin();
  }
}

checkSession().catch((error) => {
  showLogin(error instanceof Error ? error.message : "Could not connect to the server.");
});

window.setInterval(refreshAppointmentAlerts, 30000);
