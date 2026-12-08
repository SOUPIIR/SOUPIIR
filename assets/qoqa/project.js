const project = document.querySelector(".qoqa-project");
const viewer = project.querySelector("dialog");
const media = viewer.querySelector("div");
let trigger;

project.addEventListener("click", event => {
  const tile = event.target.closest(".qoqa-video, .qoqa-image");
  if (!tile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;
  event.preventDefault();
  trigger = tile;
  const isVideo = tile.classList.contains("qoqa-video");
  const item = document.createElement(isVideo ? "iframe" : "img");
  viewer.setAttribute("aria-label", tile.dataset.title);
  if (isVideo) {
    const player = new URL(tile.href);
    player.searchParams.set("autoplay", "1");
    item.src = player.href;
    item.title = tile.dataset.title;
    item.allow = "autoplay; fullscreen; picture-in-picture";
    viewer.style.setProperty("--viewer-ratio", tile.dataset.ratio);
  } else {
    item.src = tile.href;
    item.alt = tile.dataset.title;
  }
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
