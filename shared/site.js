/* The page text and menu that the newer prototypes share. */
window.makeSite = ({ nav, panel, onShow, onHover } = {}) => {
  const list = (items) => el("ul", {}, ...items.map((p) => el("li", {}, el("a", { href: "#" }, p.name), el("p", {}, p.note))));
  const pages = [
    { id: "about", label: "About", body: () => [el("p", {}, ME.role), el("p", {}, ME.before), el("p", {}, ME.now)] },
    { id: "work", label: "Work", body: () => [list(ME.projects)] },
    { id: "writing", label: "Writing", body: () => [list(ME.writing)] },
    { id: "contact", label: "Contact", body: () => [el("ul", { class: "row" }, ...linkList().map((a) => el("li", {}, a)))] },
  ];
  const site = { pages, page: pages[0], hover: null };
  const show = (p, first) => {
    site.page = p;
    for (const q of pages) q === p ? q.link?.setAttribute("aria-current", "page") : q.link?.removeAttribute("aria-current");
    panel?.replaceChildren(...p.body());
    onShow?.(p, first);
  };
  const point = (p) => { site.hover = p; onHover?.(p); };
  for (const p of pages) {
    p.link = el("a", { href: "#" + p.id }, p.label);
    p.link.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && point(p));
    p.link.addEventListener("pointerleave", () => point(null));
    p.link.addEventListener("focus", () => p.link.matches(":focus-visible") && point(p));
    p.link.addEventListener("blur", () => point(null));
    p.link.addEventListener("click", () => site.page === p && onShow?.(p));
    nav?.append(p.link);
  }
  const read = () => pages.find((p) => "#" + p.id === location.hash);
  addEventListener("hashchange", () => read() && show(read()));
  site.start = () => show(read() || pages[0], true);
  return site;
};
/** One quiet line with the name and links, for pages whose subject is an idea. */
window.byline = () => el("footer", { class: "byline" }, el("span", {}, ME.name), ...linkList());
