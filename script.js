// UX Enhancements Script
(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile nav toggle
  const nav = document.querySelector('.navbar');
  const toggle = document.querySelector('.nav-toggle');
  const navList = document.getElementById('nav-list');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('nav-open');
    });
    // Close nav on link click (mobile)
    navList?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  // Active link highlighting on scroll
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const links = Array.from(document.querySelectorAll('.navbar a[href^="#"]'));
  const setActive = () => {
    const y = window.scrollY + 120; // offset for sticky nav
    let activeId = sections[0]?.id;
    sections.forEach(s => {
      if (y >= (s.offsetTop || 0)) activeId = s.id;
    });
    links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${activeId}`));
  };
  window.addEventListener('scroll', setActive, { passive: true });
  window.addEventListener('load', setActive);

  // Scroll progress removed

  // Reveal on scroll + animate skill bars and percentages
  const revealEls = document.querySelectorAll('.reveal');
  const skillBars = document.querySelectorAll('#skills .bar div');
  const skillItems = document.querySelectorAll('#skills .skill');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          if (entry.target.id === 'skills') {
            skillBars.forEach(bar => {
              const w = bar.style.width || '0%';
              // force restart animation by setting to 0 then to target
              bar.style.width = '0%';
              requestAnimationFrame(() => { bar.style.width = w; });
            });
            // animate numbers
            skillItems.forEach(item => {
              const p = Number(item.getAttribute('data-percent') || '0');
              const numEl = item.querySelector('.percent');
              if (!numEl) return;
              let cur = 0; const dur = 700; const start = performance.now();
              const step = (t) => {
                const k = Math.min(1, (t - start) / dur);
                cur = Math.round(p * k);
                numEl.textContent = `${cur}%`;
                if (k < 1) requestAnimationFrame(step);
              };
              requestAnimationFrame(step);
            });
          }
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(el => io.observe(el));
  } else {
    // Fallback
    revealEls.forEach(el => el.classList.add('visible'));
  }

  // Smooth scroll for internal links (improves UX if user agent doesn't)
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const target = id && document.querySelector(id);
      if (target) {
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 64;
        window.scrollTo({ top, behavior: 'smooth' });
        history.pushState(null, '', id);
      }
    });
  });

  // Project Modal (accessible)
  const modal = document.getElementById('project-modal');
  const modalTitle = modal?.querySelector('#modal-title');
  const modalDesc = modal?.querySelector('#modal-desc');
  const modalCover = modal?.querySelector('.modal-cover');
  const modalChips = modal?.querySelector('.modal-chips');
  const modalFigma = modal?.querySelector('.modal-figma');
  let lastFocused = null;

  const openModal = (data) => {
    if (!modal) return;
    lastFocused = document.activeElement;
    modalTitle.textContent = data.title || '';
    modalDesc.textContent = data.desc || '';
    modalCover.src = data.img || '';
    modalCover.alt = data.title || '';
    modalChips.innerHTML = '';
    (data.tags || '').split(',').map(t => t.trim()).filter(Boolean).forEach(tag => {
      const li = document.createElement('li'); li.textContent = tag; modalChips.appendChild(li);
    });
    modalFigma.href = data.link || '#';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    // Focus trap: focus close first
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn?.focus();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lastFocused && lastFocused.focus();
  };

  document.querySelectorAll('.project-link').forEach(link => {
    link.addEventListener('click', (e) => {
      // if user wants to open in new tab via meta/ctrl, let it pass
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      const data = {
        title: link.getAttribute('data-title'),
        desc: link.getAttribute('data-desc'),
        tags: link.getAttribute('data-tags'),
        img: link.getAttribute('data-img'),
        link: link.getAttribute('data-link'),
      };
      openModal(data);
    });
  });

  modal?.addEventListener('click', (e) => {
    if (e.target instanceof Element && (e.target.hasAttribute('data-close') || e.target.classList.contains('modal-backdrop'))) closeModal();
  });
  window.addEventListener('keydown', (e) => { if (modal?.getAttribute('aria-hidden') === 'false' && e.key === 'Escape') closeModal(); });
  // Keep focus inside modal
  modal?.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = modal.querySelectorAll('a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])');
    const focusables = Array.from(focusable).filter(el => !el.hasAttribute('disabled'));
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

    // Contact form handler (WhatsApp)
  const form = document.getElementById('contact-form');
  const statusEl = document.querySelector('.form-status');
  const nameEl = document.getElementById('name');
  const emailEl = document.getElementById('email');
  const messageEl = document.getElementById('message');
  const nameErr = document.getElementById('name-error');
  const emailErr = document.getElementById('email-error');
  const messageErr = document.getElementById('message-error');
  const msgCount = document.getElementById('message-count');

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

  const setInvalid = (field, errEl, msg) => {
    field.closest('.field')?.classList.add('invalid');
    if (errEl) errEl.textContent = msg || '';
  };
  const clearInvalid = (field, errEl) => {
    field.closest('.field')?.classList.remove('invalid');
    if (errEl) errEl.textContent = '';
  };

  const validate = () => {
    let valid = true;
    if (!nameEl.value.trim()) { setInvalid(nameEl, nameErr, 'Nama wajib diisi'); valid = false; } else clearInvalid(nameEl, nameErr);
    if (!emailEl.value.trim()) { setInvalid(emailEl, emailErr, 'Email wajib diisi'); valid = false; }
    else if (!emailRegex.test(emailEl.value)) { setInvalid(emailEl, emailErr, 'Format email tidak valid'); valid = false; }
    else clearInvalid(emailEl, emailErr);
    if (!messageEl.value.trim()) { setInvalid(messageEl, messageErr, 'Pesan wajib diisi'); valid = false; } else clearInvalid(messageEl, messageErr);
    return valid;
  };

  messageEl?.addEventListener('input', () => { if (msgCount) msgCount.textContent = String(messageEl.value.length); });
  nameEl?.addEventListener('input', () => clearInvalid(nameEl, nameErr));
  emailEl?.addEventListener('input', () => clearInvalid(emailEl, emailErr));
  messageEl?.addEventListener('input', () => clearInvalid(messageEl, messageErr));

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return;

    const name = nameEl.value.trim();
    const email = emailEl.value.trim();
    const message = messageEl.value.trim();

    // No WhatsApp 
    const phone = "6283197035306";

    const text = `Halo, saya ${name} (${email}).%0A%0A${message}`;
    const url = `https://wa.me/${phone}?text=${text}`;

    statusEl && (statusEl.textContent = 'Membuka WhatsApp…');
    window.open(url, "_blank");

    form.reset();
    if (msgCount) msgCount.textContent = '0';
    setTimeout(() => { statusEl && (statusEl.textContent = 'Pesan berhasil diarahkan ke WhatsApp ✅'); }, 1500);
  });


  const toTop = document.querySelector('.to-top');
  const toggleTop = () => {
    if (!toTop) return;
    window.scrollY > 300 ? toTop.classList.add('show') : toTop.classList.remove('show');
  };
  window.addEventListener('scroll', toggleTop, { passive: true });
  toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Blur-up images (remove blur when loaded)
  document.querySelectorAll('img.blur-up').forEach(img => {
    if (img.complete) img.classList.add('loaded');
    img.addEventListener('load', () => img.classList.add('loaded'));
  });

  // Copy email helper + toast
  const copyBtn = document.querySelector('.copy-email');
  const toast = document.querySelector('.toast');
  copyBtn?.addEventListener('click', async () => {
    const email = copyBtn.getAttribute('data-email');
    let ok = false;
    try {
      await navigator.clipboard.writeText(email || '');
      ok = true;
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = email || '';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } finally { document.body.removeChild(ta); }
    }
    if (toast) {
      toast.textContent = ok ? 'Email disalin ke clipboard' : 'Gagal menyalin email';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 1800);
    }
  });

  // Tilt effect untuk kartu (respect reduced motion)
  if (!prefersReduced) {
    document.querySelectorAll('.tilt').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const rotateX = (y / rect.height - 0.5) * 10;
        const rotateY = (x / rect.width - 0.5) * -10;
        card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateX(0) rotateY(0) scale(1)';
      });
    });
  }
})();
