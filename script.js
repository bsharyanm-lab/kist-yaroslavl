document.addEventListener("DOMContentLoaded", () => {
  // Контакты студии (единое место для редактирования)
  const STUDIO_PHONE = "+74852700025";
  const VK_SEND_URL = "https://vk.me/bsbrush";

  // 1. Обработка заглушек под локальные фотографии из папки images/
  document.querySelectorAll("[data-photo-slot]").forEach((slot) => {
    const img = slot.querySelector(".slot-photo");
    if (!img) return;

    const markMissing = () => slot.classList.add("is-missing");
    const markLoaded = () => slot.classList.remove("is-missing");

    img.addEventListener("error", markMissing);
    img.addEventListener("load", markLoaded);

    if (img.complete && img.naturalWidth === 0) {
      markMissing();
    }
  });

  // 2. Мобильное меню в шапке
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  const closeMobileMenu = () => {
    if (!burgerBtn || !mobileMenu) return;
    mobileMenu.hidden = true;
    burgerBtn.classList.remove("is-open");
    burgerBtn.setAttribute("aria-expanded", "false");
  };

  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener("click", () => {
      const willOpen = mobileMenu.hidden;
      mobileMenu.hidden = !willOpen;
      burgerBtn.classList.toggle("is-open", willOpen);
      burgerBtn.setAttribute("aria-expanded", String(willOpen));
    });

    mobileMenu.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", closeMobileMenu);
    });
  }

  // 3. Вкладки прайс-листа
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;

      tabButtons.forEach((item) => {
        const active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });

      tabPanels.forEach((panel) => {
        const active = panel.dataset.panel === target;
        panel.classList.toggle("is-active", active);
        panel.hidden = !active;
      });
    });
  });

  // 4. Интерактивный расчёт комплекса в прайс-листе
  const serviceCheckboxes = Array.from(
    document.querySelectorAll('#services input[name="service"]')
  );
  const calcCountEl = document.getElementById("calcCount");
  const calcDurationEl = document.getElementById("calcDuration");
  const calcTotalEl = document.getElementById("calcTotal");
  const calcSelectedListEl = document.getElementById("calcSelectedList");
  const calcResetBtn = document.getElementById("calcResetBtn");

  const formatRub = (amount) => `${amount.toLocaleString("ru-RU")} ₽`;

  const formatDuration = (minutes) => {
    if (minutes <= 0) return "0 мин";
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return `~ ${rest} мин`;
    if (rest === 0) return `~ ${hours} ч`;
    return `~ ${hours} ч ${rest} мин`;
  };

  const pluralServices = (count) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} услуга`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} услуги`;
    return `${count} услуг`;
  };

  const getSelectedServices = () =>
    serviceCheckboxes
      .filter((cb) => cb.checked)
      .map((cb) => ({
        name: cb.value,
        price: Number(cb.dataset.price) || 0,
        duration: Number(cb.dataset.duration) || 0,
      }));

  const updateCalculator = () => {
    const selected = getSelectedServices();
    const totalPrice = selected.reduce((sum, item) => sum + item.price, 0);
    const totalDuration = selected.reduce((sum, item) => sum + item.duration, 0);

    calcCountEl.textContent = pluralServices(selected.length);
    calcDurationEl.textContent = formatDuration(totalDuration);
    calcTotalEl.textContent = formatRub(totalPrice);

    calcSelectedListEl.textContent =
      selected.length > 0
        ? selected.map((item) => item.name).join(" · ")
        : "Выберите нужные процедуры выше или запишитесь на консультацию мастера";
  };

  serviceCheckboxes.forEach((cb) => cb.addEventListener("change", updateCalculator));

  if (calcResetBtn) {
    calcResetBtn.addEventListener("click", () => {
      serviceCheckboxes.forEach((cb) => {
        cb.checked = false;
      });
      updateCalculator();
    });
  }

  updateCalculator();

  // 5. Модальное окно записи
  const modal = document.getElementById("bookingModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalDoneBtn = document.getElementById("modalDoneBtn");
  const modalCallDoneBtn = document.getElementById("modalCallDoneBtn");
  const modalFormState = document.getElementById("modalFormState");
  const modalSuccessState = document.getElementById("modalSuccessState");
  const modalCallState = document.getElementById("modalCallState");
  const modalSummaryMeta = document.getElementById("modalSummaryMeta");
  const modalSelectedList = document.getElementById("modalSelectedList");
  const modalSelectedBox = document.getElementById("modalSelectedBox");
  const bookingForm = document.getElementById("bookingForm");
  const clientNameInput = document.getElementById("clientName");
  const clientPhoneInput = document.getElementById("clientPhone");
  const clientDateInput = document.getElementById("clientDate");
  const clientCommentInput = document.getElementById("clientComment");
  const formErrorEl = document.getElementById("formError");
  const bookingSummaryTextEl = document.getElementById("bookingSummaryText");
  const vkSendBtn = document.getElementById("vkSendBtn");
  const callRequestBtn = document.getElementById("callRequestBtn");

  const getTodayIso = () => {
    const now = new Date();
    const tzOffsetMs = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - tzOffsetMs).toISOString().split("T")[0];
  };

  const formatRuDate = (isoDate) => {
    if (!isoDate) return "Не указана";
    const [year, month, day] = isoDate.split("-");
    return `${day}.${month}.${year}`;
  };

  const resetDateToToday = () => {
    if (!clientDateInput) return;
    const today = getTodayIso();
    clientDateInput.min = today;
    if (!clientDateInput.value) {
      clientDateInput.value = today;
    }
  };

  resetDateToToday();

  const syncModalServices = () => {
    const selected = getSelectedServices();
    modalSelectedList.innerHTML = "";

    if (selected.length === 0) {
      modalSelectedBox.hidden = false;
      modalSummaryMeta.textContent = "Подберём на месте";
      const li = document.createElement("li");
      li.textContent = "Консультация и подбор комплекса услуг в студии";
      modalSelectedList.appendChild(li);
      return;
    }

    const totalPrice = selected.reduce((sum, item) => sum + item.price, 0);
    const totalDuration = selected.reduce((sum, item) => sum + item.duration, 0);

    modalSelectedBox.hidden = false;
    modalSummaryMeta.textContent = `${formatRub(totalPrice)} · ${formatDuration(totalDuration)}`;

    selected.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.name} — ${formatRub(item.price)}`;
      modalSelectedList.appendChild(li);
    });
  };

  const openModal = () => {
    syncModalServices();
    resetDateToToday();
    modalFormState.hidden = false;
    modalSuccessState.hidden = true;
    if (modalCallState) modalCallState.hidden = true;
    formErrorEl.hidden = true;
    if (vkSendBtn) {
      vkSendBtn.textContent = "Отправить заявку в ВКонтакте";
    }
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => clientNameInput?.focus(), 60);
  };

  const closeModal = () => {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  document.querySelectorAll(".open-booking-btn").forEach((btn) => {
    btn.addEventListener("click", openModal);
  });

  modalCloseBtn?.addEventListener("click", closeModal);
  modalDoneBtn?.addEventListener("click", closeModal);
  modalCallDoneBtn?.addEventListener("click", closeModal);

  modal?.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });

  // Мягкое форматирование российского номера телефона
  clientPhoneInput?.addEventListener("input", (event) => {
    const digits = event.target.value.replace(/\D/g, "");
    if (!digits) {
      event.target.value = "";
      return;
    }

    let normalized = digits;
    if (normalized.startsWith("8")) {
      normalized = "7" + normalized.slice(1);
    } else if (!normalized.startsWith("7")) {
      normalized = "7" + normalized;
    }
    normalized = normalized.slice(0, 11);

    const p1 = normalized.slice(1, 4);
    const p2 = normalized.slice(4, 7);
    const p3 = normalized.slice(7, 9);
    const p4 = normalized.slice(9, 11);

    let formatted = "+7";
    if (p1) formatted += ` (${p1}`;
    if (p1.length === 3) formatted += ")";
    if (p2) formatted += ` ${p2}`;
    if (p3) formatted += `-${p3}`;
    if (p4) formatted += `-${p4}`;

    event.target.value = formatted;
  });

  bookingForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = clientNameInput.value.trim();
    const phoneValue = clientPhoneInput.value.trim();
    const phoneDigits = phoneValue.replace(/\D/g, "");
    const dateValue = clientDateInput?.value || "";
    const selectedPeriod =
      bookingForm.querySelector('input[name="timePeriod"]:checked')?.value || "День (13:00–17:00)";
    const commentValue = clientCommentInput?.value.trim() || "";

    if (name.length < 2) {
      formErrorEl.textContent = "Пожалуйста, введите ваше имя.";
      formErrorEl.hidden = false;
      clientNameInput.focus();
      return;
    }

    if (phoneDigits.length < 11) {
      formErrorEl.textContent = "Пожалуйста, укажите корректный номер телефона.";
      formErrorEl.hidden = false;
      clientPhoneInput.focus();
      return;
    }

    if (!dateValue) {
      formErrorEl.textContent = "Пожалуйста, выберите желаемую дату визита.";
      formErrorEl.hidden = false;
      clientDateInput?.focus();
      return;
    }

    formErrorEl.hidden = true;
    const selected = getSelectedServices();
    const totalPrice = selected.reduce((sum, item) => sum + item.price, 0);
    const totalDuration = selected.reduce((sum, item) => sum + item.duration, 0);

    const servicesLines =
      selected.length > 0
        ? selected.map((item) => `• ${item.name} — ${formatRub(item.price)}`).join("\n")
        : "• Консультация и подбор комплекса в студии";

    const timeText = selectedPeriod;

    const totalLine =
      selected.length > 0
        ? `Итого: ${formatRub(totalPrice)} (${formatDuration(totalDuration)})`
        : "Итого: по прайсу после консультации";

    const lines = [
      "Заявка в Beauty Studio «Кисть»",
      `Имя: ${name}`,
      `Телефон: ${phoneValue}`,
      `Дата: ${formatRuDate(dateValue)}`,
      `Время: ${timeText}`,
      "",
      "Выбранные услуги:",
      servicesLines,
      totalLine,
    ];

    if (commentValue) {
      lines.push(`Комментарий: ${commentValue}`);
    }

    const summaryText = lines.join("\n");
    if (bookingSummaryTextEl) {
      bookingSummaryTextEl.textContent = summaryText;
    }

    modalFormState.hidden = true;
    modalSuccessState.hidden = false;
    bookingForm.reset();
    resetDateToToday();
  });

  const copySummaryToClipboard = async () => {
    const text = bookingSummaryTextEl?.textContent || "";
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
    }
  };

  // Кнопка «Отправить заявку в ВКонтакте»: копирует готовый текст заявки
  // в буфер обмена и открывает диалог с администратором в новой вкладке
  vkSendBtn?.addEventListener("click", async () => {
    await copySummaryToClipboard();

    if (vkSendBtn) {
      vkSendBtn.textContent = "✓ Текст скопирован, открываем ВКонтакте…";
      setTimeout(() => {
        vkSendBtn.textContent = "Отправить заявку в ВКонтакте";
      }, 3000);
    }

    window.open(VK_SEND_URL, "_blank", "noopener,noreferrer");
  });

  // Кнопка «Заказать звонок администратора»: показывает экран подтверждения
  // заявки с номером телефона студии вместо скрытой логики копирования
  callRequestBtn?.addEventListener("click", () => {
    if (modalSuccessState) modalSuccessState.hidden = true;
    if (modalCallState) {
      modalCallState.hidden = false;
      modalCallState.querySelector(".call-phone-link")?.focus();
    }
  });
});
