const $ = (q) => document.querySelector(q);
const all = (q) => Array.from(document.querySelectorAll(q));
const dialog = $("dialog");
const body = $("#body");
const cards = all(".card");
const storageKey = "steamscope:saved:1";
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) || {};
} catch {}
function bookmarks() {
  all("[data-save]").forEach((el) => {
    const marked = !!saved[el.dataset.save];
    el.setAttribute("aria-pressed", marked);
    el.title = marked ? "取消收藏" : "加入收藏";
  });
  $("#saved b").textContent = Object.keys(saved).length || "";
}
function present(fragment) {
  body.replaceChildren(fragment);
  dialog.showModal();
  dialog.scrollTop = 0;
}
function library() {
  const list = document.createElement("div");
  list.className = "detailbody library";
  const h = document.createElement("h2");
  h.textContent = "我的收藏";
  list.append(h);
  if (!Object.keys(saved).length)
    list.append("还没有收藏。点击游戏封面上的书签即可加入。");
  for (const [key, g] of Object.entries(saved).reverse()) {
    const row = document.createElement("div");
    const link = document.createElement("a");
    link.textContent = g.name + " ↗";
    if (/^https?:\/\//.test(g.url)) {
      link.href = g.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    const del = document.createElement("button");
    del.textContent = "移除";
    del.dataset.save = key;
    row.append(link, del);
    list.append(row);
  }
  present(list);
}
function save(key) {
  if (saved[key]) delete saved[key];
  else {
    const item = cards.find((c) => c.dataset.key === key);
    const detail = document.getElementById("item-" + item.dataset.id).content;
    saved[key] = {
      name: item.querySelector(".title strong").textContent,
      url: detail.querySelector(".actions a")?.href || "",
    };
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {}
  bookmarks();
  if ($(".library")) library();
}
let slide = 0,
  filter = "all";
function show(n) {
  const items = all(".slide");
  slide = (n + items.length) % items.length;
  items.forEach((el, i) => (el.hidden = i !== slide));
  all(".dot").forEach((el, i) => el.setAttribute("aria-pressed", i === slide));
}
function update() {
  const q = $("input").value.toLowerCase().trim();
  const by = $("select").value;
  let visible = 0;
  for (const c of cards) {
    c.hidden =
      !(filter === "all" || c.dataset.kinds.split("|").includes(filter)) ||
      !c.dataset.search.includes(q);
    if (!c.hidden) visible++;
    const rank = c.querySelector(".score");
    if (rank)
      rank.innerHTML =
        filter === "indie" && by === "score"
          ? "独立 #" + (Number(c.dataset.indie) + 1)
          : rank.dataset.original;
  }
  $("#total").textContent = visible + " 款";
  $("#empty").hidden = visible > 0;
  all("[data-filter]").forEach((el) =>
    el.setAttribute("aria-pressed", el.dataset.filter === filter),
  );
  const sorted = cards.slice().sort((a, b) => {
    if (by === "score")
      return filter === "indie"
        ? a.dataset.indie - b.dataset.indie
        : a.dataset.id - b.dataset.id;
    if (by === "date") return b.dataset.date.localeCompare(a.dataset.date);
    return Number(b.dataset[by]) - Number(a.dataset[by]);
  });
  $(".grid").replaceChildren(...sorted);
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (event.target === dialog && !event.target.closest("#body")) dialog.close();
  if (!button) return;
  const d = button.dataset;
  if (d.details != null) {
    present($("#item-" + d.details).content.cloneNode(true));
    bookmarks();
  }
  if (d.slide != null) show(Number(d.slide));
  if (d.step) show(slide + Number(d.step));
  if (d.save) save(d.save);
  if (button.id === "saved") library();
  if (button.id === "close") dialog.close();
  if (button.id === "rules") present($("#explain").content.cloneNode(true));
  if (d.filter || button.id === "clear") {
    filter = d.filter || "all";
    if (button.id === "clear") $("input").value = "";
    $("select").value = filter === "online" ? "online" : "score";
    update();
  }
});
function fallback(img) {
  const sources = (img.dataset.backup || "").split(" ").filter(Boolean);
  const next = sources.shift();
  if (!next) return img.remove();
  img.dataset.backup = sources.join(" ");
  img.src = next;
}
document.addEventListener(
  "error",
  (e) => {
    if (e.target instanceof HTMLImageElement) fallback(e.target);
  },
  true,
);
all("img")
  .filter((i) => i.complete && !i.naturalWidth)
  .forEach(fallback);
bookmarks();
if ($(".grid")) {
  all(".card .score").forEach((el) => (el.dataset.original = el.innerHTML));
  $("input").addEventListener("input", update);
  $("select").addEventListener("change", update);
  update();
}
