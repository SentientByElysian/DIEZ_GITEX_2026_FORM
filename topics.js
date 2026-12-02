const intent = new URLSearchParams(window.location.search).get("intent")?.trim().toLowerCase();
const picker = document.querySelector("#intent");
const topic = Array.from(picker.options).find(option => option.value && option.value.toLowerCase() === intent);

if (topic) {
  topic.defaultSelected = true;
  topic.selected = true;
}
