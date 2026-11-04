(() => {
  const emailConfig = {
    publicKey: "m4YvjgS6NYFnYJOl0",
    serviceId: "service_k1c2d5a",
    templateId: "template_bqore2a"
  };

  let servicePromise;
  function loadService() {
    if (window.emailjs) return Promise.resolve(window.emailjs);
    if (!servicePromise) servicePromise = new Promise((resolve) => {
      const script = document.createElement('script');
      const timeout = setTimeout(() => { servicePromise = null; script.remove(); resolve(null); }, 8000);
      script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
      script.onload = () => { clearTimeout(timeout); resolve(window.emailjs || null); };
      script.onerror = () => { clearTimeout(timeout); servicePromise = null; script.remove(); resolve(null); };
      document.head.append(script);
    });
    return servicePromise;
  }

  function getFormData(form) {
    const data = new FormData(form);
    return {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      subject: String(data.get("subject") || "").trim(),
      message: String(data.get("message") || "").trim()
    };
  }

  function buildMailto(data, labels) {
    const body = [
      `${labels.name}: ${data.name}`,
      `${labels.email}: ${data.email}`,
      "",
      data.message
    ].join("\n");

    return `mailto:kiroloskhairy@gmail.com?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
  }

  function setStatus(statusElement, message) {
    if (statusElement) statusElement.textContent = message;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contact-form");
    const submit = document.getElementById("contact-submit");
    const status = document.getElementById("form-status");

    if (!form) return;
    form.addEventListener('focusin', () => { loadService(); }, {once:true});
    const fallback = document.createElement('a');
    fallback.className = 'mail-fallback'; fallback.hidden = true;
    fallback.textContent = document.documentElement.lang === 'ru' ? 'Открыть почтовое приложение' : 'Open your mail app';
    form.append(fallback);

    const messages = {
      required: form.dataset.requiredMessage || "Please fill in every required field.",
      sendingLabel: form.dataset.sendingLabel || "Sending...",
      sending: form.dataset.sendingMessage || "Sending your message...",
      success: form.dataset.successMessage || "Message sent successfully.",
      emailUnavailable: form.dataset.emailUnavailableMessage || "Email service is unavailable. Opening your mail app instead.",
      fallback: form.dataset.fallbackMessage || "The form service failed. Opening your mail app instead.",
      submitLabel: form.dataset.submitLabel || "Send Message",
      locale: form.dataset.locale || "en-US",
      mailNameLabel: form.dataset.mailNameLabel || "Name",
      mailEmailLabel: form.dataset.mailEmailLabel || "Email"
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit?.disabled || !form.reportValidity()) return;
      const data = getFormData(form);
      fallback.hidden = true;

      if (!data.name || !data.email || !data.subject || !data.message) {
        setStatus(status, messages.required);
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = messages.sendingLabel;
      }
      setStatus(status, messages.sending);

      const time = new Date().toLocaleString(messages.locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });

      try {
        await loadService();
        if (window.emailjs && typeof window.emailjs.send === "function") {
          window.emailjs.init({ publicKey: emailConfig.publicKey });
          await window.emailjs.send(emailConfig.serviceId, emailConfig.templateId, {
            name: data.name,
            email: data.email,
            subject: data.subject,
            message: data.message,
            time
          });
          form.reset();
          setStatus(status, messages.success);
          return;
        }

        throw new Error('Email service unavailable');
      } catch {
        setStatus(status, document.documentElement.lang === 'ru' ? 'Не удалось отправить. Текст сохранён: повторите попытку или откройте почтовое приложение.' : 'Could not send. Your message is preserved: try again or open your mail app.');
        fallback.href = buildMailto(data, {
          name: messages.mailNameLabel,
          email: messages.mailEmailLabel
        });
        fallback.hidden = false;
      } finally {
        if (submit) {
          submit.disabled = false;
          submit.textContent = messages.submitLabel;
        }
      }
    });
  });
})();
