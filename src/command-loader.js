requestAnimationFrame(() => setTimeout(() => import("./job-agent.js?v=20260810-17").catch(() => {
  const status = document.querySelector("#commandReceipt");
  if (status) status.textContent = "The command engine did not load. Refresh to try again.";
}), 0));
