// Edit this one file and all four prototypes change.
// Everything except the name is placeholder text.
window.ME = {
  // true: the pages always move, even if the computer is set to "reduce motion".
  // Set this to false before publishing, so visitors who switched animation off
  // get a still picture instead. The Pause button works either way.
  alwaysMove: true,

  name: "Vaibhav",
  role: "Software engineer at Company.",
  before: "Before that, First Company and Second Company.",
  now: "Currently building Project One.",
  links: [
    { label: "GitHub", href: "#github" },
    { label: "LinkedIn", href: "#linkedin" },
    { label: "Email", href: "#email" },
  ],
  projects: [
    { name: "Project One", note: "One line on what it does.", year: "2026" },
    { name: "Project Two", note: "One line on who it helps.", year: "2025" },
    { name: "Project Three", note: "One line on why you made it.", year: "2024" },
  ],
  writing: [
    { name: "Title of a recent post", note: "What the reader will learn.", year: "2026" },
    { name: "Title of an older post", note: "What the reader will learn.", year: "2025" },
  ],
};

// Tiny helpers for putting that text on a page.
window.el = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...kids);
  return node;
};
window.linkList = () => ME.links.map((l) => el("a", { href: l.href }, l.label));
