"use strict";

const menu = document.querySelector(".menu-toggle");
const topBar = document.querySelector(".masthead");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  topBar.classList.toggle("open", open);
}
menu.hidden = false;
menu.addEventListener("click", () => setMenu(!topBar.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && topBar.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
topBar.addEventListener("focusout", event => {
  if (!topBar.contains(event.relatedTarget)) setMenu(false);
});

function fillTrack(input) {
  const fraction = (Number(input.value) - input.min) / (input.max - input.min);
  input.style.setProperty("--level", fraction * 100 + "%");
}

// Match LumaCurve's 320 ms ease-in-out. Nothing runs until a control is used.
// Each preview can be interrupted without finishing the previous transition.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function smoothValues(draw) {
  let values, frame;
  return (target, animate = false) => {
    if (frame) cancelAnimationFrame(frame);
    const from = values;
    if (!animate || document.hidden || reduceMotion.matches || !from || target.every((v, i) => v === from[i])) {
      values = target;
      draw(...values);
      return;
    }
    const start = performance.now();
    function step(now) {
      const t = reduceMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 320));
      const eased = t * t * (3 - 2 * t);
      values = t === 1 ? target : from.map((v, i) => v + (target[i] - v) * eased);
      draw(...values);
      if (t < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  };
}

const gamma = document.querySelector("#gamma");
if (gamma) {
  const valueLabel = document.querySelector("#gamma-value");
  const image = document.querySelector(".landscape");
  const channels = document.querySelectorAll("#gamma-map feComponentTransfer > *");
  const presets = document.querySelectorAll("[data-gamma]");
  const reset = document.querySelector("#reset");
  const moveSlider = smoothValues(value => {
    gamma.value = value;
    const g = Number(gamma.value);
    // The app uses output = input ^ (1 / gamma), independently for each color.
    channels.forEach(channel => channel.setAttribute("exponent", String(1 / g)));
    image.style.filter = g === 1 ? "none" : "url(#gamma-map)";
    valueLabel.value = g.toFixed(2);
    gamma.setAttribute("aria-valuetext", g.toFixed(2));
    fillTrack(gamma);
  });
  function preview(value, animate = false) {
    moveSlider([value], animate);
    presets.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.gamma) === value)));
  }
  const drag = () => preview(gamma.valueAsNumber);
  gamma.addEventListener("input", drag);
  gamma.addEventListener("pointerdown", drag);
  presets.forEach(button => button.addEventListener("click", () => preview(Number(button.dataset.gamma), true)));
  reset.addEventListener("click", () => preview(1, true));
  drag();
  document.querySelector(".preview").hidden = false;
}

// These examples affect their own artwork only. They keep their settings when switching rows.
const features = document.querySelector(".features");
if (features) {
  const stage = features.querySelector(".feature-stage");
  const rows = [...features.querySelectorAll("article")];
  const buttons = rows.map(row => {
    const heading = row.querySelector("h2");
    const button = document.createElement("button");
    button.type = "button";
    button.append(...heading.childNodes);
    heading.append(button);
    return button;
  });
  const examples = buttons.map((button, index) => {
    const example = document.getElementById(button.closest("h2").id.replace("-title", "-demo"));
    button.setAttribute("aria-controls", example.id);
    button.setAttribute("aria-describedby", rows[index].querySelector("p").id);
    button.addEventListener("click", () => selectFeature(index));
    return example;
  });

  function selectFeature(index) {
    if (buttons[index].getAttribute("aria-pressed") === "true") return;
    if (!stage.hidden) features.classList.add("switched");
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      rows[i].querySelector("p").hidden = i !== index;
      examples[i].hidden = i !== index;
    });
  }

  features.querySelector(".feature-list").addEventListener("keydown", event => {
    const current = buttons.indexOf(event.target);
    if (current < 0 || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const next = (current + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    selectFeature(next);
    buttons[next].focus();
  });

  function bindSlider(slider, update) {
    const move = smoothValues(position => {
      slider.value = position;
      const value = slider.valueAsNumber;
      fillTrack(slider);
      slider.nextElementSibling.value = value.toFixed(2);
      update(value);
    });
    const drag = () => move([slider.valueAsNumber]);
    slider.addEventListener("input", drag);
    slider.addEventListener("pointerdown", drag);
    drag();
    return move;
  }

  const plots = stage.querySelectorAll(".channel");
  const curves = stage.querySelectorAll("#rgb-map feComponentTransfer > *");
  const resetRGB = stage.querySelector("#clear-rgb");
  const sliders = [...stage.querySelectorAll(".channel-controls input")];
  const refreshRGB = sliders.map((slider, index) => bindSlider(slider, value => {
    const y = x => (150 * (1 - Math.pow(x / 240, 1 / value))).toFixed(2);
    // Sample more closely at the steep end of the curve.
    let path = "M0 150L1 " + y(1);
    for (let x = 4; x <= 240; x += 4) path += "L" + x + " " + y(x);
    plots[index].querySelector("path").setAttribute("d", path);
    plots[index].querySelector("circle").setAttribute("cy", y(120));
    curves[index].setAttribute("exponent", String(1 / value));
    resetRGB.disabled = sliders.every(input => Number(input.value) === 1);
  }));
  resetRGB.addEventListener("click", () => {
    refreshRGB.forEach(move => move([1], true));
  });

  const blue = stage.querySelector("#blue-map feFuncB");
  bindSlider(stage.querySelector("#match-blue"), value => {
    blue.setAttribute("exponent", String(1 / value));
  });

  const apps = stage.querySelectorAll("[data-rule]");
  const ruleChannels = stage.querySelectorAll("#rule-map feComponentTransfer > *");
  const applyRule = smoothValues(gamma => {
    ruleChannels.forEach(channel => channel.setAttribute("exponent", String(1 / gamma)));
  });
  function switchExample(app, animate = false) {
    const gamma = Number(app.dataset.rule);
    applyRule([gamma], animate);
    apps.forEach(button => button.setAttribute("aria-pressed", String(button === app)));
    stage.querySelector(".applied-rule").textContent = app.textContent.trim() + " · Gamma " + gamma.toFixed(2);
  }
  apps.forEach(app => app.addEventListener("click", () => switchExample(app, true)));
  switchExample(apps[0]);
  selectFeature(0);
  stage.hidden = false;
}

const views = document.querySelector(".views");
if (views) {
  const tiles = [...views.querySelectorAll("button")];
  const slides = tiles.map(tile => document.getElementById(tile.dataset.view));
  const viewer = document.querySelector(".viewer");
  const detail = viewer.querySelector(".detail");
  const filter = document.querySelector("#gamma-map").cloneNode(true);
  filter.id = "sample-map";
  document.querySelector(".filter-def defs").append(filter);
  const curves = [...filter.querySelectorAll("feComponentTransfer > *")];
  let current = 0;

  // Each example uses the app's master gamma multiplied by the three RGB values.
  // This filter is separate from the homepage slider and applies only to the sample desktop.
  const tint = smoothValues((...levels) => {
    curves.forEach((curve, i) => curve.setAttribute("exponent", String(1 / levels[i])));
  });
  function compare(slide, choice, animate = false) {
    const [master, ...channels] = choice.dataset.levels.split(" ").map(Number);
    tint(channels.map(value => value * master), animate);
    slide.querySelectorAll("[data-levels]").forEach(option => {
      option.setAttribute("aria-pressed", String(option === choice));
    });
  }

  function show(index) {
    if (index !== current) views.classList.add("switched");
    current = (index + tiles.length) % tiles.length;
    tiles.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === current));
      slides[i].hidden = i !== current;
    });
    const slide = slides[current];
    const choice = slide.querySelector('[data-levels][aria-pressed="true"]');
    if (choice) compare(slide, choice);
    viewer.querySelector("h3").textContent = slide.querySelector("h3").textContent;
    viewer.querySelector(".viewer-controls span").textContent = (current + 1) + " / " + tiles.length;
    if (viewer.open) detail.replaceChildren(slide.querySelector(".window").cloneNode(true));
  }

  // The thumbnails reuse the original screenshots. Wait until the gallery
  // approaches the viewport before asking the browser to load all six.
  function loadThumbnails() {
    views.classList.remove("deferred");
    tiles.forEach((tile, i) => {
      const thumb = slides[i].querySelector(".window").cloneNode(true);
      thumb.setAttribute("aria-hidden", "true");
      thumb.querySelector("img").alt = "";
      tile.append(thumb);
    });
  }
  if ("IntersectionObserver" in window) {
    views.classList.add("deferred");
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadThumbnails();
    }, { rootMargin: "120px 0px" });
    observer.observe(views.closest(".tour"));
  } else {
    loadThumbnails();
  }

  tiles.forEach((tile, i) => {
    const slide = slides[i];
    tile.addEventListener("click", () => show(i));
    const options = slide.querySelector(".compare");
    if (options) {
      slide.classList.add("adjustable");
      options.hidden = false;
      options.querySelectorAll("button").forEach(option => {
        option.addEventListener("click", () => compare(slide, option, true));
      });
    }
    const expand = slide.querySelector(".enlarge");
    if (typeof viewer.showModal === "function") {
      expand.hidden = false;
      expand.addEventListener("click", () => {
        viewer.showModal();
        show(i);
      });
    }
  });
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.querySelector(".previous").addEventListener("click", () => show(current - 1));
  viewer.querySelector(".next").addEventListener("click", () => show(current + 1));
  viewer.addEventListener("close", () => {
    if (viewer.open) return;
    detail.replaceChildren();
    // The close event can arrive after the user has already focused another control.
    if (document.activeElement === document.body || viewer.contains(document.activeElement)) {
      slides[current].querySelector(".enlarge").focus({ preventScroll: true });
    }
  });
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  for (const group of [views, viewer]) {
    group.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      show(current + (event.key === "ArrowRight" ? 1 : -1));
      if (group === views) tiles[current].focus();
    });
  }

  function enableSwipe(area) {
    let start;
    area.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    area.addEventListener("touchend", event => {
      if (!start || event.touches.length || window.visualViewport?.scale > 1) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }
  enableSwipe(detail);
  slides.forEach(slide => enableSwipe(slide.querySelector(".desktop")));
  show(0);
  views.hidden = false;
}

const search = document.querySelector("#search");
if (search) {
  const sections = document.querySelectorAll(".questions");
  const empty = document.querySelector("#no-results");
  const tally = document.querySelector("#matches");
  function filterAnswers() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const section of sections) {
      let shown = 0;
      for (const item of section.querySelectorAll("details")) {
        const text = (section.querySelector("h2").textContent + " " + item.textContent).toLowerCase();
        item.hidden = !terms.every(term => text.includes(term));
        if (!item.hidden) shown++;
      }
      count += shown;
      section.hidden = shown === 0;
    }
    empty.hidden = count > 0;
    tally.textContent = search.value.trim() ? count + (count === 1 ? " answer" : " answers") : "";
  }
  search.closest(".search-box").hidden = false;
  search.addEventListener("input", filterAnswers);
  filterAnswers();
}
