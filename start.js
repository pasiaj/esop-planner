"use strict";

const updatePlanLinks = () => {
  const params = new URLSearchParams(location.hash.slice(1));
  const fragment = location.hash === "#workflow" ? "" : location.hash;
  for (const link of document.querySelectorAll("[data-plan-link]")) {
    link.href = link.getAttribute("href").split("#")[0] + fragment;
  }
  let saved = ""; try { saved = localStorage.getItem("esop-planner-plan") || ""; } catch (e) { /* ignore */ }
  const hasPlan = ["options", "units", "purchase", "restricted"].includes(params.get("instrument")) || Boolean(saved);   // a saved plan can start with any question: the first may have kept its default
  document.querySelector("[data-builder-label]").textContent = hasPlan ? "Continue in the Builder" : "Start with the Builder";
};

document.querySelector("[data-workflow-link]").addEventListener("click", event => {
  if (!location.hash || location.hash === "#workflow" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  document.getElementById("workflow-title").focus({ preventScroll: true });
  document.getElementById("workflow").scrollIntoView();
});

updatePlanLinks();
window.addEventListener("hashchange", updatePlanLinks);
