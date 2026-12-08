const project = document.querySelector(".qoqa-project");
const viewer = project.querySelector("dialog");
const media = viewer.querySelector("div");
let trigger;

project.addEventListener("click", event => {
  const tile = event.target.closest(".qoqa-video");
  if (!tile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;
  event.preventDefault();
  trigger = tile;
  const item = document.createElement("iframe");
  viewer.setAttribute("aria-label", tile.dataset.title);
  const player = new URL(tile.href);
  player.searchParams.set("autoplay", "1");
  item.src = player.href;
  item.title = tile.dataset.title;
  item.allow = "autoplay; fullscreen; picture-in-picture";
  viewer.style.setProperty("--viewer-ratio", tile.dataset.ratio);
  media.replaceChildren(item);
  viewer.showModal();
});
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("close", () => {
  media.replaceChildren();
  trigger?.focus();
});

const shorts = project.querySelector(".qoqa-shorts");
const controls = project.querySelector(".qoqa-scroll-controls");
if (shorts && controls && shorts.children.length > 1) {
  const [back, next] = controls.querySelectorAll("button");
  const refresh = () => {
    back.disabled = shorts.scrollLeft <= 1;
    next.disabled = shorts.scrollLeft + shorts.clientWidth >= shorts.scrollWidth - 1;
    controls.hidden = back.disabled && next.disabled;
  };
  controls.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const stride = shorts.children[1].offsetLeft - shorts.children[0].offsetLeft;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    shorts.scrollBy({left: Number(button.dataset.direction) * stride, behavior: reduceMotion ? "instant" : "smooth"});
  });
  shorts.addEventListener("scroll", refresh, {passive: true});
  new ResizeObserver(refresh).observe(shorts);
  refresh();
}
