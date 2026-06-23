/* ═══════════════════════════════════════════
   REMONT DEMO — script.js
   Навигация, квиз, формы, чат-менеджер, CRM
   ═══════════════════════════════════════════ */

(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const nav = $('#nav');
  const burger = $('#burger');
  const mobileMenu = $('#mobileMenu');
  const quizBody = $('#quizBody');
  const quizFooter = $('#quizFooter');
  const quizSuccess = $('#quizSuccess');
  const quizProgressFill = $('#quizProgressFill');
  const quizProgressText = $('#quizProgressText');
  const quizBack = $('#quizBack');
  const quizNextBtn = $('#quizNext');

  // ─── NAV scroll ───────────────────────────
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 40);
    }, { passive: true });
  }

  // ─── BURGER / MOBILE MENU ─────────────────
  function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('open');
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });
  }

  window.closeMobileMenu = closeMobileMenu;

  // ─── FAQ ──────────────────────────────────
  $$('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.contains('open');
      $$('.faq-item.open').forEach((el) => el.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });

  // ─── PROJECTS FILTER ──────────────────────
  $$('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // ─── HELPERS ──────────────────────────────
  function cleanPhone(value) {
    if (window.cleanLeadPhone) return window.cleanLeadPhone(value);
    return String(value || '').replace(/[^\d]/g, '');
  }

  function isValidPhone(value) {
    return cleanPhone(value).length >= 10;
  }

  function setButtonLoading(button, loadingText) {
    if (!button) return () => {};
    const oldText = button.textContent;
    button.disabled = true;
    button.textContent = loadingText;
    return () => {
      button.disabled = false;
      button.textContent = oldText;
    };
  }

  function safeSendLead(payload, onSuccess, onFail) {
    if (typeof window.sendLead !== 'function') {
      const err = new Error('sendLead is not loaded. Check api.js script tag.');
      console.error(err);
      if (typeof onFail === 'function') onFail(err);
      return;
    }

    window.sendLead(payload, onSuccess, onFail).catch((err) => {
      console.error('CRM error:', err);
      if (typeof onFail === 'function') onFail(err);
    });
  }

  // ─── QUIZ STATE ───────────────────────────
  let quizCurrentStep = 1;
  const QUIZ_TOTAL_STEPS = 6;
  let quizSource = 'quiz';
  let quizSubmitted = false;

  const quizData = {
    objectType: '',
    area: '',
    repairType: '',
    designProject: '',
    startTime: ''
  };

  function updateQuizUI() {
    $$('.quiz-step').forEach((step) => {
      step.classList.toggle('active', Number(step.dataset.step) === quizCurrentStep);
    });

    const pct = Math.round(((quizCurrentStep - 1) / QUIZ_TOTAL_STEPS) * 100);
    if (quizProgressFill) quizProgressFill.style.width = pct + '%';
    if (quizProgressText) quizProgressText.textContent = `Шаг ${quizCurrentStep} из ${QUIZ_TOTAL_STEPS}`;
    if (quizBack) quizBack.disabled = quizCurrentStep === 1;
    if (quizNextBtn) quizNextBtn.textContent = quizCurrentStep === QUIZ_TOTAL_STEPS ? 'Получить расчёт' : 'Далее';

    $$('.quiz-step-ind').forEach((ind) => {
      const s = Number(ind.dataset.forStep);
      ind.classList.toggle('active', s === quizCurrentStep);
      ind.classList.toggle('done', s < quizCurrentStep);
    });
  }

  function resetQuizUI() {
    Object.keys(quizData).forEach((key) => { quizData[key] = ''; });

    const qName = $('#qName');
    const qPhone = $('#qPhone');
    const phoneError = $('#quizPhoneError');

    if (qName) qName.value = '';
    if (qPhone) qPhone.value = '';
    if (phoneError) phoneError.classList.remove('show');

    $$('.quiz-option').forEach((opt) => opt.classList.remove('selected'));

    if (quizBody) quizBody.style.display = '';
    if (quizFooter) quizFooter.style.display = '';
    if (quizSuccess) quizSuccess.classList.remove('show');
    if (quizNextBtn) {
      quizNextBtn.disabled = false;
      quizNextBtn.textContent = 'Далее';
    }

    updateQuizUI();
  }

  function openQuiz(source) {
    quizSource = source || 'quiz';
    quizCurrentStep = 1;
    quizSubmitted = false;
    resetQuizUI();
    const quizSection = document.getElementById('quiz');
    if (quizSection) {
      const top = quizSection.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }

  function closeQuiz() {
    // quiz is inline — nothing to close
  }

  function scrollToQuizTop() {
    const quizSection = document.getElementById('quiz');
    if (quizSection && quizSection.getBoundingClientRect().top < 0) {
      const top = quizSection.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }

  function quizNext() {
    if (quizCurrentStep < QUIZ_TOTAL_STEPS) {
      quizCurrentStep += 1;
      updateQuizUI();
      scrollToQuizTop();
      return;
    }

    if (quizSubmitted) return;
    submitQuiz();
  }

  function quizPrev() {
    if (quizCurrentStep > 1) {
      quizCurrentStep -= 1;
      updateQuizUI();
      scrollToQuizTop();
    }
  }

  function showQuizSuccess() {
    if (quizBody) quizBody.style.display = 'none';
    if (quizFooter) quizFooter.style.display = 'none';
    if (quizSuccess) quizSuccess.classList.add('show');
    if (quizProgressFill) quizProgressFill.style.width = '100%';
    if (quizProgressText) quizProgressText.textContent = 'Готово!';
  }

  function submitQuiz() {
    const name = ($('#qName')?.value || '').trim();
    const rawPhone = $('#qPhone')?.value || '';
    const phone = cleanPhone(rawPhone);
    const phoneError = $('#quizPhoneError');

    if (!isValidPhone(phone)) {
      if (phoneError) phoneError.classList.add('show');
      return;
    }

    if (phoneError) phoneError.classList.remove('show');
    quizSubmitted = true;
    if (quizNextBtn) {
      quizNextBtn.disabled = true;
      quizNextBtn.textContent = 'Отправка…';
    }

    safeSendLead({
      name,
      phone,
      objectType: quizData.objectType,
      area: quizData.area,
      repairType: quizData.repairType,
      designProject: quizData.designProject,
      startTime: quizData.startTime,
      source: quizSource || 'quiz',
      comment: 'Заявка из квиза расчёта стоимости'
    }, showQuizSuccess, () => {
      // Даже если браузер не прочитал ответ Apps Script из-за CORS, заявка обычно записывается.
      showQuizSuccess();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeChat();
  });

  $$('.quiz-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.field;
      const value = btn.dataset.value;
      if (!field) return;
      quizData[field] = value || '';
      const options = btn.closest('.quiz-options');
      if (options) $$('.quiz-option', options).forEach((o) => o.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  window.openQuiz = openQuiz;
  window.closeQuiz = closeQuiz;
  window.quizNext = quizNext;
  window.quizPrev = quizPrev;

  // ─── CONTACT FORM ─────────────────────────
  const contactForm = $('#contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const name = ($('#cf-name')?.value || '').trim();
      const rawPhone = $('#cf-phone')?.value || '';
      const phone = cleanPhone(rawPhone);
      const objectType = $('#cf-type')?.value || '';
      const comment = ($('#cf-comment')?.value || '').trim();
      const errEl = $('#cfError');
      const btn = $('#cfBtn');

      if (!isValidPhone(phone)) {
        if (errEl) errEl.classList.add('show');
        return;
      }

      if (errEl) errEl.classList.remove('show');
      setButtonLoading(btn, 'Отправка…');

      safeSendLead({
        name,
        phone,
        objectType,
        area: '',
        repairType: '',
        designProject: '',
        startTime: '',
        comment,
        source: 'contact_form'
      }, () => {
        contactForm.style.display = 'none';
        $('#cfSuccess')?.classList.add('show');
      }, () => {
        contactForm.style.display = 'none';
        $('#cfSuccess')?.classList.add('show');
      });
    });
  }

  // ─── CHAT MANAGER BOT ─────────────────────
  const chatPanel = $('#chatPanel');
  const chatBtn = $('#chatBtn');
  const chatClose = $('#chatClose');
  const chatForm = $('#chatForm');
  const chatInput = $('#chatInput');
  const chatMessages = $('#chatMessages');
  const chatQuick = $('#chatQuick');

  let lastChatQuestion = '';
  let chatLeadMode = false;

  function openChat() {
    if (!chatPanel) return;
    chatPanel.classList.add('open');
    setTimeout(() => chatInput?.focus(), 50);
  }

  function closeChat() {
    if (!chatPanel) return;
    chatPanel.classList.remove('open');
  }

  function addChatMessage(text, type) {
    if (!chatMessages) return;
    const msg = document.createElement('div');
    msg.className = 'chat-msg ' + (type || 'bot');
    msg.textContent = text;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function addChatCta() {
    if (!chatMessages) return;
    const box = document.createElement('div');
    box.className = 'chat-msg bot-cta';
    box.innerHTML = 'Хотите — оставьте номер, и менеджер свяжется с вами. Или нажмите <button type="button" class="chat-inline-btn" data-open-quiz>пройти квиз</button>.';
    chatMessages.appendChild(box);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function showTyping(callback) {
    if (!chatMessages) return callback();
    const typing = document.createElement('div');
    typing.className = 'chat-typing';
    typing.innerHTML = '<span></span><span></span><span></span>';
    chatMessages.appendChild(typing);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    setTimeout(() => {
      typing.remove();
      callback();
    }, 420);
  }

  function buildBotAnswer(question) {
    const q = question.toLowerCase();

    if (/\b\d{10,12}\b/.test(cleanPhone(q)) || cleanPhone(q).length >= 10) {
      return { type: 'phone' };
    }

    if (q.includes('цен') || q.includes('стоим') || q.includes('сколько') || q.includes('прайс') || q.includes('смет')) {
      return {
        text: 'Стоимость зависит от площади, состояния объекта и вида ремонта. Быстрее всего пройти квиз: он соберёт данные для предварительного расчёта, а менеджер уточнит детали.',
        cta: true
      };
    }

    if (q.includes('срок') || q.includes('долго') || q.includes('когда')) {
      return {
        text: 'По срокам ориентир такой: косметический ремонт обычно быстрее, капитальный под ключ занимает больше времени. Точный срок считаем после замера, потому что важны площадь, демонтаж, электрика, сантехника и материалы.',
        cta: true
      };
    }

    if (q.includes('дизайн') || q.includes('проект') || q.includes('визуал')) {
      return {
        text: 'Да, дизайн-проект можно сделать отдельно или вместе с ремонтом. Он помогает заранее согласовать планировку, материалы и внешний вид, чтобы меньше переделывать в процессе.',
        cta: true
      };
    }

    if (q.includes('гарант')) {
      return {
        text: 'Гарантия на работы есть. Условия фиксируются в договоре, а замечания по нашей вине устраняются за счёт компании.',
        cta: true
      };
    }

    if (q.includes('договор') || q.includes('официаль') || q.includes('оплат')) {
      return {
        text: 'Работа идёт по договору: там фиксируются стоимость, сроки, этапы работ и ответственность сторон. Оплату и этапность менеджер объяснит после оценки объекта.',
        cta: true
      };
    }

    if (q.includes('материал') || q.includes('закуп')) {
      return {
        text: 'С материалами можем помочь: подобрать, проверить качество и заранее согласовать закуп. Это снижает риск хаоса и лишних расходов во время ремонта.',
        cta: true
      };
    }

    if (q.includes('заяв') || q.includes('консультац') || q.includes('связ') || q.includes('замер')) {
      chatLeadMode = true;
      return {
        text: 'Конечно. Напишите номер телефона в чат, и заявка уйдёт в CRM. Можно просто в формате +7 777 000 00 00.',
        cta: false
      };
    }

    return {
      text: 'Понял вопрос. Обычно такие детали лучше уточнить по объекту: площадь, город, тип ремонта и когда хотите начать. Можете пройти квиз или написать номер — менеджер свяжется и подскажет точнее.',
      cta: true
    };
  }

  function handleChatQuestion(question) {
    const text = String(question || '').trim();
    if (!text) return;

    lastChatQuestion = text;
    addChatMessage(text, 'user');

    const answer = buildBotAnswer(text);

    showTyping(() => {
      if (answer.type === 'phone') {
        const phone = cleanPhone(text);
        addChatMessage('Спасибо! Передаю ваш номер менеджеру. Заявка сохранится в CRM, после этого с вами свяжутся.', 'bot');
        safeSendLead({
          name: '',
          phone,
          objectType: '',
          area: '',
          repairType: '',
          designProject: '',
          startTime: '',
          comment: chatLeadMode ? 'Клиент оставил номер в чат-боте' : 'Номер из чат-бота',
          question: lastChatQuestion,
          source: 'chat_widget'
        }, () => {
          addChatMessage('Готово, заявка отправлена. Для более точного расчёта можете ещё пройти квиз.', 'bot');
          chatLeadMode = false;
        }, () => {
          addChatMessage('Заявку принял. Если CRM не ответила из-за CORS, данные всё равно обычно доходят в таблицу. Можно также написать напрямую в WhatsApp.', 'bot');
          chatLeadMode = false;
        });
        return;
      }

      addChatMessage(answer.text, 'bot');
      if (answer.cta) addChatCta();
    });
  }

  if (chatBtn) chatBtn.addEventListener('click', openChat);
  if (chatClose) chatClose.addEventListener('click', closeChat);

  if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const question = chatInput?.value || '';
      if (chatInput) chatInput.value = '';
      handleChatQuestion(question);
    });
  }

  if (chatQuick) {
    chatQuick.addEventListener('click', (e) => {
      const btn = e.target.closest('.chat-q-btn');
      if (!btn) return;
      if (btn.dataset.action === 'lead') {
        openQuiz('chat_quick_button');
        return;
      }
      handleChatQuestion(btn.dataset.question || btn.textContent);
    });
  }

  if (chatMessages) {
    chatMessages.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-quiz]');
      if (!btn) return;
      openQuiz('chat_inline_cta');
    });
  }

  window.openChat = openChat;
  window.closeChat = closeChat;
})();
