const copy = {
  en: {
    headings: [
      "Hi there! What’s your name?",
      "What’s your mobile number, {name}?",
      "Thanks, {name}! What’s your email address?",
      "What company are you with?",
      "How can we help, {name}?"
    ],
    labels: ["Full name", "Mobile number", "Email address", "Company name (optional)"],
    placeholders: ["Your full name", "+971 50 123 4567", "alex@example.com", "Company name (optional)"],
    inquiry: "Your Inquiry", comment: "Comment", commentHint: "Comment (optional)",
    options: ["Choose an inquiry", "Setup Business", "Grow my business", "Innovate with Dubai Silicon Oasis", "Connect with Dubai Silicon Oasis", "Engage with Dubai Silicon Oasis"],
    next: "Continue", back: "Back", submit: "Submit", progress: "Form progress", language: "Language",
    errors: ["Enter your name.", "Enter a UAE mobile number such as 050 123 4567, or include your country code.", "Enter an email address like alex@example.com.", "", "Choose an inquiry."],
    thanks: "Thanks, {name}!", received: "We’ve received your inquiry."
  },
  ar: {
    headings: [
      "أهلًا! ما اسمك؟",
      "ما رقم هاتفك المتحرك يا {name}؟",
      "شكرًا يا {name}! ما عنوان بريدك الإلكتروني؟",
      "ما اسم شركتك؟",
      "كيف يمكننا مساعدتك يا {name}؟"
    ],
    labels: ["الاسم الكامل", "رقم الهاتف المتحرك", "البريد الإلكتروني", "اسم الشركة (اختياري)"],
    placeholders: ["اسمك الكامل", "+971 50 123 4567", "alex@example.com", "اسم الشركة (اختياري)"],
    inquiry: "استفسارك", comment: "ملاحظات", commentHint: "ملاحظات (اختياري)",
    options: ["اختر نوع الاستفسار", "تأسيس عملي التجاري", "توسيع أعمالي", "الابتكار مع واحة دبي للسيليكون", "التفاعل مع واحة دبي للسيليكون", "التواصل مع واحة دبي للسيليكون"],
    next: "متابعة", back: "رجوع", submit: "إرسال", progress: "تقدّم النموذج", language: "اللغة",
    errors: ["أدخل اسمك.", "أدخل رقم هاتف متحرك إماراتيًا مثل 050 123 4567، أو أضف رمز بلدك.", "أدخل عنوان بريد إلكتروني مثل alex@example.com.", "", "اختر نوع الاستفسار."],
    thanks: "شكرًا يا {name}!", received: "لقد استلمنا استفسارك."
  }
};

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

function validMobile(value) {
  const number = value.trim()
    .replace(/[٠-٩]/gu, digit => String(digit.codePointAt(0) - 0x0660))
    .replace(/[۰-۹]/gu, digit => String(digit.codePointAt(0) - 0x06f0));
  if (!/^\+?[0-9][0-9 ()-]*$/u.test(number)) return false;
  const compact = number.replace(/[ ()-]/gu, "");
  if (compact.startsWith("+971")) return /^\+9715\d{8}$/u.test(compact);
  return /^05\d{8}$/u.test(compact) || /^\+[1-9]\d{6,14}$/u.test(compact);
}

function getLanguage(url) {
  return url.searchParams.get("lang")?.toLowerCase() === "ar" ? "ar" : "en";
}

function setLanguageInUrl(url, language) {
  if (language === "ar") {
    url.searchParams.set("lang", "ar");
  } else {
    url.searchParams.delete("lang");
  }
}

function setupLanguageToggle(language, onChange) {
  const toggle = document.querySelector(".language-toggle");
  const buttons = toggle.querySelectorAll("[data-language]");

  function select(selected) {
    document.documentElement.lang = selected;
    document.documentElement.dir = selected === "ar" ? "rtl" : "ltr";
    toggle.setAttribute("aria-label", copy[selected].language);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.language === selected));
    }
    onChange(selected);
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const url = new URL(window.location.href);
      setLanguageInUrl(url, button.dataset.language);
      history.replaceState(history.state, "", url);
      select(button.dataset.language);
    });
  }
  select(language);
  toggle.hidden = false;
}

function personalize(value, firstName) {
  return value.replace("{name}", () => "\u2068" + firstName + "\u2069");
}

function setupForm(form) {
  const fields = ["name", "mobile", "email", "company", "intent"].map(key => form.elements.namedItem(key));
  const [name, , , , inquiry] = fields;
  const comment = form.elements.namedItem("comment");
  const steps = [...form.querySelectorAll("[data-step]")];
  const heading = document.querySelector("#form-heading");
  const progress = document.querySelector("#form-progress");
  const error = document.querySelector("#form-error");
  const submitButton = form.querySelector("#form-submit");
  const backButton = form.querySelector("#form-back");
  const url = new URL(window.location.href);
  const requestedIntent = url.searchParams.get("intent")?.trim().toLowerCase();
  const topic = requestedIntent
    ? Array.from(inquiry.options).find(option => option.value && option.dataset.intent === requestedIntent)
    : undefined;
  if (topic) {
    topic.defaultSelected = true;
    topic.selected = true;
  }

  let step = 0;
  let language = getLanguage(url);
  let invalidField;
  let stopIdleTimer;
  let pendingError;
  let traversing = false;
  let submissionAttempted = false;

  function stepFromState(state) {
    const index = state?.diezFormStep;
    return Number.isInteger(index) && index >= 0 && index < steps.length ? index : undefined;
  }

  function firstName() {
    return name.value.trim().split(/\s+/u)[0];
  }

  function render() {
    const text = copy[language];
    const isLast = step === steps.length - 1;
    heading.textContent = personalize(text.headings[step], firstName());
    steps.forEach((element, index) => { element.hidden = index !== step; });
    fields.slice(0, 4).forEach((field, index) => {
      field.labels[0].hidden = true;
      field.setAttribute("aria-label", text.labels[index]);
      field.placeholder = text.placeholders[index];
    });
    inquiry.labels[0].textContent = text.inquiry;
    comment.labels[0].textContent = text.comment;
    comment.placeholder = text.commentHint;
    Array.from(inquiry.options).forEach((option, index) => { option.textContent = text.options[index]; });
    submitButton.textContent = isLast ? text.submit : text.next;
    submitButton.classList.toggle("is-continue", !isLast);
    backButton.hidden = step === 0;
    backButton.textContent = text.back;
    progress.setAttribute("aria-label", text.progress);
    progress.setAttribute("aria-valuenow", String(step + 1));
    progress.style.setProperty("--progress", `${(step + 1) * 20}%`);
    document.title = language === "ar" ? "سجّل اهتمامك | واحة دبي للسيليكون" : "Register your interest | Dubai Silicon Oasis";
    if (invalidField) error.textContent = text.errors[step];
  }

  function clearError() {
    invalidField?.removeAttribute("aria-invalid");
    invalidField?.removeAttribute("aria-describedby");
    invalidField = undefined;
    error.textContent = "";
    error.hidden = true;
  }

  function goTo(index) {
    clearError();
    step = index;
    if (step < 2) {
      stopIdleTimer?.();
      stopIdleTimer = undefined;
    } else if (!stopIdleTimer) {
      stopIdleTimer = watchInactivity(resetForm);
    }
    render();
  }

  function traverse(offset) {
    traversing = true;
    history.go(offset);
  }

  function resetForm() {
    clearConfirmation();
    form.reset();
    if (step > 0 && !traversing) traverse(-step);
  }

  function showError(field) {
    invalidField = field;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", error.id);
    error.textContent = copy[language].errors[step];
    error.hidden = false;
    field.focus();
  }

  function isValid(field) {
    if (!field.validity.valid) return false;
    if (field.name === "mobile") return validMobile(field.value);
    if (field.name === "email") return /@[^@\s]+\.[^@\s]+$/u.test(field.value);
    return true;
  }

  function restoreStep(index, moveFocus) {
    const incomplete = fields.slice(0, index).findIndex(field => !isValid(field));
    if (incomplete !== -1) {
      // Old entries can outlive the draft, for example after an inactivity reset.
      traverse(incomplete - index);
      return;
    }

    const changed = step !== index;
    goTo(index);
    const field = pendingError;
    pendingError = undefined;
    if (field === fields[step]) showError(field);
    else if (moveFocus && changed) heading.focus();
  }

  function back() {
    if (step === 0 || traversing) return;
    traverse(-1);
  }

  const initialStep = stepFromState(history.state);
  if (initialStep === undefined) {
    history.replaceState({ ...history.state, diezFormStep: 0 }, "");
  }

  form.noValidate = true;
  clearConfirmation();
  setupLanguageToggle(language, selected => {
    language = selected;
    render();
  });
  progress.hidden = false;

  window.addEventListener("popstate", event => {
    traversing = false;
    const index = stepFromState(event.state);
    if (index === undefined) return;

    const currentUrl = new URL(window.location.href);
    if (getLanguage(currentUrl) !== language) {
      setLanguageInUrl(currentUrl, language);
      history.replaceState(event.state, "", currentUrl);
    }
    restoreStep(index, true);
  });

  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    traversing = false;
    if (submissionAttempted) {
      submissionAttempted = false;
      resetForm();
    }
  });

  backButton.addEventListener("click", back);
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (step === 0 || traversing || document.fullscreenElement) return;
    const active = document.activeElement;
    // Native controls can use Escape to dismiss a picker, suggestions, or an editor.
    if (active?.isContentEditable || active?.closest("input, select, textarea, dialog[open]")) return;
    event.preventDefault();
    back();
  });

  form.addEventListener("input", event => {
    if (event.target === invalidField) clearError();
  });
  form.addEventListener("submit", event => {
    if (traversing) {
      event.preventDefault();
      return;
    }
    const isLast = step === steps.length - 1;
    const invalid = isLast ? fields.find(field => !isValid(field)) : (isValid(fields[step]) ? undefined : fields[step]);
    if (invalid) {
      event.preventDefault();
      const index = fields.indexOf(invalid);
      if (index === step) {
        showError(invalid);
      } else {
        pendingError = invalid;
        traverse(index - step);
      }
      return;
    }
    if (!isLast) {
      event.preventDefault();
      const next = step + 1;
      history.pushState({ ...history.state, diezFormStep: next }, "");
      goTo(next);
      heading.focus();
      return;
    }
    submissionAttempted = true;
    stopIdleTimer?.();
    stopIdleTimer = watchInactivity(resetForm);
    try {
      sessionStorage.setItem(confirmationKey, JSON.stringify({
        firstName: firstName(),
        intent: topic?.dataset.intent,
        language,
      }));
    } catch {
      // Netlify submission still works when browser storage is unavailable.
    }
  });

  if (initialStep > 0) restoreStep(initialStep, false);
}

function setupConfirmation(heading) {
  let confirmation;
  try {
    confirmation = JSON.parse(sessionStorage.getItem(confirmationKey));
  } catch {
    // Use the generic confirmation when browser storage is unavailable.
  }

  const url = new URL(window.location.href);
  let language = url.searchParams.has("lang") ? getLanguage(url) : (confirmation?.language === "ar" ? "ar" : "en");
  setupLanguageToggle(language, selected => {
    language = selected;
    const text = copy[language];
    const genericThanks = language === "ar" ? "شكرًا لك" : "Thank you";
    document.title = language === "ar" ? "شكرًا لك | واحة دبي للسيليكون" : "Thank you | Dubai Silicon Oasis";
    heading.textContent = confirmation?.firstName ? personalize(text.thanks, confirmation.firstName) : genericThanks;
    document.querySelector(".confirmation").textContent = text.received;
    // An explicit English selection must survive a reload from an Arabic submission.
    if (confirmation) {
      confirmation.language = language;
      try {
        sessionStorage.setItem(confirmationKey, JSON.stringify(confirmation));
      } catch {
        // The language selection still applies to the current page.
      }
    }
  });

  watchInactivity(() => {
    clearConfirmation();
    const start = new URL("../", window.location.href);
    if (confirmation?.intent) start.searchParams.set("intent", confirmation.intent);
    setLanguageInUrl(start, language);
    window.location.replace(start.href);
  });
}

const leadForm = document.querySelector("#lead-form");
if (leadForm) {
  setupForm(leadForm);
} else {
  setupConfirmation(document.querySelector("#confirmation-heading"));
}
