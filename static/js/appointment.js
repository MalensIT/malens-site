const form = document.getElementById("appointment-form");
const serviceInput = document.getElementById("appointment-service");
const statusMessage = document.getElementById("appointment-status");

if (form) {
  const requestedService = new URLSearchParams(window.location.search).get("service");
  if (requestedService && serviceInput) serviceInput.value = requestedService.slice(0, 90);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!(form instanceof HTMLFormElement) || !statusMessage) return;

    const submitButton = form.querySelector('button[type="submit"]');
    if (!(submitButton instanceof HTMLButtonElement)) return;

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.message = "Appointment request. Please contact me to arrange a branch and time.";
    payload.submission_type = "appointment";

    submitButton.disabled = true;
    statusMessage.textContent = "Sending your appointment request...";
    statusMessage.classList.remove("error");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error("The server returned an invalid response. Please call or email our team.");
      }
      if (!response.ok) {
        throw new Error(
          result && typeof result.detail === "string"
            ? result.detail
            : "Please check your details and try again."
        );
      }

      const reference = result && typeof result.reference === "string"
        ? result.reference
        : "";
      if (!/^AP-[A-F0-9]{16}$/.test(reference)) {
        form.reset();
        statusMessage.textContent = "Your request was received, but a valid reference number was not returned. Please contact Malens before submitting again.";
        statusMessage.classList.add("error");
        return;
      }

      form.reset();
      statusMessage.textContent = `Your appointment request has been received. Reference: ${reference}. Keep this number if you contact us. Our team will contact you to arrange a branch and time. Your appointment is not confirmed until our team follows up.`;
    } catch (error) {
      statusMessage.textContent = error instanceof Error
        ? error.message
        : "We couldn't send your request. Please call or email our team.";
      statusMessage.classList.add("error");
    } finally {
      submitButton.disabled = false;
    }
  });
}
