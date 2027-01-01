/* Realistic 3D study-object enhancement for Study Tracer.
   Additive only: preserves the existing landing page, theme, and navigation. */
(() => {
  const stage = document.querySelector('.st-hero-stage');
  if (!stage) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = window.matchMedia('(max-width: 700px)').matches;
  const lowMemory = Number(navigator.deviceMemory || 8) <= 3;
  const lowCpu = Number(navigator.hardwareConcurrency || 8) <= 4;

  // Restrained depth response on existing cards; no layout changes.
  if (!reduceMotion && !('ontouchstart' in window)) {
    document.querySelectorAll('.st-feature-card, .st-step, .st-photo-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(900px) rotateX(${-y * 2}deg) rotateY(${x * 2.4}deg) translateY(-2px)`;
      }, { passive: true });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; }, { passive: true });
    });
  }

  // Keep the static hero and all page content available on constrained devices.
  if (reduceMotion || smallScreen || lowMemory || lowCpu || !window.WebGLRenderingContext) return;

  let renderer;
  let frame = 0;
  let visible = true;
  let disposed = false;
  let resizeObserver;
  let sceneResources = [];
  const canvas = document.createElement('canvas');
  canvas.className = 'st-3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  stage.addEventListener('pointermove', event => {
    const rect = stage.getBoundingClientRect();
    pointer.tx = ((event.clientX - rect.left) / rect.width - .5) * .34;
    pointer.ty = ((event.clientY - rect.top) / rect.height - .5) * .22;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; }, { passive: true });

  const visibility = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && renderer && !frame) animate();
    if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
  }, { threshold: .02 });
  visibility.observe(stage);

  import('https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js')
    .then(THREE => {
      if (disposed) return;
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, .1, 100);
      camera.position.set(0, .15, 9.2);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      const accent = getComputedStyle(document.documentElement).getPropertyValue('--st-accent').trim() || '#E9C75A';
      const materials = {
        cover: new THREE.MeshStandardMaterial({ color: '#29251d', roughness: .48, metalness: .08 }),
        coverLight: new THREE.MeshStandardMaterial({ color: '#51432c', roughness: .42, metalness: .1 }),
        paper: new THREE.MeshStandardMaterial({ color: '#e9e1cf', roughness: .88 }),
        paperEdge: new THREE.MeshStandardMaterial({ color: '#cfc4ad', roughness: .92 }),
        gold: new THREE.MeshStandardMaterial({ color: accent, roughness: .28, metalness: .72 }),
        graphite: new THREE.MeshStandardMaterial({ color: '#292b2d', roughness: .3, metalness: .55 })
      };
      sceneResources.push(...Object.values(materials));

      const studySet = new THREE.Group();
      studySet.position.set(2.05, -.48, -.45);
      studySet.rotation.set(-.12, -.22, -.08);
      scene.add(studySet);

      // Three carefully layered hardback books, with visible page blocks and spines.
      function makeBook(width, depth, thickness, coverMaterial, y, rotation = 0) {
        const book = new THREE.Group();
        const cover = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, depth), coverMaterial);
        cover.position.y = 0;
        book.add(cover);
        const pages = new THREE.Mesh(
          new THREE.BoxGeometry(width - .13, thickness - .075, depth - .16),
          materials.paperEdge
        );
        pages.position.set(0, .012, 0);
        book.add(pages);
        const topPaper = new THREE.Mesh(
          new THREE.BoxGeometry(width - .16, .018, depth - .19),
          materials.paper
        );
        topPaper.position.set(0, thickness * .5 - .028, 0);
        book.add(topPaper);
        const spine = new THREE.Mesh(new THREE.BoxGeometry(.12, thickness * .94, depth + .012), coverMaterial);
        spine.position.x = -width * .5 + .055;
        book.add(spine);
        book.position.y = y;
        book.rotation.y = rotation;
        studySet.add(book);
        return book;
      }
      makeBook(2.35, 1.55, .25, materials.cover, -.12, -.08);
      makeBook(2.05, 1.42, .22, materials.coverLight, .15, .09);
      makeBook(1.78, 1.28, .19, materials.graphite, .37, -.04);

      // An open textbook resting above the stack: two gently curved page leaves.
      const openBook = new THREE.Group();
      openBook.position.set(.05, .68, .08);
      openBook.rotation.set(-.08, -.12, -.03);
      studySet.add(openBook);

      function pageLeaf(side) {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(.64, .10, 1.22, .02);
        shape.lineTo(1.18, .055);
        shape.quadraticCurveTo(.62, .16, 0, .075);
        shape.closePath();
        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: .035, bevelEnabled: true, bevelSegments: 2, steps: 1,
          bevelSize: .012, bevelThickness: .008
        });
        const leaf = new THREE.Mesh(geometry, materials.paper);
        leaf.rotation.z = side === 'left' ? Math.PI : 0;
        leaf.position.x = side === 'left' ? 0 : .015;
        openBook.add(leaf);
        sceneResources.push(geometry);
      }
      pageLeaf('left');
      pageLeaf('right');

      const bookSpine = new THREE.Mesh(
        new THREE.CylinderGeometry(.045, .045, .11, 16),
        materials.coverLight
      );
      bookSpine.rotation.z = Math.PI / 2;
      bookSpine.position.set(0, .018, .025);
      openBook.add(bookSpine);

      // Fine page ruling and a gold ribbon bookmark make the object read as a real book.
      const ruleMaterial = new THREE.MeshBasicMaterial({ color: '#b9ad96', transparent: true, opacity: .42 });
      sceneResources.push(ruleMaterial);
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 5; i++) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(.72, .006, .008), ruleMaterial);
          line.position.set(side * .61, .095, .018 + i * .014);
          openBook.add(line);
        }
      }
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(.055, .018, 1.0), materials.gold);
      ribbon.position.set(.32, .5, .45);
      ribbon.rotation.x = -.08;
      studySet.add(ribbon);

      // A realistic pencil with graphite tip, lacquered body, ferrule and eraser.
      const pencil = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.85, 10), materials.gold);
      shaft.rotation.z = Math.PI / 2.8;
      pencil.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(.035, .19, 10), materials.coverLight);
      tip.rotation.z = Math.PI / 2.8;
      tip.position.set(.91, -.48, 0);
      pencil.add(tip);
      const lead = new THREE.Mesh(new THREE.ConeGeometry(.012, .055, 8), materials.graphite);
      lead.rotation.z = Math.PI / 2.8;
      lead.position.set(1.0, -.53, 0);
      pencil.add(lead);
      const eraser = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .12, 10), materials.paperEdge);
      eraser.rotation.z = Math.PI / 2.8;
      eraser.position.set(-.9, .48, 0);
      pencil.add(eraser);
      pencil.position.set(.22, -.42, .82);
      pencil.rotation.z = -.1;
      studySet.add(pencil);

      // A restrained metal study timer, kept secondary to the books.
      const timer = new THREE.Group();
      const clockBody = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .13, 48), materials.graphite);
      clockBody.rotation.x = Math.PI / 2;
      timer.add(clockBody);
      const clockFace = new THREE.Mesh(
        new THREE.CircleGeometry(.33, 48),
        new THREE.MeshStandardMaterial({ color: '#ded6c4', roughness: .65 })
      );
      clockFace.position.z = .075;
      timer.add(clockFace);
      const handMaterial = materials.cover;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(.018, .22, .012), handMaterial);
      hand.position.set(0, .08, .09);
      timer.add(hand);
      const hand2 = new THREE.Mesh(new THREE.BoxGeometry(.16, .018, .014), materials.gold);
      hand2.position.set(.07, -.035, .095);
      timer.add(hand2);
      timer.position.set(1.18, -.3, .68);
      timer.rotation.set(.16, -.18, .1);
      studySet.add(timer);
      sceneResources.push(clockFace.geometry, clockFace.material);

      // Soft studio lighting: broad fill plus warm key and a subtle rim.
      scene.add(new THREE.HemisphereLight(0xf6f0e5, 0x28231a, 2.0));
      const key = new THREE.DirectionalLight(0xffedc8, 3.1);
      key.position.set(-3.5, 5, 6);
      scene.add(key);
      const rim = new THREE.PointLight(accent, 13, 10);
      rim.position.set(3.5, 1.5, 2.5);
      scene.add(rim);
      const fill = new THREE.PointLight(0xffffff, 5, 12);
      fill.position.set(-3, -1, 3);
      scene.add(fill);

      const resize = () => {
        const w = Math.max(1, stage.clientWidth);
        const h = Math.max(1, stage.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
      const clock = new THREE.Clock();
      const animate = () => {
        if (!visible || disposed) { frame = 0; return; }
        frame = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        pointer.x += (pointer.tx - pointer.x) * .025;
        pointer.y += (pointer.ty - pointer.y) * .025;
        studySet.rotation.y = -.22 + pointer.x + Math.sin(t * .22) * .025;
        studySet.rotation.x = -.12 + pointer.y + Math.sin(t * .3) * .018;
        studySet.position.y = -.48 + Math.sin(t * .55) * .035;
        timer.rotation.z = .1 + Math.sin(t * .25) * .025;
        camera.position.x += (pointer.x * .28 - camera.position.x) * .02;
        camera.position.y += (-pointer.y * .2 + .15 - camera.position.y) * .02;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };
      animate();
      window.addEventListener('resize', resize, { passive: true });
      window.addEventListener('pagehide', () => {
        disposed = true;
        if (frame) cancelAnimationFrame(frame);
        visibility.disconnect();
        resizeObserver?.disconnect();
        scene.traverse(object => {
          if (object.isMesh) object.geometry.dispose();
        });
        sceneResources.forEach(resource => resource.dispose?.());
        renderer.dispose();
      }, { once: true });
    })
    .catch(() => canvas.remove());
})();
