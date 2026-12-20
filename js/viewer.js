/* NAAVAI — interactive 3D product showcase: turn the piece, change its finish and size, add it to the bag. */
(function () {
  'use strict';
  const canvas = document.getElementById('viewer');
  if (!canvas) return;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const stage = canvas.parentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const P = {
    lamp:  { name: 'Five-wick Kuthuvilakku', cat: 'Traditional Handicrafts · Home & Living', maker: 'Cast brass · in the Nachiarkoil lamp tradition, Tamil Nadu', usd: 186, sizes: ['45 cm', '62 cm', '90 cm'], mult: [0.7, 1, 1.6], mat: 'Brass, sand cast & hand finished', from: 'Tamil Nadu, India', label: 'Height', finish: 'brass' },
    urli:  { name: 'Bell-metal Urli', cat: 'Home & Living', maker: 'Bell metal, hand-beaten · Mannar tradition, Kerala', usd: 129, sizes: ['28 cm', '36 cm', '48 cm'], mult: [0.72, 1, 1.5], mat: 'Bell metal (bronze), hand-beaten', from: 'Kerala, India', label: 'Diameter', finish: 'bell' },
    kindi: { name: 'Hand-raised Copper Kindi', cat: 'Handmade Products', maker: 'Copper, raised by hand · Kerala', usd: 72, sizes: ['0.5 L', '1 L', '1.5 L'], mult: [0.8, 1, 1.3], mat: 'Copper, tin-lined inside', from: 'Kerala, India', label: 'Capacity', finish: 'copper' },
    bell:  { name: 'Temple Bell (Mani)', cat: 'Art, Sculptures & Collectibles', maker: 'Bell metal · cast and tuned by hand, Tamil Nadu', usd: 64, sizes: ['12 cm', '18 cm', '24 cm'], mult: [0.7, 1, 1.45], mat: 'Bell metal, lost-wax cast', from: 'Tamil Nadu, India', label: 'Height', finish: 'bell' }
  };
  const FIN = { brass: ['Polished brass', 1], bronze: ['Antique bronze', 1.08], copper: ['Hand-raised copper', 1.05], silver: ['Silver plate', 1.35], bell: ['Bell metal', 1] };
  const state = { model: 'lamp', finish: 'brass', size: 1, qty: 1 };

  function price() {
    const p = P[state.model];
    return Math.round(p.usd * p.mult[state.size] * (FIN[state.finish] ? FIN[state.finish][1] : 1));
  }
  function updateInfo() {
    const p = P[state.model];
    $('#vName').textContent = p.name;
    $('#vCat').textContent = p.cat;
    $('#vMaker').textContent = p.maker;
    const pe = $('#vPrice'); pe.dataset.usd = String(price());
    if (window.NaavaiPrice) window.NaavaiPrice.refresh(); else pe.textContent = '$' + price();
    $('#vFinish').textContent = (FIN[state.finish] || FIN.brass)[0];
    $$('#vSizes button').forEach((b, i) => { b.textContent = p.sizes[i]; b.classList.toggle('is-on', i === state.size); });
    $$('#vSwatches .sw').forEach(b => b.classList.toggle('is-on', b.dataset.finish === state.finish));
    $('#vSpec').innerHTML = `<div><dt>${p.label}</dt><dd>${p.sizes[state.size]}</dd></div><div><dt>Material</dt><dd>${p.mat}</dd></div><div><dt>Ships from</dt><dd>${p.from}</dd></div>`;
    $$('.viewer__tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.model === state.model)));
    const poster = $('.viewer__poster'); if (poster) poster.src = 'assets/products/' + state.model + '.webp';
  }

  // UI works even before (or without) WebGL
  let api = null;
  function choose(model) {
    if (!P[model]) return;
    state.model = model; state.finish = P[model].finish; state.size = 1;
    updateInfo();
    if (api) api.show(model, state.finish);
  }
  $$('.viewer__tabs button').forEach(b => b.addEventListener('click', () => choose(b.dataset.model)));
  $$('#vSwatches .sw').forEach(b => b.addEventListener('click', () => { state.finish = b.dataset.finish; updateInfo(); if (api) api.finish(state.finish); }));
  $$('#vSizes button').forEach(b => b.addEventListener('click', () => { state.size = parseInt(b.dataset.size, 10); updateInfo(); if (api) api.scale(state.size); }));
  $$('.qty [data-q]').forEach(b => b.addEventListener('click', () => { state.qty = Math.max(1, Math.min(9, state.qty + parseInt(b.dataset.q, 10))); $('#vQty').textContent = String(state.qty); }));
  $('#vAdd').addEventListener('click', () => { if (window.NaavaiBag) window.NaavaiBag.add(P[state.model].name + ' · ' + P[state.model].sizes[state.size], state.qty); });
  document.addEventListener('naavai:view', e => choose(e.detail));
  updateInfo();

  function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  if (!hasGL()) return;

  Promise.all([
    import('three'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/environments/RoomEnvironment.js')
  ]).then(([THREE, OC, RE]) => start(THREE, OC.OrbitControls, RE.RoomEnvironment))
    .catch(err => console.warn('NAAVAI: 3D viewer unavailable —', err && err.message));

  function start(THREE, OrbitControls, RoomEnvironment) {
    if (!window.NaavaiModels) return;
    const M = window.NaavaiModels(THREE);
    const mobile = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const key = new THREE.DirectionalLight(0xfff0d8, 1.7); key.position.set(-2, 3, 2.5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 0.8); rim.position.set(2.5, 1.5, -2); scene.add(rim);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.5;
    controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.1;
    controls.rotateSpeed = 0.8;
    let idleT;
    controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idleT); });
    controls.addEventListener('end', () => { clearTimeout(idleT); if (!reduce) idleT = setTimeout(() => { controls.autoRotate = true; }, 3500); });

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: M.shadowTexture(), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    const holder = new THREE.Group(); scene.add(holder);
    const cache = {};
    let current = null, target = 1, sc = 1, sizeMul = 1;

    function frameObject(obj) {
      const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
      const r = Math.max(size.y, Math.max(size.x, size.z) * 0.95) / 2;
      const dist = r / Math.tan(THREE.MathUtils.degToRad(15)) * 1.32;
      controls.target.set(0, size.y * 0.47, 0);
      camera.position.set(dist * 0.55, size.y * 0.47 + dist * 0.28, dist * 0.8);
      controls.minDistance = dist * 0.45; controls.maxDistance = dist * 1.6;
      const sw = Math.max(size.x, size.z) * 1.7; shadow.scale.set(sw, sw, 1); shadow.position.y = 0.001;
      controls.update();
    }
    function get(model, finish) {
      if (!cache[model]) cache[model] = M.build(model, finish);
      return cache[model];
    }
    function applyFinish(obj, finish) {
      const f = M.FINISHES[finish]; if (!f) return;
      obj.traverse(o => { if (o.material && o.material.metalness === 1) { o.material.color.setHex(f.color); o.material.roughness = f.roughness; } });
    }
    api = {
      show(model, finish) {
        if (current) holder.remove(current);
        current = get(model, finish); applyFinish(current, finish);
        current.position.set(0, 0, 0); current.rotation.y = 0;
        holder.add(current); frameObject(current);
        sc = 0.82; target = sizeMul;
      },
      finish(f) { if (current) applyFinish(current, f); },
      scale(i) { sizeMul = [0.9, 1, 1.1][i]; target = sizeMul; }
    };

    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    resize(); window.addEventListener('resize', resize);
    api.show(state.model, state.finish);

    let visible = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(stage);
    else visible = true;
    let first = true;
    function loop() {
      if (visible || first) {
        sc += (target - sc) * 0.12; holder.scale.setScalar(sc);
        controls.update(); renderer.render(scene, camera);
        if (first) { first = false; document.documentElement.classList.add('viewer-ready'); }
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
})();
