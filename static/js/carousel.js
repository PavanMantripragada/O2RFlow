const burger = document.querySelector(".navbar-burger");
const menu = document.getElementById(burger.getAttribute("aria-controls"));

burger.addEventListener("click", () => {
  const open = menu.classList.toggle("is-active");
  burger.classList.toggle("is-active", open);
  burger.setAttribute("aria-expanded", String(open));
});

function makeKeyboardButton(element, label) {
  element.tabIndex = 0;
  element.setAttribute("role", "button");
  if (label) element.setAttribute("aria-label", label);
  element.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    element.click();
  });
}

makeKeyboardButton(burger);

for (const reel of document.querySelectorAll(".video-carousel")) {
  const taskReel = reel.classList.contains("task-carousel");
  const [carousel] = bulmaCarousel.attach(reel, {
    slidesToShow: taskReel ? 4 : 1,
    slidesToScroll: 1,
    centerMode: !taskReel,
    centerPadding: "0px",
    infinite: true,
    navigationKeys: false,
    breakpoints: [],
  });
  const clips = [...reel.querySelectorAll("video")];
  const pagination = reel.querySelector(".slider-pagination");
  const slideLabels = [...reel.querySelectorAll(".slider-item:not([data-cloned])")].map((slide) =>
    slide.querySelector(".task-name")?.textContent ?? slide.querySelector("video").getAttribute("aria-label")
  );
  const item = taskReel ? "task" : "execution";

  makeKeyboardButton(reel.querySelector(".slider-navigation-previous"), `Previous ${item}`);
  makeKeyboardButton(reel.querySelector(".slider-navigation-next"), `Next ${item}`);

  function selectedIndex() {
    const { length, next } = carousel.state;
    return (next + length) % length;
  }

  reel.addEventListener("click", (event) => {
    const button = event.target.closest(".slider-page, .slider-navigation-previous, .slider-navigation-next");
    if (!button || !carousel.transitioner.isAnimating()) return;

    // Finish the current move before its target is replaced by another click.
    carousel.state.next = selectedIndex();
    carousel.transitioner.apply(true);
  }, { capture: true });

  function updateDots() {
    const selected = selectedIndex();
    pagination.querySelectorAll(".slider-page").forEach((dot, index) => {
      dot.classList.toggle("is-active", index === selected);
      if (index === selected) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function setupDots() {
    pagination.querySelectorAll(".slider-page").forEach((dot, index) => {
      makeKeyboardButton(dot, slideLabels[index]);
      dot.addEventListener("click", (event) => {
        // This version of Bulma reads the dot index as a string and then adds to it.
        event.stopImmediatePropagation();
        carousel.state.next = index;
        carousel.show();
      }, { capture: true });
    });
    updateDots();
  }

  function updateActiveVideos() {
    const selected = selectedIndex();
    for (const clip of clips) {
      const slide = clip.closest(".slider-item");
      const index = Number(slide.dataset.sliderIndex);
      const active = index >= selected && index < selected + carousel.slidesToShow;
      clip.controls = active;
      if (active) clip.removeAttribute("aria-hidden");
      else clip.setAttribute("aria-hidden", "true");
    }

    updateDots();
  }

  setupDots();
  // Bulma replaces the pagination buttons on resize.
  new MutationObserver(setupDots).observe(pagination, { childList: true });
  carousel.on("show", updateActiveVideos);
  updateActiveVideos();

  // Resize the slides while reusing the loop copies created for the widest layout.
  const resize = new ResizeObserver(() => {
    const visible = taskReel ? Number(getComputedStyle(reel).getPropertyValue("--visible-tasks")) : 1;
    const width = Math.ceil(carousel.wrapper.getBoundingClientRect().width / visible);
    if (!width || (width === carousel.slideWidth && visible === carousel.slidesToShow)) return;

    carousel._breakpoint._currentBreakpoint.slidesToShow = visible;
    carousel.state.next = selectedIndex();
    carousel._setDimensions();
    carousel.transitioner.apply(true);
    updateActiveVideos();
  });
  resize.observe(carousel.wrapper);
}
