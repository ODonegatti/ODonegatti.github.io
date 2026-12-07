/* ==========================================================================
   animations.js — Estritamente Animacoes & Telemetria Visual (GD // 26)
   Scroll Reveal, Spotlight Metalico, Typing, Contadores & Scroll Calibration
   (Nota: Todos os tooltips dos 8 nos do Arsenal operam 100% em CSS puro)
   ========================================================================== */

(() => {
  'use strict';

  const staticCaptureMode = new URLSearchParams(window.location.search).has('static');
  const prefersReducedMotion =
    staticCaptureMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Scroll Reveal (Progressivo via IntersectionObserver)
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const elements = document.querySelectorAll('.gd-reveal');
    if (!elements.length || prefersReducedMotion || !('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    document.documentElement.classList.add('js-anim-ready');

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Spotlight Metalico Reativo ao Cursor (Variaveis CSS --spot-x/--spot-y)
     ------------------------------------------------------------------------ */
  function initMetallicSpotlight() {
    if (prefersReducedMotion) return;

    const cards = document.querySelectorAll('.gd-spotlight-card');
    cards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--spot-x', `${x.toFixed(1)}%`);
        card.style.setProperty('--spot-y', `${y.toFixed(1)}%`);
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Efeito Typing no Subtitulo Tecnico do Hero
     ------------------------------------------------------------------------ */
  function initTypingEffect() {
    const target = document.getElementById('gdTypingText');
    if (!target || prefersReducedMotion) return;

    const fullText = target.dataset.text || target.textContent.trim();
    target.textContent = '';

    let index = 0;
    const stepMs = 28;

    const timer = window.setInterval(() => {
      index += 1;
      target.textContent = fullText.slice(0, index);
      if (index >= fullText.length) {
        window.clearInterval(timer);
      }
    }, stepMs);
  }

  /* ------------------------------------------------------------------------
     4. Contadores Numericos de Telemetria (Secoes 02 e 04 — PT-BR & Decimais)
     ------------------------------------------------------------------------ */
  function initTelemetryCounters() {
    const counters = document.querySelectorAll('[data-counter-target]');
    if (!counters.length || prefersReducedMotion || !('IntersectionObserver' in window)) {
      return;
    }

    const formatCounterValue = (value, decimals, pad, useLocale) => {
      if (decimals > 0) {
        const fixed = value.toFixed(decimals);
        return fixed.replace('.', ',');
      }

      const rounded = Math.round(value);
      if (useLocale) {
        return rounded.toLocaleString('pt-BR');
      }
      return pad > 0 ? String(rounded).padStart(pad, '0') : String(rounded);
    };

    const animateCounter = (el) => {
      const target = Number(el.dataset.counterTarget);
      if (!Number.isFinite(target)) return;

      const prefix = el.dataset.counterPrefix || '';
      const suffix = el.dataset.counterSuffix || '';
      const pad = Number(el.dataset.counterPad || 0);
      const decimals = Number(el.dataset.counterDecimals || 0);
      const useLocale = el.dataset.counterFormat === 'pt-BR';
      const duration = 1100;
      let startTime = 0;

      const tick = (now) => {
        if (!startTime) startTime = now;
        const progress = Math.max(0, Math.min((now - startTime) / duration, 1));
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = progress < 1 ? target * eased : target;
        const formatted = formatCounterValue(current, decimals, pad, useLocale);
        el.textContent = `${prefix}${formatted}${suffix}`;

        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      };

      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );

    counters.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Estado Ativo da Navbar Unica, Progresso no Header & Scroll Calibration
     ------------------------------------------------------------------------ */
  function initNavigationTelemetry() {
    const navbar = document.querySelector('.gd-navbar');
    const navProgress = document.getElementById('gdNavProgress');
    const indicator = document.getElementById('gdScrollIndicator');
    const navLinks = Array.from(document.querySelectorAll('.gd-navbar .nav-link[data-section]'));
    const sections = navLinks
      .map((link) => document.getElementById(link.dataset.section))
      .filter(Boolean);

    let activeId = null;

    const setActive = (id) => {
      if (id === activeId) return;
      activeId = id;
      navLinks.forEach((link) => {
        const isCurrent = link.dataset.section === id;
        link.classList.toggle('active', isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    const trackTravelPx = 110;
    let scrollTickPending = false;

    const updateScrollState = () => {
      scrollTickPending = false;

      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const scrollable = docHeight - winHeight;
      const ratio = scrollable > 0 ? Math.min(Math.max(scrollY / scrollable, 0), 1) : 0;

      if (navbar) {
        navbar.classList.toggle('is-scrolled', scrollY > 24);
      }

      if (navProgress) {
        navProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      if (indicator) {
        indicator.style.transform = `translateY(${(ratio * trackTravelPx).toFixed(1)}px)`;
      }

      if (!sections.length) return;

      if (scrollY < 100) {
        setActive('');
        return;
      }

      if (scrollable > 0 && scrollY + winHeight >= docHeight - 28) {
        setActive(sections[sections.length - 1].id);
        return;
      }

      const focusLine = (navbar ? navbar.offsetHeight : 72) + winHeight * 0.32;
      let currentId = '';

      for (let i = 0; i < sections.length; i += 1) {
        const rect = sections[i].getBoundingClientRect();
        if (rect.top <= focusLine) {
          currentId = sections[i].id;
        }
      }

      setActive(currentId);
    };

    const scheduleUpdate = () => {
      if (scrollTickPending) return;
      scrollTickPending = true;
      window.requestAnimationFrame(updateScrollState);
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    updateScrollState();

    // Atualiza estado ativo ao clicar e fecha o menu colapsado no mobile
    const collapseEl = document.getElementById('gdNavbarCollapse');
    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        setActive(link.dataset.section || '');
        if (
          collapseEl &&
          collapseEl.classList.contains('show') &&
          window.bootstrap &&
          window.bootstrap.Collapse
        ) {
          const instance = window.bootstrap.Collapse.getOrCreateInstance(collapseEl);
          instance.hide();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Barras de Escala Horizontal k6 (Secao 04 — Resonantia)
     ------------------------------------------------------------------------ */
  function initBenchmarkBars() {
    const charts = document.querySelectorAll('.gd-scale-chart');
    if (!charts.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      charts.forEach((chart) => chart.classList.add('is-animated'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-animated');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    charts.forEach((chart) => {
      const rect = chart.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        chart.classList.add('is-animated');
      } else {
        observer.observe(chart);
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Fallback CAD Limpo para Imagens de Preview Remotas
     ------------------------------------------------------------------------ */
  function initPreviewFallbacks() {
    const images = document.querySelectorAll('[data-preview-img]');
    images.forEach((img) => {
      const viewport = img.closest('.gd-preview-viewport');
      if (!viewport) return;

      const setFallback = () => viewport.classList.add('is-fallback');
      const clearFallback = () => viewport.classList.remove('is-fallback');

      img.addEventListener('error', setFallback);
      img.addEventListener('load', () => {
        if (img.naturalWidth > 0) {
          clearFallback();
        } else {
          setFallback();
        }
      });

      if (img.complete && img.naturalWidth === 0) {
        setFallback();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initScrollReveal();
    initMetallicSpotlight();
    initTypingEffect();
    initTelemetryCounters();
    initNavigationTelemetry();
    initBenchmarkBars();
    initPreviewFallbacks();
  });
})();
