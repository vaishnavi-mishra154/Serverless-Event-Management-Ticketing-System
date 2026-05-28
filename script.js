/* =============================================
   EPOQUE — script.js (UPDATED WITH DOWNLOAD)
   ============================================= */

const LAMBDA_URL = "https://rm35hbipis3tpxub6mcjwmix6a0vckkm.lambda-url.ap-south-1.on.aws/";

// ── DOM refs ─────────────────────────────────
const form              = document.getElementById("reg-form");
const submitBtn         = document.getElementById("submit-btn");
const btnLabel          = document.getElementById("btn-label");
const btnLoader         = document.getElementById("btn-loader");
const errorMsg          = document.getElementById("error-msg");
const errorText         = document.getElementById("error-text");

const modalOverlay      = document.getElementById("modal-overlay");
const modalTeamName     = document.getElementById("modal-team-name");
const modalEventBadge   = document.getElementById("modal-event-badge");
const registerAnotherBtn = document.getElementById("register-another-btn");
const closeModalBtn     = document.getElementById("close-modal-btn");
const closeXBtn         = document.getElementById("close-x-btn");
const confettiWrap      = document.getElementById("confetti-wrap");

// 🆕 NEW: store last registration
let lastRegistrationData = null;

// ── Helpers ───────────────────────────────────
function showError(msg) {
  errorText.textContent = msg;
  errorMsg.classList.remove("hidden");
  errorMsg.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function hideError() {
  errorMsg.classList.add("hidden");
}

function setLoading(on) {
  submitBtn.disabled = on;
  btnLabel.classList.toggle("hidden", on);
  btnLoader.classList.toggle("hidden", !on);
}

function validate(d) {
  if (!d.team_name)  return "Please enter your team name.";
  if (!d.members)    return "Please list your team members.";
  if (!d.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
                     return "Please enter a valid email address.";
  if (!d.phone || !/^[\d\s+\-().]{6,16}$/.test(d.phone))
                     return "Please enter a valid phone number.";
  if (!d.event)      return "Please select an event.";
  return null;
}

// ── Confetti ──────────────────────────────────
const CONFETTI_COLORS = [
  "#3b82f6","#93c5fd","#1d4ed8","#60a5fa",
  "#a78bfa","#34d399","#fbbf24","#f87171"
];

function launchConfetti() {
  confettiWrap.innerHTML = "";
  for (let i = 0; i < 48; i++) {
    const el = document.createElement("div");
    el.className = "confetti-piece";
    el.style.left       = Math.random() * 100 + "%";
    el.style.background = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    el.style.width      = (6 + Math.random() * 6) + "px";
    el.style.height     = (6 + Math.random() * 6) + "px";
    el.style.borderRadius = Math.random() > .5 ? "50%" : "2px";
    el.style.animationDuration  = (1.2 + Math.random() * 1.6) + "s";
    el.style.animationDelay     = (Math.random() * .6) + "s";
    confettiWrap.appendChild(el);
  }
}

// ── Open / close modal ─────────────────────────
function openModal(teamName, event) {
  const eventEmojis = {
    Coding: "💻", Dance: "💃", Skit: "🎭", Singing: "🎤", Quiz: "🧠"
  };
  modalTeamName.textContent   = `Team: ${teamName}`;
  modalEventBadge.textContent = `${eventEmojis[event] || "🎯"} ${event}`;
  modalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  launchConfetti();

  // 🆕 ADD DOWNLOAD BUTTON INSIDE MODAL
  addDownloadButton();
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

function resetAndClose() {
  closeModal();
  form.reset();
  hideError();
}

closeModalBtn.addEventListener("click", closeModal);
closeXBtn.addEventListener("click", closeModal);
registerAnotherBtn.addEventListener("click", resetAndClose);

modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalOverlay.classList.contains("hidden")) {
    closeModal();
  }
});

// ── 🆕 DOWNLOAD BUTTON FUNCTION ─────────────────
function addDownloadButton() {
  if (!lastRegistrationData) return;

  let existing = document.getElementById("download-btn");
  if (existing) existing.remove();

  const btn = document.createElement("button");
  btn.id = "download-btn";
  btn.className = "modal-btn-primary";
  btn.innerText = "Download Ticket";

  btn.onclick = () => {
    const d = lastRegistrationData;

    const ticket = `
EPOQUE EVENT TICKET

Team Name: ${d.team_name}
Members: ${d.members}
Event: ${d.event}
Slot: ${d.slot}
Team ID: ${d.team_id}

Thank you for registering!
`;

    const blob = new Blob([ticket], { type: "text/plain" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "EPOQUE_Ticket.txt";
    a.click();
  };

  document.querySelector(".modal-actions").prepend(btn);
}

// ── Form submit ────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();

  const data = {
    team_name: document.getElementById("team_name").value.trim(),
    members:   document.getElementById("members").value.trim(),
    email:     document.getElementById("email").value.trim(),
    phone:     document.getElementById("phone").value.trim(),
    event:     document.getElementById("event").value,
  };

  const err = validate(data);
  if (err) { showError(err); return; }

  setLoading(true);

  try {
    const res = await fetch(LAMBDA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result?.message || "Something went wrong");
    }

    // 🆕 SAVE DATA FOR DOWNLOAD
    lastRegistrationData = {
      ...data,
      team_id: result.team_id,
      slot: result.slot
    };

    openModal(data.team_name, data.event);

  } catch (err) {
    const msg =
      err.message && err.message !== "Failed to fetch"
        ? err.message
        : "Unable to connect. Check your internet and try again.";
    showError(msg);
  } finally {
    setLoading(false);
  }
});

// Clear error on input
form.querySelectorAll("input, select").forEach((el) => {
  el.addEventListener("input", hideError);
});