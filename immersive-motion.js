/* Progressive 3D + motion enhancement for the existing vanilla-JS landing page.
   Three.js and GSAP are loaded only when the device and user preferences allow it. */
(() => {
  const stage = document.querySelector('.st-hero-stage');
  if (!stage) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = window.matchMedia('(max-width: 700px)').matches;
  const lowMemory = Number(navigator.deviceMemory || 8) <= 3;
  const lowCpu = Number(navigator.hardwareConcurrency || 8) <= 4;

  // Lightweight pointer depth on content cards; no dependency and no layout shift.
  if (!reduceMotion && !('ontouchstart' in window)) {
    const cards = document.querySelectorAll('.st-feature-card, .st-step, .st-photo-card');
    cards.forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${-y * 2.2}deg) rotateY(${x * 2.8}deg) translateY(-2px)`;
      }, { passive: true });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; }, { passive: true });
    });
  }

  if (reduceMotion || smallScreen || lowMemory || lowCpu || !window.WebGLRenderingContext) return;

  let renderer;
  let frame = 0;
  let visible = true;
  let disposed = false;
  const canvas = document.createElement('canvas');
  canvas.className = 'st-3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  stage.addEventListener('pointermove', event => {
    const rect = stage.getBoundingClientRect();
    pointer.tx = ((event.clientX - rect.left) / rect.width - .5) * 0.65;
    pointer.ty = ((event.clientY - rect.top) / rect.height - .5) * 0.42;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; }, { passive: true });

  const visibility = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && renderer && !frame) animate();
    if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
  }, { threshold: 0.02 });
  visibility.observe(stage);

  import('https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js')
    .then(THREE => {
      if (disposed) return;
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.set(0, 0, 8);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const accent = getComputedStyle(document.documentElement).getPropertyValue('--st-accent').trim() || '#E9C75A';
      const gold = new THREE.MeshStandardMaterial({ color: accent, metalness: .62, roughness: .28, transparent: true, opacity: .76 });
      const wire = new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: .36 });
      const core = new THREE.Group();
      const torus = new THREE.Mesh(new THREE.TorusKnotGeometry(1.08, .018, 100, 8, 2, 3), wire);
      torus.position.set(2.05, .12, -1.1);
      core.add(torus);
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(.68, 1), gold);
      orb.position.set(2.05, .12, -.85);
      core.add(orb);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.48, .009, 5, 100), wire);
      ring.position.set(2.05, .12, -1.15);
      ring.rotation.set(.72, .3, .25);
      core.add(ring);
      scene.add(core);

      const particleCount = 72;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - .5) * 9;
        positions[i * 3 + 1] = (Math.random() - .5) * 4.8;
        positions[i * 3 + 2] = (Math.random() - .5) * 3 - 1;
      }
      const particleGeometry = new THREE.BufferGeometry();
      particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: accent, size: .025, transparent: true, opacity: .65, sizeAttenuation: true }));
      scene.add(particles);
      scene.add(new THREE.AmbientLight(0xffffff, 1.8));
      const keyLight = new THREE.PointLight(accent, 3.2, 12);
      keyLight.position.set(2.5, 2.5, 4);
      scene.add(keyLight);

      const resize = () => {
        const w = Math.max(1, stage.clientWidth);
        const h = Math.max(1, stage.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
      const clock = new THREE.Clock();
      const animate = () => {
        if (!visible || disposed) { frame = 0; return; }
        frame = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        pointer.x += (pointer.tx - pointer.x) * .035;
        pointer.y += (pointer.ty - pointer.y) * .035;
        core.rotation.y = t * .12 + pointer.x;
        core.rotation.x = Math.sin(t * .22) * .08 + pointer.y;
        core.position.y = Math.sin(t * .45) * .08;
        particles.rotation.y = t * .012;
        camera.position.x += (pointer.x * .45 - camera.position.x) * .025;
        camera.position.y += (-pointer.y * .3 - camera.position.y) * .025;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };
      animate();
      window.addEventListener('resize', resize, { passive: true });
      window.addEventListener('pagehide', () => {
        disposed = true;
        if (frame) cancelAnimationFrame(frame);
        visibility.disconnect();
        resizeObserver.disconnect();
        renderer.dispose();
        particleGeometry.dispose();
        gold.dispose();
        wire.dispose();
      }, { once: true });
    })
    .catch(() => {
      // The existing hero image and CSS remain the complete fallback.
      canvas.remove();
    });

  // GSAP adds a restrained entrance only; existing content and navigation remain intact.
  if (!reduceMotion) {
    import('https://cdn.jsdelivr.net/npm/gsap@3.14.2/+esm')
      .then(module => {
        const gsap = module.gsap || module.default;
        if (!gsap) return;
        gsap.fromTo('.st-hero-copy > *',
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: .8, stagger: .09, ease: 'power3.out', delay: .12, clearProps: 'all' }
        );
      })
      .catch(() => {});
  }
})();
