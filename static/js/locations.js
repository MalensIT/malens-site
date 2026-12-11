(async function () {
  const grid = document.getElementById("branches");
  if (!grid) return;
  let branches = [];
  try {
    branches = await (await fetch("/data/branches.json")).json();
  } catch (e) {
    console.error(e);
    grid.textContent = "Locations are unavailable right now. Please call us.";
    return;
  }
  const tel = (n) => "+234" + n.replace(/\D/g, "").replace(/^0/, "");

  function card(b) {
    const el = document.createElement("article");
    el.className = "branch";
    el.dataset.area = b.area;
    const tag = document.createElement("span");
    tag.className = "tag area";
    tag.textContent = b.area;
    const h = document.createElement("h3");
    h.textContent = b.name;
    const addr = document.createElement("p");
    addr.className = "addr";
    addr.textContent = b.address;
    el.append(tag, h, addr);
    if (b.hours) {
      const p = document.createElement("p");
      p.className = "meta";
      p.textContent = "Hours: " + b.hours;
      el.append(p);
    }
    if (b.phone) {
      const p = document.createElement("p");
      p.className = "meta";
      const a = document.createElement("a");
      a.href = "tel:" + tel(b.phone);
      a.textContent = b.phone;
      p.append("Call: ", a);
      el.append(p);
    }
    const actions = document.createElement("div");
    actions.className = "actions";
    const map = document.createElement("a");
    map.className = "btn btn-navy";
    map.target = "_blank";
    map.rel = "noopener";
    map.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(b.address);
    map.textContent = "Get directions";
    actions.append(map);
    if (b.phone) {
      const c = document.createElement("a");
      c.className = "btn btn-ghost";
      c.href = "tel:" + tel(b.phone);
      c.textContent = "Call";
      actions.append(c);
    }
    el.append(actions);
    return el;
  }

  const nodes = branches.map(card);
  grid.append(...nodes);

  document.querySelectorAll(".filter").forEach((btn) =>
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter").forEach((x) => {
        x.classList.remove("on");
        x.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("on");
      btn.setAttribute("aria-pressed", "true");
      const f = btn.dataset.f;
      nodes.forEach((n) => { n.hidden = f !== "All" && n.dataset.area !== f; });
    })
  );
})();