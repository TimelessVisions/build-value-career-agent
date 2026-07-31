const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

const depthElements = [...document.querySelectorAll("[data-depth]")];
const scenes = [...document.querySelectorAll("[data-scene]")];
const nav = document.querySelector(".siteNav");
let scrollFrame = 0;
const clamp = value => Math.max(0, Math.min(1, value));

function updateScrollScenes() {
  scrollFrame = 0;
  nav?.toggleAttribute("data-scrolled", scrollY > 24);
  if (reduceMotion) return;
  const viewport = innerHeight;
  for (const scene of scenes) {
    const rect = scene.getBoundingClientRect();
    const progress = clamp((viewport - rect.top) / (viewport + rect.height));
    scene.style.setProperty("--scene-progress", progress.toFixed(3));
    scene.style.setProperty("--scene-shift", `${((progress - .5) * 42).toFixed(1)}px`);
    scene.style.setProperty("--scene-angle", `${((progress - .5) * 7).toFixed(2)}deg`);
  }
  for (const element of depthElements) {
    const scene = element.closest("[data-scene]") ?? element;
    const rect = scene.getBoundingClientRect();
    const centerDelta = (rect.top + rect.height / 2 - viewport / 2) / Math.max(viewport, rect.height);
    const offset = Math.max(-1, Math.min(1, centerDelta)) * Number(element.dataset.depth || 0) * -280;
    element.style.translate = `0 ${offset.toFixed(1)}px`;
  }
}

function requestSceneUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollScenes);
}

if (scenes.length || nav) {
  addEventListener("scroll", requestSceneUpdate, { passive: true });
  addEventListener("resize", requestSceneUpdate, { passive: true });
  updateScrollScenes();
}

const pointerField = document.querySelector("[data-pointer-field]");
if (pointerField && finePointer && !reduceMotion) {
  let frame = 0;
  pointerField.addEventListener("pointermove", event => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      const bounds = pointerField.getBoundingClientRect();
      pointerField.style.setProperty("--pointer-x", ((event.clientX - bounds.left) / bounds.width - .5).toFixed(3));
      pointerField.style.setProperty("--pointer-y", ((event.clientY - bounds.top) / bounds.height - .5).toFixed(3));
      frame = 0;
    });
  });
  pointerField.addEventListener("pointerleave", () => {
    pointerField.style.setProperty("--pointer-x", 0);
    pointerField.style.setProperty("--pointer-y", 0);
  });
}

const story = document.querySelector(".storyStage");
const steps = [...document.querySelectorAll(".flowStep")];
if (story && steps.length) {
  const stepObserver = new IntersectionObserver(entries => {
    const active = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!active) return;
    story.dataset.step = active.target.dataset.step;
    steps.forEach(step => step.toggleAttribute("data-active", step === active.target));
  }, { rootMargin: "-34% 0px -34%", threshold: [0, .25, .5, .75] });
  steps.forEach(step => stepObserver.observe(step));
}

const reveals = [...document.querySelectorAll(".revealOnView")];
reveals.forEach((element, index) => element.style.setProperty("--reveal-delay", `${index % 4 * 60}ms`));
if (reduceMotion) reveals.forEach(element => element.dataset.visible = "");
else {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.dataset.visible = "";
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: .18 });
  reveals.forEach(element => revealObserver.observe(element));
}

const motionToggle = document.querySelector("#motionToggle");
motionToggle?.addEventListener("click", () => {
  const band = motionToggle.closest(".signalBand");
  const paused = band.toggleAttribute("data-paused");
  motionToggle.setAttribute("aria-pressed", String(paused));
  motionToggle.textContent = paused ? "Play signals" : "Pause signals";
});
