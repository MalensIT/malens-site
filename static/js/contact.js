const form = document.getElementById("contact-form");
const serviceInput = document.getElementById("service");
const statusMessage = document.getElementById("contact-status");

if (form) {
  const packageName = new URLSearchParams(window.location.search).get("package");
  if (packageName && serviceInput) serviceInput.value = packageName.slice(0, 120);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!(form instanceof HTMLFormElement) || !statusMessage) return;

    const submitButton = form.querySelector('button[type="submit"]');
    if (!(submitButton instanceof HTMLButtonElement)) return;

    const formData = new FormData(form);
    const value = (name) => String(formData.get(name) || "").trim();
    const message = [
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
    const whatsappUrl = `https://wa.me/2349167673101?text=${encodeURIComponent(message)}`;
    const whatsappWindow = window.open("about:blank", "_blank");
    const showWhatsAppLink = (text) => {
      statusMessage.textContent = text;
      const whatsappLink = document.createElement("a");
      whatsappLink.href = whatsappUrl;
      whatsappLink.target = "_blank";
      whatsappLink.rel = "noopener noreferrer";
      whatsappLink.textContent = "Open WhatsApp";
      statusMessage.append(" ", whatsappLink);
    };

    submitButton.disabled = true;
    statusMessage.textContent = "Saving your enquiry...";
    statusMessage.classList.remove("error");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error("The server returned an invalid response. Please email or call us.");
      }
      if (!response.ok) {
        throw new Error(
          result && typeof result.detail === "string"
            ? result.detail
            : "Please check your details and try again."
        );
      }

      form.reset();
      statusMessage.textContent = "Your enquiry was saved. WhatsApp is opening; tap Send there to message our team.";
      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.opener = null;
        whatsappWindow.location.href = whatsappUrl;
      } else {
        showWhatsAppLink("Your enquiry was saved. Continue to WhatsApp and tap Send to message our team:");
      }
    } catch (error) {
      if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
      const errorMessage = error instanceof Error ? error.message : "We couldn't save your enquiry.";
      showWhatsAppLink(`${errorMessage} You can still message our team on WhatsApp:`);
      statusMessage.classList.add("error");
    } finally {
      submitButton.disabled = false;
    }
  });
}
