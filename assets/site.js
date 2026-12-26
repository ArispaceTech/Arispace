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
    gamma.style.setProperty("--level", (g - gamma.min) / (gamma.max - gamma.min) * 100 + "%");
    presets.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.gamma) === g)));
  }
  gamma.addEventListener("input", () => preview(gamma.value));
  presets.forEach(button => button.addEventListener("click", () => preview(button.dataset.gamma)));
  reset.addEventListener("click", () => preview(1));
  preview(gamma.value);
  document.querySelector(".preview").hidden = false;
}

const views = document.querySelector(".views");
if (views) {
  const buttons = views.querySelectorAll("button");
  function showView(target) {
    for (const button of buttons) {
      const active = button === target;
      button.setAttribute("aria-pressed", String(active));
      document.getElementById(button.dataset.view).hidden = !active;
    }
  }
  for (const button of buttons) button.addEventListener("click", () => showView(button));
  showView(buttons[0]);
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
