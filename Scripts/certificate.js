(() => {
  document.addEventListener("DOMContentLoaded", async () => {
    let certificates;
    try { const response = await fetch("/data/certificates.json"); if (!response.ok) throw new Error("Catalog unavailable"); certificates = await response.json(); } catch { document.getElementById("certificate-summary").textContent = document.documentElement.lang === "ru" ? "Не удалось загрузить данные. Откройте список сертификатов." : "Could not load details. Open the certificate list."; return; }
    if (!window.location.pathname.endsWith("certificate.html")) return;

    const isRussian = document.documentElement.lang === "ru" || window.location.pathname.startsWith("/ru/");
    const rawId = new URLSearchParams(window.location.search).get("id") || "";
    const id = rawId.trim().toLowerCase();
    const base = Object.prototype.hasOwnProperty.call(certificates, id) ? certificates[id] : null;
    const data = base && isRussian && base.ru ? { ...base, ...base.ru } : base;

    const title = document.getElementById("certificate-title");
    const summary = document.getElementById("certificate-summary");
    const issuer = document.getElementById("certificate-issuer");
    const date = document.getElementById("certificate-date");
    const description = document.getElementById("certificate-description");
    const image = document.getElementById("certificate-image");
    const original = document.getElementById("certificate-original");

    const englishSwitch = document.querySelector('.language-switcher a[hreflang="en"]');
    const russianSwitch = document.querySelector('.language-switcher a[hreflang="ru"]');
    const query = window.location.search;
    if (englishSwitch) englishSwitch.href = `/pages/certificate.html${query}`;
    if (russianSwitch) russianSwitch.href = `/ru/pages/certificate.html${query}`;

    if (!data) {
      document.title = isRussian ? "Сертификат не найден | Kirolos Khairy" : "Certificate Not Found | Kirolos Khairy";
      if (title) title.textContent = isRussian ? "Сертификат не найден" : "Certificate Not Found";
      if (summary) summary.textContent = isRussian ? "ID сертификата отсутствует или некорректен." : "The requested certificate ID is missing or invalid.";
      if (issuer) issuer.textContent = isRussian ? "Не указано" : "Not available";
      if (date) date.textContent = isRussian ? "Не указано" : "Not available";
      if (description) description.textContent = isRussian ? "Вернитесь на страницу сертификатов и выберите сертификат." : "Return to the certifications page to choose a certificate.";
      if (original) original.hidden = true;
      if (image) image.hidden = true;
      return;
    }

    document.title = `${data.title} | Kirolos Khairy`;
    if (title) title.textContent = data.title;
    if (summary) summary.textContent = data.summary;
    if (issuer) issuer.textContent = data.issuer;
    if (date) date.textContent = data.date;
    if (description) description.textContent = data.description;
    if (image) {
      image.alt = isRussian ? `Сертификат ${data.title}` : `${data.title} certificate`;
      image.src = data.image;
      image.onerror = () => {
        if (image.dataset.fallbackApplied !== "true" && data.thumb) {
          image.dataset.fallbackApplied = "true";
          image.src = data.thumb;
          if (original) original.href = data.thumb;
        }
      };
    }
    if (original) {
      original.href = data.image;
    }
  });
})();
