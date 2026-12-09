const showQoQaMedia = Lightbox.prototype.showMedia;
Lightbox.prototype.showMedia = function () {
    this.el.classList.add("qoqa-gallery");
    this.el.classList.toggle("qoqa-tall", this.gallery === "qoqa-shorts");

    const item = this.images?.[this.index];
    if (item) this.title = item.dataset.title;
    showQoQaMedia.call(this);

    const image = this.body.querySelector("img");
    if (image) image.alt = this.title || "";
    const player = this.body.querySelector("iframe");
    if (player) player.title = this.title || "Vimeo";
};

const shortsCover = document.querySelector('[data-id="qoqa-v3-short-cover"] .overlay');
if (shortsCover) {
    const preview = shortsCover.querySelector("video");
    const startPreview = event => {
        if (event.pointerType === "touch" || !preview.paused) return;
        preview.play().then(() => {
            if (shortsCover.matches(":hover")) preview.classList.add("is-visible");
            else preview.pause();
        }).catch(() => {});
    };
    shortsCover.addEventListener("pointerenter", startPreview);
    shortsCover.addEventListener("pointermove", startPreview);
}
