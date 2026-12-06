(async () => {
  const heading = document.querySelector('.weblog-heading');
  const text = heading.querySelector('.typing-text').firstChild;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  heading.classList.add('is-typing');
  await document.fonts.load('400 1rem "Akira Standard"').catch(() => []);

  const range = document.createRange();
  let typed = 0;
  function typeNext() {
    if (reducedMotion.matches) {
      heading.classList.remove('is-typing');
      return;
    }

    typed++;
    if (typed === text.length) {
      heading.style.setProperty('--typed-width', '100%');
      return;
    }

    // Akira is proportional. Move the mask to the actual edge of each character.
    range.setStart(text, typed);
    range.collapse(true);
    const width = range.getBoundingClientRect().left - heading.getBoundingClientRect().left;
    heading.style.setProperty('--typed-width', `${width}px`);
    setTimeout(typeNext, 75);
  }

  setTimeout(typeNext, 240);
})();
