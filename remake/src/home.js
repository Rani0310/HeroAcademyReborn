// @ts-check
// The home screen. Only "Challenges" leads anywhere real right now - see
// remake/README.md for what's actually implemented.

const ACTIONS = /** @type {const} */ ({
  challenges: () => { window.location.href = "challenge.html"; },
  play: () => showToast("Play (live matches) isn't built yet - try Challenges!"),
  customize: () => showToast("Customize isn't built yet."),
  training: () => showToast("Training isn't built yet."),
});

let toastTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);

/** @param {string} message */
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

for (const button of document.querySelectorAll("[data-action]")) {
  const action = button.getAttribute("data-action");
  const handler = action && ACTIONS[/** @type {keyof typeof ACTIONS} */ (action)];
  if (handler) button.addEventListener("click", handler);
}
