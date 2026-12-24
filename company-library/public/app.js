/* ---------- Copy buttons ---------- */
addEventListener("click", async (e) => {
  const button = e.target.closest?.("[data-copy]");
  if (!button) return;
  const label = button.dataset.label ?? button.textContent;
  button.dataset.label = label;
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Couldn't copy";
  }
  setTimeout(() => (button.textContent = label), 1500);
});

addEventListener("submit", (e) => {
  const ask = e.target.dataset?.ask;
  if (ask && !confirm(ask)) return e.preventDefault();
  if (e.target.matches("[data-starter]")) return;
  // One click, one change.
  setTimeout(() => e.target.querySelectorAll("button").forEach((b) => (b.disabled = true)));
});
addEventListener("pageshow", (e) => e.persisted && document.querySelectorAll("form button").forEach((b) => (b.disabled = false)));

const join = document.querySelector("[data-join]");
if (join) join.elements.secret.value = location.hash.slice(1);

/* ---------- Live previews ---------- */
const AT_ONCE = 3;
const SMALL = 460;
const LARGE = 1100;
const queue = [];
let busy = 0;

/** Draws a component in a frame that can't reach this page. */
function show(box, width) {
  if (box.frame) return;
  const frame = document.createElement("iframe");
  frame.title = `${box.dataset.title}, live preview`;
  frame.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
  frame.src = "/frame";
  const card = !box.classList.contains("big");
  if (card) {
    frame.tabIndex = -1;
    frame.inert = true;
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    busy--;
    next();
  };
  busy++;
  const slow = setTimeout(finish, 15000);
  const size = (w) => {
    if (!card) return;
    frame.style.width = `${w}px`;
    frame.style.height = `${(w * box.clientHeight) / box.clientWidth}px`;
    frame.style.scale = String(box.clientWidth / w);
  };
  size(width ?? LARGE);
  const listen = async (e) => {
    if (e.source !== frame.contentWindow) return;
    const { frame: what, wide, tall } = e.data ?? {};
    if (what === "ready") {
      try {
        const res = await fetch(`/api/preview/${box.dataset.preview}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        frame.contentWindow?.postMessage(data, "*");
      } catch {
        box.dataset.state = "failed";
        finish();
      }
    } else if (what === "drawn") {
// Small things are drawn closer up.
      if (card && tall > 0 && wide < SMALL - 60 && tall < SMALL * 0.7) size(SMALL);
      else if (card && tall > 0 && tall < 300) size(700);
      box.dataset.state = "drawn";
      clearTimeout(slow);
      finish();
    } else if (what === "failed" && box.dataset.state !== "drawn") {
      box.dataset.state = "failed";
      box.querySelector("p")?.remove();
      const why = document.createElement("p");
      why.textContent = card ? "No preview" : `No preview: ${e.data.why}`;
      box.append(why);
      clearTimeout(slow);
      finish();
    }
  };
  addEventListener("message", listen);
  box.frame = { frame, stop: () => (removeEventListener("message", listen), clearTimeout(slow), finish()) };
  box.append(frame);
}
function hide(box) {
  box.frame?.stop();
  box.frame?.frame.remove();
  box.frame = null;
  delete box.dataset.state;
  box.querySelector("p")?.remove();
}
function next() {
  while (busy < AT_ONCE && queue.length) show(queue.shift());
}
const watch = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const waiting = queue.indexOf(target);
      if (isIntersecting && !target.frame && waiting < 0) queue.push(target);
      else if (!isIntersecting) {
        if (waiting >= 0) queue.splice(waiting, 1);
        hide(target);
      }
    }
    next();
  },
  { rootMargin: "300px" },
);
document.querySelectorAll("[data-preview]").forEach((box) => watch.observe(box));

for (const button of document.querySelectorAll("[data-width]"))
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-width]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    const box = document.querySelector(".preview.big");
    box.style.maxWidth = button.dataset.width ? `${button.dataset.width}px` : "";
  });

/* ---------- Search and tags ---------- */
const search = document.querySelector("[data-filter]");
if (search) {
  const cards = [...document.querySelectorAll("[data-words]")];
  const tags = [...document.querySelectorAll("[data-tag]")];
  const url = new URL(location.href);
  const apply = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const on = tags.filter((t) => t.getAttribute("aria-pressed") === "true").map((t) => t.dataset.tag);
    let shown = 0;
    for (const card of cards) {
      const fits = words.every((w) => card.dataset.words.includes(w)) && on.every((t) => card.dataset.tags.split("|").includes(t));
      card.hidden = !fits;
      if (fits) shown++;
    }
    document.querySelector(".none").hidden = shown > 0;
    url.searchParams.delete("q");
    if (search.value) url.searchParams.set("q", search.value);
    history.replaceState(null, "", url);
  };
  search.value = url.searchParams.get("q") ?? "";
  search.addEventListener("input", apply);
  for (const t of tags)
    t.addEventListener("click", () => {
      t.setAttribute("aria-pressed", String(t.getAttribute("aria-pressed") !== "true"));
      apply();
    });
  if (search.value) apply();
}

/* ---------- Starter sets ---------- */
const starter = document.querySelector("[data-starter]");
starter?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const say = (text) => (starter.querySelector("[data-progress]").textContent = text);
  const sets = [...starter.elements.set].filter((s) => s.checked).map((s) => s.value);
  if (!sets.length) return say("Choose a set first.");
  const button = starter.querySelector("button");
  button.disabled = true;
  const call = async (path, options) => {
    const res = await fetch(path, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  };
  try {
    say("Looking up the components…");
    const all = sets.includes("everything") ? await call("/api/shifu") : [...new Set(sets.join(" ").split(" "))];
    let added = 0;
    let outcome = "done";
    for (let i = 0; i < all.length; i += 6) {
      say(`Adding ${Math.min(i + 6, all.length)} of ${all.length}…`);
      const done = await call("/api/add", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ from: all.slice(i, i + 6) }) });
      added += done.added;
      outcome = done.outcome;
    }
    if (outcome === "done" && added) location.href = "/";
    else say(added ? "Sent to an editor to decide." : "You already have all of these.");
  } catch (err) {
    say(`Stopped: ${err.message} Press the button to carry on.`);
  }
  button.disabled = false;
});
