const confirmationKey = "gitex-confirmation";
const inactivityLimit = 3 * 60 * 1000;

function watchInactivity(onIdle) {
  const activityEvents = ["pointerdown", "pointermove", "keydown", "input", "change", "scroll"];
  const listenerOptions = { capture: true, passive: true };
  let lastActivity = Date.now();
  let timer = window.setTimeout(check, inactivityLimit);

  function recordActivity() {
    lastActivity = Date.now();
  }

  function stop() {
    window.clearTimeout(timer);
    for (const event of activityEvents) {
      window.removeEventListener(event, recordActivity, listenerOptions);
    }
  }

  function check() {
    const remaining = inactivityLimit - (Date.now() - lastActivity);
    if (remaining > 0) {
      timer = window.setTimeout(check, remaining);
      return;
    }

    stop();
    onIdle();
  }

  for (const event of activityEvents) {
    window.addEventListener(event, recordActivity, listenerOptions);
  }
  return stop;
}

function clearConfirmation() {
  try {
    sessionStorage.removeItem(confirmationKey);
  } catch {
    // The form can run with browser storage disabled.
  }
}

function setupForm(form) {
  const name = form.elements.namedItem("name");
  const email = form.elements.namedItem("email");
  const picker = form.elements.namedItem("intent");
  const heading = document.querySelector("#form-heading");
  const progress = document.querySelector("#form-progress");
  const nameStep = form.querySelector("#name-step");
  const detailsStep = form.querySelector("#details-step");
  const submitButton = form.querySelector("#form-submit");
  const backButton = form.querySelector("#form-back");
  let stopIdleTimer;

  const intent = new URLSearchParams(window.location.search).get("intent")?.trim().toLowerCase();
  const topic = Array.from(picker.options).find(option => option.value && option.value.toLowerCase() === intent);
  if (topic) {
    topic.defaultSelected = true;
    topic.selected = true;
  }

  function showNameStep() {
    stopIdleTimer?.();
    stopIdleTimer = undefined;
    heading.textContent = "Hi there! What’s your name?";
    nameStep.hidden = false;
    detailsStep.hidden = true;
    detailsStep.disabled = true;
    backButton.hidden = true;
    submitButton.textContent = "Continue";
    progress.setAttribute("aria-valuenow", "1");
  }

  form.querySelector("#name-label").hidden = true;
  name.setAttribute("aria-labelledby", heading.id);
  // Netlify uses the static label when it registers the form at deploy time.
  form.querySelector("#email-label").textContent = "What’s your email address?";
  clearConfirmation();
  showNameStep();
  progress.hidden = false;

  backButton.addEventListener("click", () => {
    showNameStep();
    name.focus();
  });

  form.addEventListener("submit", event => {
    const firstName = name.value.trim().split(/\s+/u)[0];
    if (detailsStep.hidden) {
      event.preventDefault();
      heading.textContent = `Nice to meet you, ${firstName}!`;
      nameStep.hidden = true;
      detailsStep.hidden = false;
      detailsStep.disabled = false;
      backButton.hidden = false;
      submitButton.textContent = "Submit";
      progress.setAttribute("aria-valuenow", "2");
      email.focus();
      stopIdleTimer = watchInactivity(() => {
        form.reset();
        showNameStep();
      });
      return;
    }

    // Scope the greeting to this tab and keep it out of the confirmation URL.
    try {
      sessionStorage.setItem(confirmationKey, JSON.stringify({
        firstName,
        intent: topic ? intent : null,
      }));
    } catch {
      // The native form submission also works when storage is unavailable.
    }
  });
}

function personalizeConfirmation(heading) {
  let confirmation;
  try {
    confirmation = JSON.parse(sessionStorage.getItem(confirmationKey));
  } catch {
    // Keep the generic confirmation when storage is unavailable.
  }

  if (confirmation?.firstName) {
    heading.textContent = `Thanks, ${confirmation.firstName}!`;
  }

  watchInactivity(() => {
    clearConfirmation();
    const start = new URL("../", window.location.href);
    if (confirmation?.intent) {
      start.searchParams.set("intent", confirmation.intent);
    }
    window.location.replace(start.href);
  });
}

const leadForm = document.querySelector("#lead-form");
const confirmationHeading = document.querySelector("#confirmation-heading");
if (leadForm) {
  setupForm(leadForm);
} else if (confirmationHeading) {
  personalizeConfirmation(confirmationHeading);
}
