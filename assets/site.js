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

const gamma = document.querySelector("#gamma");
if (gamma) {
  const valueLabel = document.querySelector("#gamma-value");
  const image = document.querySelector(".landscape");
  const channels = document.querySelectorAll("#gamma-map feComponentTransfer > *");
  const presets = document.querySelectorAll("[data-gamma]");
  const reset = document.querySelector("#reset");
  function preview(value) {
    gamma.value = value;
    const g = Number(gamma.value);
    // The app uses output = input ^ (1 / gamma), independently for each color.
    channels.forEach(channel => channel.setAttribute("exponent", String(1 / g)));
    image.style.filter = g === 1 ? "none" : "url(#gamma-map)";
    valueLabel.value = g.toFixed(2);
    gamma.setAttribute("aria-valuetext", g.toFixed(2));
    fillTrack(gamma);
    presets.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.gamma) === g)));
  }
  gamma.addEventListener("input", () => preview(gamma.value));
  presets.forEach(button => button.addEventListener("click", () => preview(button.dataset.gamma)));
  reset.addEventListener("click", () => preview(1));
  preview(gamma.value);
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
    function refresh() {
      const value = Number(slider.value);
      fillTrack(slider);
      slider.nextElementSibling.value = value.toFixed(2);
      update(value);
    }
    slider.addEventListener("input", refresh);
    refresh();
    return refresh;
  }

  const plots = stage.querySelectorAll(".channel");
  const curves = stage.querySelectorAll("#rgb-map feComponentTransfer > *");
  const resetRGB = stage.querySelector("#clear-rgb");
  const sliders = [...stage.querySelectorAll(".channel-controls input")];
  const refreshRGB = sliders.map((slider, index) => bindSlider(slider, value => {
    const y = x => (150 * (1 - Math.pow(x / 240, 1 / value))).toFixed(2);
    let path = "M0 150";
    for (let x = 1; x <= 240; x++) path += "L" + x + " " + y(x);
    plots[index].querySelector("path").setAttribute("d", path);
    plots[index].querySelector("circle").setAttribute("cy", y(120));
    curves[index].setAttribute("exponent", String(1 / value));
    resetRGB.disabled = sliders.every(input => Number(input.value) === 1);
  }));
  resetRGB.addEventListener("click", () => {
    sliders.forEach((slider, index) => {
      slider.value = 1;
      refreshRGB[index]();
    });
  });

  const blue = stage.querySelector("#blue-map feFuncB");
  bindSlider(stage.querySelector("#match-blue"), value => {
    blue.setAttribute("exponent", String(1 / value));
  });

  const apps = stage.querySelectorAll("[data-rule]");
  function switchExample(app) {
    const gamma = Number(app.dataset.rule);
    stage.querySelectorAll("#rule-map feComponentTransfer > *").forEach(channel => {
      channel.setAttribute("exponent", String(1 / gamma));
    });
    apps.forEach(button => button.setAttribute("aria-pressed", String(button === app)));
    stage.querySelector(".applied-rule").textContent = app.textContent.trim() + " · Gamma " + gamma.toFixed(2);
  }
  apps.forEach(app => app.addEventListener("click", () => switchExample(app)));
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
  function compare(slide, choice) {
    const [master, ...channels] = choice.dataset.levels.split(" ").map(Number);
    curves.forEach((curve, i) => curve.setAttribute("exponent", String(1 / (master * channels[i]))));
    slide.querySelectorAll("[data-levels]").forEach(option => {
      option.setAttribute("aria-pressed", String(option === choice));
    });
  }

  function show(index) {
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

  tiles.forEach((tile, i) => {
    const slide = slides[i];
    const thumb = slide.querySelector(".window").cloneNode(true);
    thumb.setAttribute("aria-hidden", "true");
    thumb.querySelector("img").alt = "";
    tile.append(thumb);
    tile.addEventListener("click", () => show(i));
    const options = slide.querySelector(".compare");
    if (options) {
      slide.classList.add("adjustable");
      options.hidden = false;
      options.querySelectorAll("button").forEach(option => {
        option.addEventListener("click", () => compare(slide, option));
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
