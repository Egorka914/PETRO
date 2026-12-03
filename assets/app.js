'use strict';

/* ============================================================
   БАЗОВАЯ ЛОГИКА САЙТА
   ============================================================ */
const { contacts, prices, projects, reviews } = window.siteConfig;

/* ---------- Меню ---------- */
const menu = document.querySelector('.menu');
const nav  = document.querySelector('#navigation');

function closeMenu() {
  menu?.setAttribute('aria-expanded', 'false');
}

if (menu && nav) {
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!open));
  });
  nav.addEventListener('click', closeMenu);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
}

/* ---------- Активная страница в навигации ---------- */
const currentPage = location.pathname.split('/').pop() || 'index.html';
if (nav) {
  for (const link of nav.querySelectorAll('a')) {
    if (link.getAttribute('href') === currentPage) {
      link.setAttribute('aria-current', 'page');
    }
  }
}

/* ---------- Форматирование валюты ---------- */
const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0
});

/* ---------- Расчёт стоимости ---------- */
function estimate(form) {
  const values = new FormData(form);

  if (form.dataset.calculator === 'web') {
    const rates = prices.web;
    let cost = rates.base[values.get('type')]
             + (Number(values.get('pages')) - 1) * rates.page;
    for (const option of ['design', 'payment', 'crm', 'extra']) {
      if (values.has(option)) cost += rates[option];
    }
    return values.has('urgent') ? cost * rates.urgent : cost;
  }

  const rates = prices.cctv;
  return rates.base[values.get('type')]
       + Number(values.get('cameras')) * rates.camera[values.get('position')]
       + Number(values.get('cable')) * rates.cable
       + (values.has('record') ? rates.record : 0)
       + (values.has('remote') ? rates.remote : 0);
}

/* ---------- Калькуляторы ---------- */
for (const form of document.querySelectorAll('[data-calculator]')) {
  const output = form.querySelector('output');
  const note   = form.querySelector('[data-price-note]');
  let rafId = 0;

  if (note) {
    note.textContent = (prices.demo ? 'Тарифы демонстрационные. ' : '')
      + 'Итоговую стоимость уточним после обсуждения задачи.';
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    cancelAnimationFrame(rafId);
    if (!output) return;

    const cost   = estimate(form);
    const prefix = 'Предварительно — ';
    const t0     = performance.now();
    const ease   = (t) => 1 - Math.pow(1 - t, 3);

    (function step(now) {
      const t = Math.min((now - t0) / 900, 1);
      output.value = prefix + currency.format(Math.round(cost * ease(t)));
      if (t < 1) rafId = requestAnimationFrame(step);
    })(t0);
  });

  form.addEventListener('input', () => {
    cancelAnimationFrame(rafId);
    if (output) output.value = '';
  });
}

/* ---------- Утилита создания элемента ---------- */
function element(tag, value) {
  const item = document.createElement(tag);
  item.textContent = value;
  return item;
}

/* ---------- Портфолио ---------- */
const categories = {
  all: 'Все',
  web: 'Сайты',
  repair: 'Ремонт',
  security: 'Системы безопасности'
};

for (const list of document.querySelectorAll('[data-projects]')) {
  const filters = list.previousElementSibling;
  if (!filters) continue;

  function show(category) {
    for (const button of filters.children) {
      button.setAttribute('aria-pressed', String(button.dataset.category === category));
    }

    const cards = projects
      .filter((project) => category === 'all' || project.type === category)
      .map((project) => {
        const card = element('article', '');
        card.className = 'card project';
        card.dataset.type = project.type;
        card.append(
          element('p', project.demo ? 'Пример оформления' : categories[project.type]),
          element('h3', project.title),
          element('p', project.text)
        );
        return card;
      });

    list.replaceChildren(
      ...(cards.length ? cards : [element('p', 'В этом разделе пока нет проектов.')])
    );
  }

  for (const [key, label] of Object.entries(categories)) {
    const button = element('button', label);
    button.type = 'button';
    button.dataset.category = key;
    button.addEventListener('click', () => show(key));
    filters.append(button);
  }

  show('all');
}

/* ---------- Отзывы ---------- */
for (const list of document.querySelectorAll('[data-reviews]')) {
  if (!reviews.length) {
    const empty = element('p', 'Опубликованных отзывов пока нет.');
    empty.className = 'panel muted';
    list.append(empty);
  }
  for (const review of reviews) {
    const card = element('article', '');
    card.className = 'card';
    card.append(element('h3', review.name), element('p', review.text));
    list.append(card);
  }
}

/* ---------- Контакты ---------- */
const telegram    = contacts.telegram.trim().replace(/^@/, '');
const telegramUrl = /^[A-Za-z0-9_]{5,32}$/.test(telegram)
  ? 'https://t.me/' + telegram
  : '';

const contactList = document.querySelector('[data-contacts]');
if (contactList) {
  const channels = [
    [telegramUrl, 'Telegram'],
    [contacts.phone ? 'tel:' + contacts.phone.replace(/[^\d+]/g, '') : '', contacts.phone],
    [contacts.email ? 'mailto:' + contacts.email : '', contacts.email]
  ].filter(([href]) => href);

  for (const [href, label] of channels) {
    const link = element('a', label);
    link.href = href;
    link.className = 'button outline';
    contactList.append(link);
  }

  if (!channels.length) {
    contactList.append(element('p', 'Контактные данные пока не опубликованы.'));
  }

  const repairContact = document.querySelector('[data-repair-contact]');
  if (repairContact) {
    const link = element(
      'a',
      channels.length ? 'Связаться с компанией' : 'Подготовить сообщение'
    );
    link.href = channels.length ? channels[0][0] : '#request';
    repairContact.append(link);
  }
}

/* ---------- Форма заявки ---------- */
const request = document.querySelector('#request-form');
if (request) {
  const result       = request.querySelector('.request-result');
  const message      = result?.querySelector('textarea');
  const status       = request.querySelector('[data-form-status]');
  const telegramLink = request.querySelector('[data-telegram]');
  const service      = request.elements.service;
  const repairFields = request.querySelector('.repair-fields');

  /* Пресет услуги из URL */
  const preset = new URLSearchParams(location.search).get('service');
  if (preset && Array.from(service.options).some((o) => o.value === preset)) {
    service.value = preset;
  }

  /* Показ/скрытие полей ремонта */
  function updateRepairFields() {
    const isRepair = ['computers', 'consoles', 'phones'].includes(service.value);
    if (repairFields) repairFields.hidden = !isRepair;
    for (const input of repairFields?.querySelectorAll('input, textarea') || []) {
      input.disabled = !isRepair;
      input.required = isRepair;
    }
  }
  updateRepairFields();
  service.addEventListener('change', updateRepairFields);

  /* Очистка статуса при вводе */
  request.addEventListener('input', (event) => {
    if (event.target === message) return;
    event.target.setCustomValidity?.('');
    if (result) result.hidden = true;
    if (status) status.textContent = '';
  });

  /* Отправка */
  request.addEventListener('submit', (event) => {
    event.preventDefault();

    for (const input of request.querySelectorAll('input[required], textarea[required]')) {
      if (!input.disabled && !input.value.trim()) {
        input.setCustomValidity('Заполните это поле.');
        input.reportValidity();
        return;
      }
    }

    const data  = new FormData(request);
    const lines = [
      'Здравствуйте! Хочу оставить заявку.',
      'Услуга: ' + service.selectedOptions[0].textContent,
      'Имя: ' + data.get('name').trim(),
      'Контакт: ' + data.get('contact').trim()
    ];

    if (data.has('model')) {
      lines.push(
        'Модель: ' + data.get('model').trim(),
        'Неисправность: ' + data.get('fault').trim()
      );
    }
    lines.push('Задача: ' + data.get('description').trim());

    if (message) message.value = lines.join('\n');
    if (telegramUrl && telegramLink) {
      telegramLink.href = telegramUrl + '?text=' + encodeURIComponent(message.value);
      telegramLink.hidden = false;
    } else if (telegramLink) {
      telegramLink.hidden = true;
    }
    if (result) result.hidden = false;
    if (status) status.textContent = 'Заявка подготовлена. Отправьте её удобным способом.';
  });

  /* Копирование */
  request.querySelector('[data-copy]')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      if (status) status.textContent = 'Текст заявки скопирован.';
    } catch {
      message?.focus();
      message?.select();
      const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
      if (status) {
        status.textContent = isMac
          ? 'Текст выделен. Нажмите Command+C.'
          : 'Текст выделен. Нажмите Ctrl+C.';
      }
    }
  });
}

/* ============================================================
   MOTION LAYER — прогресс, параллакс, 3D, reveal, счётчики
   ============================================================ */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine   = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 1. Счётчики (вставляем ДО сбора reveal-таргетов) ---------- */
  const services = document.getElementById('services');
  if (services && !document.getElementById('stats')) {
    const stats = document.createElement('section');
    stats.className = 'wrap section stats-section';
    stats.id = 'stats';
    stats.innerHTML = `
      <div class="stats">
        <div class="stat"><div class="stat-value"><span data-count="120">0</span><em>+</em></div><p>выполненных проектов</p></div>
        <div class="stat"><div class="stat-value"><span data-count="7">0</span><em>лет</em></div><p>опыта в IT и сервисе</p></div>
        <div class="stat"><div class="stat-value"><span data-count="98">0</span><em>%</em></div><p>довольных клиентов</p></div>
        <div class="stat"><div class="stat-value"><span data-count="3">0</span><em>напр.</em></div><p>услуг в одной команде</p></div>
      </div>`;
    services.before(stats);
  }

  /* ---------- 2. Scroll progress bar ---------- */
  if (!reduce) {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);

    const update = () => {
      const d = document.documentElement;
      const max = d.scrollHeight - d.clientHeight;
      bar.style.transform = `scaleX(${max > 0 ? d.scrollTop / max : 0})`;
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* ---------- 3. Подсказка скролла в hero ---------- */
  const hero = document.querySelector('.hero');
  if (hero && !hero.querySelector('.scroll-hint') && !reduce) {
    const hint = document.createElement('div');
    hint.className = 'scroll-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = 'Листайте';
    hero.append(hint);
  }

  /* ---------- 4. Hero parallax ---------- */
  const art = document.querySelector('.hero-art');
  if (hero && art && !reduce && fine) {
    let tx = 0, ty = 0, cx = 0, cy = 0, rafId = 0;
    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      art.style.transform = `translate3d(${cx * -16}px, ${cy * -12}px, 0) scale(1.03)`;
      rafId = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001)
        ? requestAnimationFrame(tick)
        : 0;
    };
    const start = () => { if (!rafId) rafId = requestAnimationFrame(tick); };

    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width  - 0.5) * 2;
      ty = ((e.clientY - r.top)  / r.height - 0.5) * 2;
      start();
    });
    hero.addEventListener('mouseleave', () => { tx = 0; ty = 0; start(); });
  }

  /* ---------- 5. 3D-tilt карточек ---------- */
  if (!reduce && fine) {
    document.addEventListener('mousemove', (e) => {
      const el = e.target.closest?.('.card, .panel');
      if (!el || el.matches('.request, .calculator')) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width  - 0.5;
      const py = (e.clientY - r.top)  / r.height - 0.5;
      el.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${( px * 5).toFixed(2)}deg`);
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      const el = e.target.closest?.('.card, .panel');
      if (el && !el.contains(e.relatedTarget)) {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      }
    });
  }

  /* ---------- 6. Ripple на кнопках ---------- */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.button, .filters button, .menu');
    if (!btn || reduce) return;
    btn.querySelector('.ripple')?.remove();

    const r = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.left = (e.clientX - r.left) + 'px';
    ripple.style.top  = (e.clientY - r.top)  + 'px';
    btn.append(ripple);
    setTimeout(() => ripple.remove(), 650);
  });

  /* ---------- 7. «Магнитные» кнопки (делегирование) ---------- */
  if (fine && !reduce) {
    document.addEventListener('mousemove', (e) => {
      const btn = e.target.closest?.('.button, .filters button, .menu');
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx',
        ((e.clientX - r.left - r.width  / 2) * 0.18).toFixed(2) + 'px');
      btn.style.setProperty('--my',
        ((e.clientY - r.top  - r.height / 2) * 0.28).toFixed(2) + 'px');
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      const btn = e.target.closest?.('.button, .filters button, .menu');
      if (btn && !btn.contains(e.relatedTarget)) {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      }
    });
  }

  /* ---------- 8. Reveal-наблюдатель ---------- */
  const targets = document.querySelectorAll(
    '.inner > *, .hero-copy > *, .section > *, .footer > *'
  );

  if ('IntersectionObserver' in window && !reduce) {
    const rio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          rio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    targets.forEach((el, i) => {
      if (!el.classList.contains('reveal')) el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 55}ms`);
      if (i % 3 === 1) el.classList.add('from-right');
      else if (i % 3 === 2) el.classList.add('from-scale');
      else if (i > 0)   el.classList.add('from-left');
      rio.observe(el);
    });

    /* страховка */
    setTimeout(() => {
      targets.forEach((el) => el.classList.add('is-visible'));
    }, 2600);
  } else if (targets.length) {
    /* reduce или нет IntersectionObserver — сразу всё видно */
    targets.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 9. Счётчики: запуск анимации ---------- */
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const animateCount = (el, target, duration = 1600) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min((now - t0) / duration, 1);
      el.textContent = Math.round(target * easeOutCubic(t))
        .toLocaleString('ru-RU');
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const countEls = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = Number(entry.target.dataset.count) || 0;
        animateCount(entry.target, target);
        cio.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    countEls.forEach((el) => cio.observe(el));
  } else {
    countEls.forEach((el) => {
      el.textContent = Number(el.dataset.count || 0).toLocaleString('ru-RU');
    });
  }

  /* ---------- 10. Smooth anchor scroll ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const y = el.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });
})();
/* ============================================================
   LIVE SCROLL — tilt + spotlight для новых карточек
   ============================================================ */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine   = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce || !fine) return;

  /* Stack-col: 3D-tilt + радиальный spotlight */
  document.addEventListener('mousemove', (e) => {
    const el = e.target.closest?.('.stack-col');
    if (!el) return;
    const r  = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width  - 0.5;
    const py = (e.clientY - r.top)  / r.height - 0.5;
    el.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${( px * 5).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
    el.style.setProperty('--my', `${(py + 0.5) * 100}%`);
  }, { passive: true });

  document.addEventListener('mouseout', (e) => {
    const el = e.target.closest?.('.stack-col');
    if (el && !el.contains(e.relatedTarget)) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    }
  });
})();