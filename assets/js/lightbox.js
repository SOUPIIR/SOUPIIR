let activeLightbox = null;

function getFilmId(link) {
    if (link.getAttribute("lightbox") !== "iframe") return null;
    const url = new URL(link.getAttribute("url") || link.href, document.baseURI);
    if (url.origin !== "https://player.vimeo.com") return null;
    return url.pathname.match(/^\/video\/(\d+)\/?$/)?.[1] || null;
}

function openSharedFilm(container = document) {
    const id = new URL(location.href).searchParams.get("film");
    if (!id) return;
    const link = Array.from(container.querySelectorAll('a[lightbox="iframe"]'))
        .find(candidate => getFilmId(candidate) === id);
    if (!link?.lightbox) return;
    link.lightbox.openedFromShare = true;
    link.lightbox.open();
}

var Lightbox = function (elem) {
    this.trigger = elem;
    this.el = document.querySelector(".lightbox");
    this.body = document.querySelector(".lightbox .body");
    this.content = document.querySelector(".lightbox .content");
    this.type = elem.getAttribute("lightbox");
    this.text = elem.getAttribute("data-description");
    this.title = elem.getAttribute("data-title");
    this.href = elem.getAttribute("url") || elem.getAttribute("href");
    this.gallery = elem.getAttribute("data-gallery");
    this.image = null;
    this.video = null;
    this.init();
};

Lightbox.prototype.init = function () {
    var _this = this;

    if (!this.el) this.create();

    this.trigger.addEventListener("click", function (e) {
        e.preventDefault();
        _this.open();
    });
};

Lightbox.prototype.create = function () {
    var _this = this,
        cl = document.createElement("div"),
        bd = document.createElement("div"),
        share = document.createElement("button");

    this.el = document.createElement("div");
    this.content = document.createElement("div");
    this.body = document.createElement("div");

    this.el.classList.add("lightbox");
    bd.classList.add("backdrop");
    cl.classList.add("close");
    this.content.classList.add("content");
    this.body.classList.add("body");

    cl.innerHTML = "✕";

    this.el.appendChild(bd);
    share.type = "button";
    share.className = "lightbox-share";
    share.textContent = "Share ↗";
    share.hidden = true;
    share.setAttribute("aria-live", "polite");
    share.addEventListener("click", () => activeLightbox?.shareFilm());
    this.content.appendChild(share);
    this.content.appendChild(cl);
    this.content.appendChild(this.body);
    this.el.appendChild(this.content);
    document.body.appendChild(this.el);

    cl.addEventListener("click", () => activeLightbox?.close());
    bd.addEventListener("click", () => activeLightbox?.close());

    this.el.addEventListener(
        "transitionend",
        function () {
            if (_this.isOpen()) return;
            _this.el.classList.remove("show");
            _this.body.innerHTML = "";
        },
        false
    );
};

Lightbox.prototype.loadImage = function () {
    this.image = new Image();
    this.image.src = this.href;
    this.body.appendChild(this.image);
};

Lightbox.prototype.loadIframe = function () {
    this.body.innerHTML = `
        <iframe src="${ this.href }" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" referrerpolicy="strict-origin-when-cross-origin"></iframe>
        <h2 class="glitch">${ (this.title || "") }</h2>
        <p>${ (this.text || "") }</p>
    `;
};

Lightbox.prototype.open = function () {
    this.pageURL = new URL(location.href);
    this.gallery = this.trigger.getAttribute("data-gallery");

    if (this.gallery) {
        this.images = Array.from(
            document.querySelectorAll('[data-gallery="' + this.gallery + '"]')
        );
        this.index = this.images.indexOf(this.trigger);
        this.href =
            this.images[this.index].getAttribute("url") ||
            this.images[this.index].getAttribute("href");
        this.type = this.images[this.index].getAttribute("lightbox");
        this.showMedia();
        this.addNav();
    } else {
        this.showMedia();
        this.content.querySelectorAll(".nav").forEach((el) => el.remove());
    }

    activeLightbox = this;
    this.el.classList.add("show");
    this.el.offsetHeight;
    this.el.classList.add("open");
};

Lightbox.prototype.addNav = function () {
    var _this = this;
    this.content.querySelectorAll(".nav").forEach((el) => el.remove());

    if (this.gallery && this.images && this.images.length > 1) {
        var prev = document.createElement("div");
        var next = document.createElement("div");
        prev.classList.add("nav", "prev");
        next.classList.add("nav", "next");
        prev.innerHTML = "&#10094;";
        next.innerHTML = "&#10095;";
        this.content.appendChild(prev);
        this.content.appendChild(next);

        prev.addEventListener("click", function (e) {
            e.stopPropagation();
            _this.prev();
        });
        next.addEventListener("click", function (e) {
            e.stopPropagation();
            _this.next();
        });
    }
};

Lightbox.prototype.showMedia = function () {
    const share = this.content.querySelector(".lightbox-share");
    const link = this.gallery ? this.images[this.index] : this.trigger;
    this.filmId = getFilmId(link);
    this.title = link.dataset.title;
    share.hidden = !this.filmId;
    share.textContent = "Share ↗";
    clearTimeout(this.shareFeedback);
    this.body.innerHTML = "";
    switch (this.type) {
        case "image":
            this.loadImage();
            break;
        default:
            this.loadIframe();
    }
};

Lightbox.prototype.shareFilm = async function () {
    if (!this.filmId) return;
    const id = this.filmId;
    const url = new URL(this.pageURL);
    url.hash = "";
    url.searchParams.set("film", id);
    const data = {title: this.title || "SOUPIIR", url: url.href};

    if (typeof navigator.share === "function") {
        try {
            await navigator.share(data);
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
        }
    }

    try {
        await navigator.clipboard.writeText(data.url);
    } catch {
        window.prompt("Copy this SOUPIIR link", data.url);
        return;
    }

    if (activeLightbox !== this || this.filmId !== id) return;
    const button = this.content.querySelector(".lightbox-share");
    button.textContent = "Link copied";
    clearTimeout(this.shareFeedback);
    this.shareFeedback = setTimeout(() => { button.textContent = "Share ↗"; }, 1800);
};

Lightbox.prototype.close = function () {
    this.el.classList.remove("open");
    this.body.replaceChildren();
    activeLightbox = null;
    this.trigger.focus({preventScroll: true});

    if (this.openedFromShare) {
        const url = new URL(location.href);
        url.searchParams.delete("film");
        history.replaceState(history.state, "", url);
        this.openedFromShare = false;
    } else if (this.pushedHistory) {
        history.back();
    }
    this.pushedHistory = false;
};

Lightbox.prototype.isOpen = function () {
    return this.el.classList.contains("open");
};

Lightbox.prototype.next = function () {
    if (!this.gallery) return;
    this.index = (this.index + 1) % this.images.length;
    this.href =
        this.images[this.index].getAttribute("url") ||
        this.images[this.index].getAttribute("href");
    this.type = this.images[this.index].getAttribute("lightbox");
    this.showMedia();
};

Lightbox.prototype.prev = function () {
    if (!this.gallery) return;
    this.index = (this.index - 1 + this.images.length) % this.images.length;
    this.href =
        this.images[this.index].getAttribute("url") ||
        this.images[this.index].getAttribute("href");
    this.type = this.images[this.index].getAttribute("lightbox");
    this.showMedia();
};

// === Global keydown handler ===
document.addEventListener("keydown", function (e) {
    if (!activeLightbox) return;

    if (e.key === "Escape") {
        activeLightbox.close();
    } else if (e.key === "ArrowRight") {
        activeLightbox.next();
    } else if (e.key === "ArrowLeft") {
        activeLightbox.prev();
    }
});
