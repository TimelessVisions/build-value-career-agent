const tones = {
  electric: ["Make the first frame feel charged before the idea is explained.", "Hard contrast, acid highlights, graphic silhouettes, and movement that lands on the beat.", "Build a distorted FL Studio pulse, then carve one clean breath before the payoff."],
  intimate: ["Make one human detail carry the emotional weight of the whole piece.", "Close texture, warm shadow, shallow focus, and camera movement that feels observant.", "Start with room tone and a fragile motif; let silence do as much work as the score."],
  uncanny: ["Let the familiar behave one degree wrong, then refuse to explain it.", "Controlled symmetry, impossible continuity, slow movement, and one disruptive color.", "Stretch a recognizable sound until it becomes atmosphere, then interrupt it with a dry transient."],
  defiant: ["Turn resistance into forward motion; every cut should feel like a decision.", "Low angles, blunt type, compressed space, and edits that favor impact over polish.", "Drive the piece with clipped drums and an unresolved bass phrase that earns its release."]
};

const formats = {
  "15": "For 15 seconds: hook by 0:02, establish the rule by 0:06, break it by 0:11, land on one unforgettable frame. Build three opening-frame variants and keep the rest fixed.",
  "45": "For 45 seconds: open on tension, reveal the visual rule, escalate through three beats, then resolve image and sound together. Generate shots in Higgsfield by beat, lock continuity, edit, score, then test the first five seconds.",
  loop: "For a launch loop: design the final frame to cause the first, hide the seam in camera motion, and make the audio cadence circular. Build one master Higgsfield shot plus two safer continuity options."
};

export function buildDirection({ concept, tone, format }) {
  const clean = concept.trim();
  if (!clean) throw new Error("Enter a rough concept first.");
  const direction = tones[tone] ?? tones.electric;
  return { concept: clean, northStar: direction[0], visual: direction[1], sound: direction[2], production: formats[format] ?? formats["15"] };
}

const form = globalThis.document?.querySelector("#direction-form");
form?.addEventListener("submit", event => {
  event.preventDefault();
  const error = document.querySelector("#form-error");
  try {
    const result = buildDirection(Object.fromEntries(new FormData(form)));
    document.querySelector("#output-concept").textContent = result.concept;
    for (const [key, value] of Object.entries(result)) document.querySelector(`[data-output="${key}"]`)?.replaceChildren(value);
    const output = document.querySelector("#direction-output");
    output.hidden = false;
    error.textContent = "";
    output.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  } catch (problem) {
    error.textContent = problem.message;
  }
});
