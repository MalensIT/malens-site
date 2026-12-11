(async function () {
  const directory = document.getElementById("service-directory");
  if (!directory) return;

  function showError(error) {
    console.error("Could not load the Malens service catalogue.", error);
    const message = document.createElement("p");
    message.className = "service-directory-error";
    message.append("The full service list could not be loaded. Please ");
    const link = document.createElement("a");
    link.href = "/contact.html";
    link.textContent = "contact our team";
    message.append(link, " for assistance.");
    directory.replaceChildren(message);
    directory.setAttribute("aria-busy", "false");
  }

  try {
    const response = await fetch("/data/services.json");
    if (!response.ok) throw new Error(`Catalogue request failed (HTTP ${response.status}).`);
    const catalogue = await response.json();
    if (!Array.isArray(catalogue.categories)) throw new Error("Catalogue data has an invalid format.");

    const categories = catalogue.categories.map((category) => {
      if (typeof category.name !== "string" || !Array.isArray(category.items)) {
        throw new Error("A catalogue category has an invalid format.");
      }

      const details = document.createElement("details");
      details.className = "service-category";
      const summary = document.createElement("summary");
      const name = document.createElement("span");
      name.textContent = category.name;
      const count = document.createElement("span");
      count.className = "service-category-count";
      count.textContent = `${category.items.length} listed`;
      summary.append(name, count);

      const list = document.createElement("ul");
      list.className = "service-name-list";
      for (const item of category.items) {
        if (typeof item !== "string") continue;
        const entry = document.createElement("li");
        entry.textContent = item;
        list.appendChild(entry);
      }
      details.append(summary, list);
      return details;
    });

    directory.replaceChildren(...categories);
    directory.setAttribute("aria-busy", "false");
  } catch (error) {
    showError(error);
  }
})();
