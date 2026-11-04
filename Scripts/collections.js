(() => {
  const russian = document.documentElement.lang === "ru";
  const certificates = document.querySelector(".certifications-page");
  const featured = document.querySelector(".featured-project");
  const scope = certificates || featured?.closest(".page-hero");
  if (!scope) return;
  const groups = [...scope.querySelectorAll(".certification-group")];
  const items = certificates
    ? [...scope.querySelectorAll(".certificate-card")]
    : [featured, ...scope.querySelectorAll(".card-grid > .card-link")];
  const labels = russian
    ? { all: "Все", search: "Поиск", placeholder: "Название, технология, организация…", results: "Найдено", empty: "Ничего не найдено. Измените запрос или категорию.", security: "Безопасность", data: "Анализ данных", network: "Сети" }
    : { all: "All", search: "Search", placeholder: "Name, technology, issuer…", results: "Results", empty: "No matches. Change the search or category.", security: "Security", data: "Data analysis", network: "Networking" };
  const categoryMap = new Map();
  const categoryLabels = russian
    ? { "cybersecurity-training": "Кибербезопасность", "technical-learning": "Технологии", "cybersecurity-competitions": "CTF", hackathons: "Хакатоны", "other-competitions": "Другие мероприятия" }
    : { "cybersecurity-training": "Cybersecurity", "technical-learning": "Technical learning", "cybersecurity-competitions": "CTFs", hackathons: "Hackathons", "other-competitions": "Other records" };
  const categories = certificates
    ? groups.map(group => ({ id: group.id, label: categoryLabels[group.id] || group.querySelector("h2").textContent.trim() }))
    : ["security", "data", "network"].map(id => ({ id, label: labels[id] }));
  items.forEach(item => {
    const href = item.dataset.repository || item.getAttribute("href") || "";
    const category = certificates ? item.closest(".certification-group").id
      : /skab|polars/.test(href) ? "data" : /Ekahau|Firewall/.test(href) ? "network" : "security";
    categoryMap.set(item, { category, text: item.textContent.toLocaleLowerCase(russian ? "ru" : "en") });
  });
  const toolbar = document.createElement("div");
  toolbar.className = "collection-toolbar";
  const field = document.createElement("label");
  field.className = "collection-search";
  const caption = document.createElement("span");
  caption.textContent = labels.search;
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = labels.placeholder;
  input.autocomplete = "off";
  field.append(caption, input);
  const filters = document.createElement("div");
  filters.className = "collection-filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", russian ? "Категории" : "Categories");
  const initialParams = new URLSearchParams(location.search);
  let selected = categories.some(category => category.id === initialParams.get("category")) ? initialParams.get("category") : "all";
  input.value = (initialParams.get("q") || "").slice(0, 120);
  input.maxLength = 120;
  const buttons = [];
  const selectLabel = document.createElement('label');
  selectLabel.className = 'collection-select';
  selectLabel.textContent = russian ? 'Категория' : 'Category';
  const select = document.createElement('select');
  selectLabel.append(select);
  select.addEventListener('change', () => { selected = select.value; update(); });
  for (const category of [{ id: "all", label: labels.all }, ...categories]) {
    const option = document.createElement('option');
    option.value = category.id; option.textContent = category.label; select.append(option);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category.label;
    button.setAttribute("aria-pressed", String(category.id === selected));
    button.addEventListener("click", () => {
      selected = category.id;
      buttons.forEach(entry => entry.button.setAttribute("aria-pressed", String(entry.id === selected)));
      update();
    });
    buttons.push({ id: category.id, button });
    filters.append(button);
  }
  const status = document.createElement("p");
  status.className = "collection-count";
  status.setAttribute("role", "status");
  const empty = document.createElement("p");
  empty.className = "collection-empty";
  empty.textContent = labels.empty;
  empty.hidden = true;
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "collection-reset";
  reset.textContent = russian ? "Сбросить фильтры" : "Clear filters";
  reset.addEventListener("click", () => {
    selected = "all";
    input.value = "";
    update();
    input.focus();
  });
  toolbar.append(field, status, filters, selectLabel, reset);
  scope.querySelector(".section-header").after(toolbar);
  toolbar.after(empty);
  const normalize = value => value.normalize("NFKC").toLocaleLowerCase(russian ? "ru" : "en").trim();
  function update() {
    select.value = selected;
    const query = normalize(input.value);
    let count = 0;
    for (const [item, info] of categoryMap) {
      const visible = (selected === "all" || selected === info.category) && normalize(info.text).includes(query);
      item.hidden = !visible;
      if (visible) count++;
    }
    groups.forEach(group => { group.hidden = ![...group.querySelectorAll(".certificate-card")].some(card => !card.hidden); });
    status.textContent = labels.results + ": " + count + " / " + items.length;
    empty.hidden = count > 0;
    reset.hidden = !query && selected === "all";
    buttons.forEach(entry => entry.button.setAttribute("aria-pressed", String(entry.id === selected)));
    const url = new URL(location.href);
    if (query) url.searchParams.set("q", input.value.trim()); else url.searchParams.delete("q");
    if (selected !== "all") url.searchParams.set("category", selected); else url.searchParams.delete("category");
    history.replaceState(null, "", url);
    document.querySelectorAll(".language-switcher a").forEach(link => {
      const target = new URL(link.href);
      target.search = url.search;
      link.href = target.href;
    });
  }
  window.addEventListener("popstate", () => {
    const params = new URLSearchParams(location.search);
    input.value = (params.get("q") || "").slice(0, 120);
    selected = categories.some(category => category.id === params.get("category")) ? params.get("category") : "all";
    update();
  });
  input.addEventListener("input", update);
  update();
})();
