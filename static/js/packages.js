(async function () {
  const grid = document.getElementById("packages");
  if (!grid) return;
  let data = [];
  try {
    data = await (await fetch("/data/packages.json")).json();
  } catch (e) {
    console.error(e);
    grid.textContent = "Packages are unavailable right now. Please contact us.";
    return;
  }
  const naira = (n) => "\u20A6" + n.toLocaleString("en-NG");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const state = { cat: "wellness", who: "female" };
  const whoBox = document.getElementById("who");

  function make(p) {
    const el = document.createElement("article");
    el.className = "pkg";
    const h = document.createElement("h3");
    h.textContent = p.name;
    const price = document.createElement("div");
    price.className = "price";
    price.textContent = p.price == null ? "Price on request" : naira(p.price);
if (p.price == null) price.classList.add("ask");
    const total = p.groups.reduce((n, g) => n + g.items.length, 0);
    const count = document.createElement("p");
    count.className = "count";
    count.textContent = total + " tests and checks";
    const det = document.createElement("details");
    const sum = document.createElement("summary");
    sum.textContent = "See what's included";
    det.append(sum);
    for (const g of p.groups) {
      if (p.groups.length > 1) {
        const t = document.createElement("h4");
        t.textContent = g.title;
        det.append(t);
      }
      const ul = document.createElement("ul");
      for (const item of g.items) {
        const li = document.createElement("li");
        li.textContent = item;
        ul.append(li);
      }
      det.append(ul);
    }
    const label = p.audience === "all" ? p.name : p.name + " (" + cap(p.audience) + ")";
    const book = document.createElement("a");
    book.className = "btn btn-red";
    book.href = "/appointment.html?service=" + encodeURIComponent(label);
    book.textContent = "Request this package";
    el.append(h, price, count, det, book);
    return el;
  }

  function render() {
    grid.replaceChildren();
    whoBox.hidden = state.cat === "cardiac" || state.cat === "diabetes";
    data
      .filter((p) => p.category === state.cat && (p.audience === "all" || p.audience === state.who))
      .forEach((p) => grid.append(make(p)));
  }

  function wire(selector, key, attr) {
    document.querySelectorAll(selector).forEach((btn) =>
      btn.addEventListener("click", () => {
        document.querySelectorAll(selector).forEach((x) => {
          x.classList.remove("on");
          x.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("on");
        btn.setAttribute("aria-pressed", "true");
        state[key] = btn.dataset[attr];
        render();
      })
    );
  }
  wire("[data-cat]", "cat", "cat");
  wire("[data-who]", "who", "who");
  render();
})();