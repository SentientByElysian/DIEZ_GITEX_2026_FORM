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
    options: ["Choose an inquiry", "Setup Business", "Grow my business", "Innovate with Dubai Silicon Oasis", "Engage with Dubai Silicon Oasis"],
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
    inquiry: "استفسارك", comment: "تعليق", commentHint: "تعليق (اختياري)",
    options: ["اختر نوع الاستفسار", "تأسيس عمل تجاري", "تنمية أعمالي", "الابتكار مع واحة دبي للسيليكون", "التفاعل مع واحة دبي للسيليكون"],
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
  const topic = Array.from(inquiry.options).find(option => option.value && option.dataset.intent === requestedIntent);
  if (topic) {
    topic.defaultSelected = true;
    topic.selected = true;
  }

  let step = 0;
  let language = getLanguage(url);
  let invalidField;
  let stopIdleTimer;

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
      stopIdleTimer = watchInactivity(() => {
        clearConfirmation();
        form.reset();
        goTo(0);
      });
    }
    render();
  }

  function isValid(field) {
    if (!field.validity.valid) return false;
    if (field.name === "mobile") return validMobile(field.value);
    if (field.name === "email") return /@[^@\s]+\.[^@\s]+$/u.test(field.value);
    return true;
  }

  form.noValidate = true;
  clearConfirmation();
  setupLanguageToggle(language, selected => {
    language = selected;
    render();
  });
  progress.hidden = false;

  backButton.addEventListener("click", () => {
    goTo(step - 1);
    fields[step].focus();
  });
  form.addEventListener("input", event => {
    if (event.target === invalidField) clearError();
  });
  form.addEventListener("submit", event => {
    const isLast = step === steps.length - 1;
    const invalid = isLast ? fields.find(field => !isValid(field)) : (isValid(fields[step]) ? undefined : fields[step]);
    if (invalid) {
      event.preventDefault();
      goTo(fields.indexOf(invalid));
      invalidField = invalid;
      invalid.setAttribute("aria-invalid", "true");
      invalid.setAttribute("aria-describedby", error.id);
      error.hidden = false;
      error.textContent = copy[language].errors[step];
      invalid.focus();
      return;
    }
    if (!isLast) {
      event.preventDefault();
      goTo(step + 1);
      fields[step].focus();
      return;
    }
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
