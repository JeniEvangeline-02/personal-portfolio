// SpireX Personal Portfolio — Interactive View Controller & Utilities
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initPortfolioApp();
});

function initPortfolioApp() {
  const views = {
    'landing-view': document.getElementById('landing-view'),
    'explore-view': document.getElementById('explore-view'),
    'resume-view': document.getElementById('resume-view'),
  };

  const hashToView = {
    '#home': 'landing-view',
    '#explore': 'explore-view',
    '#resume': 'resume-view',
  };

  const viewToHash = {
    'landing-view': '#home',
    'explore-view': '#explore',
    'resume-view': '#resume',
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentViewId = 'landing-view';
  let isTransitioning = false;

  const mobileNavController = initMobileSectionNav();
  const scrollRevealController = initScrollReveal(prefersReducedMotion);
  const backToTopController = initBackToTop(prefersReducedMotion);

  initSmoothAnchorScroll(prefersReducedMotion, mobileNavController);
  initActiveSectionNav();
  initResumeActions();
  initCopyEmail();
  initFooterYears();

  /**
   * Switches smoothly between Landing, Explore, and Resume views.
   * Keeps only the selected view visible.
   */
  const switchView = (targetViewId, updateHistory = true) => {
    const targetView = views[targetViewId];
    const currentView = views[currentViewId];

    if (!targetView || targetViewId === currentViewId || isTransitioning) {
      return;
    }

    mobileNavController.close();

    const activateTarget = () => {
      Object.entries(views).forEach(([id, viewEl]) => {
        if (!viewEl) {
          return;
        }
        const isTarget = id === targetViewId;
        viewEl.hidden = !isTarget;
        if (!isTarget) {
          viewEl.classList.remove('is-active');
        }
      });

      currentViewId = targetViewId;
      window.scrollTo({ top: 0, behavior: 'auto' });

      window.requestAnimationFrame(() => {
        targetView.classList.add('is-active');
        isTransitioning = false;

        if (targetViewId === 'explore-view') {
          scrollRevealController.refresh();
        }
        backToTopController.update();
      });

      if (updateHistory && window.history && typeof window.history.pushState === 'function') {
        const nextHash = viewToHash[targetViewId] || '#home';
        if (window.location.hash !== nextHash) {
          window.history.pushState({ viewId: targetViewId }, '', nextHash);
        }
      }
    };

    if (prefersReducedMotion || !currentView) {
      activateTarget();
      return;
    }

    isTransitioning = true;
    currentView.classList.remove('is-active');

    window.setTimeout(activateTarget, 220);
  };

  // Single delegated click listener for all view-switch buttons
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-view-target]');
    if (!trigger) {
      return;
    }

    const targetViewId = trigger.getAttribute('data-view-target');
    if (targetViewId) {
      switchView(targetViewId, true);
    }
  });

  // Support browser Back/Forward navigation across views
  window.addEventListener('popstate', () => {
    const matchedView = hashToView[window.location.hash] || 'landing-view';
    switchView(matchedView, false);
  });

  // Open deep-linked view if URL already has #explore or #resume
  const initialHashView = hashToView[window.location.hash];
  if (initialHashView && initialHashView !== 'landing-view') {
    switchView(initialHashView, false);
  }
}

/**
 * Mobile navigation drawer inside the Explore view topbar.
 */
function initMobileSectionNav() {
  const navToggle = document.querySelector('.nav-toggle');
  const navMenu = document.getElementById('explore-nav-menu');

  const setOpen = (isOpen) => {
    if (!navToggle || !navMenu) {
      return;
    }
    navMenu.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isOpen);
    });

    navMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        navToggle.focus();
      }
    });
  }

  return {
    close: () => setOpen(false),
  };
}

/**
 * Smooth scrolling for in-page section links inside the Explore view.
 */
function initSmoothAnchorScroll(prefersReducedMotion, mobileNavController) {
  const exploreTopbar = document.querySelector('#explore-view .view-topbar');

  document.addEventListener('click', (event) => {
    const link = event.target.closest('.explore-nav-links a[href^="#"]');
    if (!link) {
      return;
    }

    const targetId = link.getAttribute('href')?.slice(1);
    if (!targetId) {
      return;
    }

    const targetSection = document.getElementById(targetId);
    if (!targetSection) {
      return;
    }

    event.preventDefault();
    mobileNavController.close();

    const topbarHeight = exploreTopbar ? exploreTopbar.offsetHeight + 24 : 90;
    const targetTop = targetSection.getBoundingClientRect().top + window.scrollY - topbarHeight;

    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  });
}

/**
 * Highlights the active section link in the Explore navigation bar.
 */
function initActiveSectionNav() {
  const sections = document.querySelectorAll('#explore-view .portfolio-section[id]');
  const navLinks = document.querySelectorAll('.explore-nav-links a[href^="#"]');

  if (sections.length === 0 || navLinks.length === 0) {
    return;
  }

  const setActiveLink = (activeId) => {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href')?.slice(1) === activeId;
      link.classList.toggle('active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-30% 0px -55% 0px',
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));

    let isTicking = false;
    window.addEventListener(
      'scroll',
      () => {
        const exploreView = document.getElementById('explore-view');
        if (!exploreView || exploreView.hidden || isTicking) {
          return;
        }

        isTicking = true;
        window.requestAnimationFrame(() => {
          const atBottom =
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
          if (atBottom) {
            setActiveLink(sections[sections.length - 1].id);
          }
          isTicking = false;
        });
      },
      { passive: true }
    );
  }
}

/**
 * Scroll reveal animations for cards inside the Explore view.
 * Keeps content visible if IntersectionObserver or reduced motion applies.
 */
function initScrollReveal(prefersReducedMotion) {
  const cards = document.querySelectorAll('#explore-view .reveal-card');

  const revealAll = () => {
    cards.forEach((card) => {
      card.classList.remove('is-hidden-reveal');
      card.classList.add('is-revealed');
    });
  };

  if (cards.length === 0 || prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealAll();
    return { refresh: revealAll };
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('is-hidden-reveal');
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    },
    {
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08,
    }
  );

  const refresh = () => {
    cards.forEach((card) => {
      if (card.classList.contains('is-revealed')) {
        return;
      }

      const rect = card.getBoundingClientRect();
      const isVisibleNow = rect.top < window.innerHeight * 0.94 && rect.bottom > 0;

      if (isVisibleNow) {
        card.classList.remove('is-hidden-reveal');
        card.classList.add('is-revealed');
      } else {
        card.classList.add('is-hidden-reveal');
        observer.observe(card);
      }
    });
  };

  return { refresh };
}

/**
 * Back-to-top button visibility and smooth scroll behavior.
 */
function initBackToTop(prefersReducedMotion) {
  const backToTopBtn = document.getElementById('back-to-top');

  if (!backToTopBtn) {
    return { update: () => {} };
  }

  const update = () => {
    const landingView = document.getElementById('landing-view');
    const isOnLanding = landingView ? !landingView.hidden : false;
    const shouldShow = !isOnLanding && window.scrollY > 280;
    backToTopBtn.hidden = !shouldShow;
  };

  let isTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!isTicking) {
        isTicking = true;
        window.requestAnimationFrame(() => {
          update();
          isTicking = false;
        });
      }
    },
    { passive: true }
  );

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  });

  update();
  return { update };
}

/**
 * Print & Download Resume functionality.
 */
function initResumeActions() {
  const printBtn = document.getElementById('print-resume-btn');
  const downloadBtn = document.getElementById('download-resume-btn');
  const resumeSheet = document.getElementById('resume-sheet');

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  if (downloadBtn && resumeSheet) {
    downloadBtn.addEventListener('click', () => {
      const printableHtml = buildPrintableResumeDocument(resumeSheet.innerHTML);
      const blob = new Blob([printableHtml], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);

      const tempLink = document.createElement('a');
      tempLink.href = blobUrl;
      tempLink.download = 'Jeni_Evangeline_Sugirtha_Resume.html';
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);

      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      showToast('Resume downloaded! Open it in any browser or save as PDF.');
    });
  }
}

/**
 * Generates a clean, self-contained HTML resume document for download.
 */
function buildPrintableResumeDocument(resumeContentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Jeni Evangeline Sugirtha — Resume</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #F5F5F5;
      background: #1C1C1E;
      padding: 2rem 1rem;
      line-height: 1.55;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #252525;
      padding: 2.5rem;
      border-radius: 16px;
      border: 1px solid #353535;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45);
    }
    .resume-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid #353535;
      margin-bottom: 1.5rem;
    }
    .resume-name { font-size: 1.85rem; color: #F5F5F5; }
    .resume-role { color: #A3FF68; font-weight: 600; margin-top: 0.2rem; }
    .resume-contact-list { list-style: none; font-size: 0.9rem; color: #F5F5F5; }
    .resume-contact-list a { color: #A3FF68; text-decoration: none; }
    .resume-block { margin-bottom: 1.4rem; }
    .resume-block h3 {
      font-size: 0.9rem;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #A3FF68;
      margin-bottom: 0.55rem;
    }
    .resume-entry + .resume-entry { margin-top: 0.85rem; }
    .resume-entry-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem;
      color: #F5F5F5;
    }
    .resume-entry-head span { font-size: 0.85rem; color: #78E64A; }
    .resume-entry-sub { color: #A5A5A5; font-size: 0.92rem; }
    .resume-skills-cols {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }
    .resume-skills-cols h4 { font-size: 0.92rem; color: #F5F5F5; margin-bottom: 0.25rem; }
    p { color: #A5A5A5; font-size: 0.95rem; }
    @media print {
      body { background: #ffffff; color: #141414; padding: 0; }
      .sheet { background: #ffffff; border: none; box-shadow: none; padding: 0; }
      .resume-header { border-bottom-color: #d4d4d4; }
      .resume-name, .resume-entry-head, .resume-skills-cols h4 { color: #141414; }
      .resume-role, .resume-block h3, .resume-contact-list a, .resume-entry-head span { color: #2f7d18; }
      .resume-contact-list, .resume-entry-sub, p { color: #404040; }
    }
  </style>
</head>
<body>
  <article class="sheet">
    ${resumeContentHtml}
  </article>
</body>
</html>`;
}

/**
 * Copy email action with clipboard fallback and toast feedback.
 */
function initCopyEmail() {
  const copyBtn = document.getElementById('copy-email-btn');
  if (!copyBtn) {
    return;
  }

  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.getAttribute('data-email');
    if (!email) {
      return;
    }

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(email);
      } else {
        const helper = document.createElement('textarea');
        helper.value = email;
        helper.setAttribute('readonly', '');
        helper.style.position = 'absolute';
        helper.style.left = '-9999px';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      showToast('Email copied to clipboard!');
    } catch {
      showToast('Email: ' + email);
    }
  });
}

/**
 * Updates all footer year elements to the current year.
 */
function initFooterYears() {
  const yearElements = document.querySelectorAll('.current-year');
  const currentYear = String(new Date().getFullYear());

  yearElements.forEach((el) => {
    el.textContent = currentYear;
  });
}

let toastTimerId = null;

/**
 * Displays a brief non-blocking status toast.
 */
function showToast(message) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) {
    return;
  }

  toastEl.textContent = message;
  toastEl.hidden = false;

  if (toastTimerId !== null) {
    window.clearTimeout(toastTimerId);
  }

  toastTimerId = window.setTimeout(() => {
    toastEl.hidden = true;
    toastTimerId = null;
  }, 3000);
}
