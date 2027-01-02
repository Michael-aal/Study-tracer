(() => {
  const onPageReady = callback => {
    const loaded = document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    loaded.then(() => document.fonts?.ready).catch(() => undefined).then(callback);
  };
  const menu = document.getElementById('menu-toggle');
  const nav = document.getElementById('site-nav');
  const menuIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const setMenuOpen = open => {
    if (!menu || !nav) return;
    nav.classList.toggle('open', open);
    menu.innerHTML = open ? closeIcon : menuIcon;
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    menu.setAttribute('title', open ? 'Close navigation' : 'Open navigation');
  };
  if (menu && nav) {
    setMenuOpen(false);
    menu.addEventListener('click', () => setMenuOpen(!nav.classList.contains('open')));
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setMenuOpen(false);
        menu.focus();
      }
    });
    document.addEventListener('click', event => {
      if (nav.classList.contains('open') && !nav.contains(event.target) && !menu.contains(event.target)) {
        setMenuOpen(false);
      }
    });
  }
  document.getElementById('footer-year').textContent = new Date().getFullYear();
  const reveal = document.querySelectorAll('.reveal');
  onPageReady(() => {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
      }), { threshold: .12 });
      reveal.forEach(el => observer.observe(el));
    } else reveal.forEach(el => el.classList.add('visible'));
  });
  const pathways = {
    secondary: {
      title: 'Start with the way you study.',
      description: 'Keep secondary-school subjects and assessment results organised without relying on memory or scattered notes.',
      points: ['Set up subjects and the tests or exams you use.', 'Enter marks as teachers return results.', 'Review missing scores, totals, and targets.']
    },
    university: {
      title: 'Keep courses and results connected.',
      description: 'Organise course assessments and review your academic performance, including GPA/CGPA where supported by your course data.',
      points: ['Organise courses and configure continuous assessment and exams.', 'Record results and maximum marks as they arrive.', 'Review course summaries and GPA/CGPA information.']
    },
    routine: {
      title: 'Make your next study session intentional.',
      description: 'Use the results you have—not vague feelings—to choose what to practise, while keeping personal records backed up.',
      points: ['Check which marks or assessments are still missing.', 'Compare results with your own targets.', 'Choose a subject to revisit and export backups regularly.']
    }
  };
  const pathwayTitle = document.getElementById('pathway-title');
  const pathwayDescription = document.getElementById('pathway-description');
  const pathwayPoints = document.getElementById('pathway-points');
  document.querySelectorAll('[data-pathway]').forEach(button => button.addEventListener('click', () => {
    const pathway = pathways[button.dataset.pathway];
    if (!pathway || !pathwayTitle || !pathwayDescription || !pathwayPoints) return;
    document.querySelectorAll('[data-pathway]').forEach(tab => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    pathwayTitle.textContent = pathway.title;
    pathwayDescription.textContent = pathway.description;
    pathwayPoints.replaceChildren(...pathway.points.map(point => {
      const item = document.createElement('li');
      item.textContent = point;
      return item;
    }));
  }));
  document.querySelectorAll('.st-road-questions details').forEach(item => item.addEventListener('toggle', () => {
    if (item.open) document.querySelectorAll('.st-road-questions details').forEach(other => { if (other !== item) other.open = false; });
  }));

  const typingParts = [...document.querySelectorAll('.st-typing-text')];
  if (typingParts.length) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      typingParts.forEach(part => { part.textContent = part.dataset.fullText || part.textContent; });
    } else {
      const phrasePairs = [
        ['Make your progress', 'impossible to miss.'],
        ['Keep every subject', 'in clear view.'],
        ['Know what to study', 'next and why.'],
        ['Put your study plan', 'into motion.'],
        ['One workspace for', 'subjects and study.']
      ];
      let phraseIndex = 0;
      typingParts.forEach(part => { part.dataset.fullText = part.textContent; });
      const cycleLength = 15000;
      const typeCycle = () => {
        const cycleStarted = performance.now();
        const phrase = phrasePairs[phraseIndex % phrasePairs.length];
        let partIndex = 0;
        let charIndex = 0;
        typingParts.forEach((part, index) => { part.dataset.fullText = phrase[index] || ''; part.textContent = ''; part.classList.remove('is-typing'); });
        const typeNext = () => {
          const part = typingParts[partIndex];
          if (!part) {
            typingParts.forEach(item => item.classList.remove('is-typing'));
            const holdMs = 3000;
            setTimeout(eraseNext, holdMs);
            return;
          }
          const full = part.dataset.fullText;
          part.classList.add('is-typing');
          part.textContent = full.slice(0, ++charIndex);
          if (charIndex >= full.length) {
            part.classList.remove('is-typing');
            partIndex += 1; charIndex = 0;
            if (partIndex < typingParts.length) setTimeout(typeNext, 120);
            else setTimeout(typeNext, 100);
          } else {
            setTimeout(typeNext, 100);
          }
        };
        let erasePart = typingParts.length - 1;
        let eraseIndex = typingParts[erasePart].dataset.fullText.length;
        const eraseNext = () => {
          if (erasePart < 0) {
            typingParts.forEach(part => { part.textContent = ''; part.classList.remove('is-typing'); });
            phraseIndex += 1;
            setTimeout(typeCycle, Math.max(500, cycleLength - (performance.now() - cycleStarted)));
            return;
          }
          const part = typingParts[erasePart];
          part.classList.add('is-typing');
          eraseIndex -= 1;
          part.textContent = part.dataset.fullText.slice(0, eraseIndex);
          if (eraseIndex <= 0) {
            part.textContent = '';
            part.classList.remove('is-typing');
            erasePart -= 1;
            if (erasePart >= 0) eraseIndex = typingParts[erasePart].dataset.fullText.length;
          }
          setTimeout(eraseNext, 65);
        };
        typeNext();
      };
      const beginTyping = () => setTimeout(typeCycle, 180);
      onPageReady(beginTyping);
    }
  }

})();
