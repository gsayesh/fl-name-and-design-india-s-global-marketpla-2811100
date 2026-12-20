/* NAAVAI — hero scene: a pillared stone mandapam that opens onto the sea at blue hour.
   Brass kuthuvilakku lamps line the aisle, the polished granite floor holds their reflections,
   and the brand's ship sails on the horizon. Scroll walks the camera through the hall. */
(function () {
  'use strict';
  const canvas = document.getElementById('hall');
  if (!canvas) return;
  const root = document.documentElement;
  const hero = canvas.closest('.hero');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function hasGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }
  if (!hasGL()) { root.classList.add('no-webgl'); return; }

  Promise.all([
    import('three'),
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/environments/RoomEnvironment.js'),
    import('three/addons/objects/Reflector.js')
  ]).then(([THREE, BGU, RE, RF]) => start(THREE, BGU, RE.RoomEnvironment, RF.Reflector))
    .catch(err => { console.warn('NAAVAI: 3D hero unavailable —', err && err.message); root.classList.add('no-webgl'); });

  function start(THREE, BGU, RoomEnvironment, Reflector) {
    const mobile = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const FOG = new THREE.Color('#121b35');
    scene.fog = new THREE.FogExp2(FOG, mobile ? 0.03 : 0.026);
    scene.background = FOG;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(mobile ? 64 : 50, 1, 0.1, 900);
    const SUN = new THREE.Vector3(0.42, 0.025, -1).normalize();   // afterglow just above the sea, a little right

    /* ---------- procedural stone texture ---------- */
    function stoneTexture(size, tint, lines) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const x = c.getContext('2d');
      x.fillStyle = tint; x.fillRect(0, 0, size, size);
      for (let i = 0; i < size * size / 9; i++) {
        const v = Math.random();
        x.fillStyle = v > 0.5 ? `rgba(255,240,220,${Math.random() * 0.06})` : `rgba(20,14,8,${Math.random() * 0.09})`;
        const s = 1 + Math.random() * 3;
        x.fillRect(Math.random() * size, Math.random() * size, s, s);
      }
      for (let i = 0; i < 14; i++) {       // soft weathering patches
        const g = x.createRadialGradient(Math.random() * size, Math.random() * size, 0, Math.random() * size, Math.random() * size, size * (0.15 + Math.random() * 0.3));
        g.addColorStop(0, `rgba(40,28,18,${0.05 + Math.random() * 0.08})`); g.addColorStop(1, 'rgba(40,28,18,0)');
        x.fillStyle = g; x.fillRect(0, 0, size, size);
      }
      if (lines) {                          // carved panel lines
        x.strokeStyle = 'rgba(25,16,10,0.45)'; x.lineWidth = size / 140;
        x.strokeRect(size * 0.12, size * 0.1, size * 0.76, size * 0.8);
        x.strokeStyle = 'rgba(255,236,205,0.12)';
        x.strokeRect(size * 0.12 + 2, size * 0.1 + 2, size * 0.76, size * 0.8);
        x.strokeStyle = 'rgba(25,16,10,0.3)';
        x.beginPath(); x.arc(size / 2, size / 2, size * 0.22, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.arc(size / 2, size / 2, size * 0.12, 0, Math.PI * 2); x.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    }

    /* ---------- the hall ---------- */
    const BAY = 4.0, ROWS = 15, Z0 = 10.0;
    const XS = [-7.4, -3.2, 3.2, 7.4];
    const stoneTex = stoneTexture(512, '#a39b8e', true);
    const plainTex = stoneTexture(256, '#958c7e', false);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc4bcae, map: stoneTex, bumpMap: stoneTex, bumpScale: 1.2, roughness: 0.86, metalness: 0 });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x8f8170, map: plainTex, roughness: 0.92 });

    function part(geo, y, rotY) { if (rotY) geo.rotateY(rotY); geo.translate(0, y, 0); return geo; }
    const pieces = [
      part(new THREE.BoxGeometry(1.05, 0.3, 1.05), 0.15),
      part(new THREE.BoxGeometry(0.92, 0.16, 0.92), 0.38),
      part(new THREE.BoxGeometry(0.78, 0.95, 0.78), 0.935),
      part(new THREE.BoxGeometry(0.85, 0.08, 0.85), 1.45),
      part(new THREE.CylinderGeometry(0.3, 0.32, 1.1, 8), 2.04, Math.PI / 8),
      part(new THREE.BoxGeometry(0.74, 0.62, 0.74), 2.9),
      part(new THREE.CylinderGeometry(0.28, 0.3, 0.95, 8), 3.685, Math.PI / 8),
      part(new THREE.BoxGeometry(0.7, 0.42, 0.7), 4.37),
      part(new THREE.CylinderGeometry(0.24, 0.26, 0.28, 16), 4.72),
      part(new THREE.CylinderGeometry(0.37, 0.22, 0.27, 16), 4.995),
      part(new THREE.BoxGeometry(1.0, 0.1, 1.0), 5.18),
      part(new THREE.BoxGeometry(2.1, 0.32, 0.46), 5.39),
      part(new THREE.BoxGeometry(0.46, 0.32, 2.1), 5.39)
    ];
    [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].forEach(([dx, dz]) => {
      const d = new THREE.CylinderGeometry(0.13, 0.04, 0.24, 8); d.translate(dx, 5.11, dz); pieces.push(d);
    });
    const pillarGeo = BGU.mergeGeometries(pieces.map(g => g.toNonIndexed()));
    pillarGeo.computeVertexNormals();
    const pillars = new THREE.InstancedMesh(pillarGeo, stoneMat, XS.length * ROWS);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    let k = 0;
    for (const x of XS) for (let r = 0; r < ROWS; r++) {
      m4.makeTranslation(x, 0, Z0 - r * BAY);
      pillars.setMatrixAt(k, m4);
      col.setHSL(0.08, 0.06 + Math.random() * 0.06, 0.8 + Math.random() * 0.16);
      pillars.setColorAt(k++, col);
    }
    scene.add(pillars);

    const zEnd = Z0 - (ROWS - 1) * BAY, zFront = Z0 + 7, hallLen = zFront - (zEnd - 3), zMid = (zFront + zEnd - 3) / 2;
    XS.forEach(x => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, hallLen), beamMat);
      b.position.set(x, 5.76, zMid); scene.add(b);
    });
    const crossGeo = new THREE.BoxGeometry(15.7, 0.34, 0.62);
    const cross = new THREE.InstancedMesh(crossGeo, beamMat, ROWS);
    for (let r = 0; r < ROWS; r++) { m4.makeTranslation(0, 5.66, Z0 - r * BAY); cross.setMatrixAt(r, m4); }
    scene.add(cross);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, hallLen), new THREE.MeshStandardMaterial({ color: 0x3a332c, roughness: 1 }));
    ceil.position.set(0, 6.12, zMid); scene.add(ceil);
    [-10.6, 10.6].forEach(x => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.4, hallLen), new THREE.MeshStandardMaterial({ color: 0x4a4036, map: plainTex, roughness: 1 }));
      w.position.set(x, 3.0, zMid); scene.add(w);
    });
    // the end lintel and the steps down to the sea
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(22, 0.9, 1.0), beamMat);
    lintel.position.set(0, 5.9, zEnd - 2.6); scene.add(lintel);
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x6b5d4d, map: plainTex, roughness: 0.9 }));
      st.position.set(0, -0.15 - s * 0.3, zEnd - 4.2 - s * 1.4); scene.add(st);
    }

    /* ---------- polished granite floor (mirror + stone veil on desktop) ---------- */
    const floorLen = hallLen;
    const floorTex = (function () {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const x = c.getContext('2d');
      x.fillStyle = '#1e1b19'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? '210,190,160' : '0,0,0'},${Math.random() * 0.1})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5); }
      x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 3; x.strokeRect(0, 0, 512, 512);
      x.strokeStyle = 'rgba(230,205,160,0.10)'; x.lineWidth = 1; x.strokeRect(3, 3, 506, 506);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(22 / 2.0, floorLen / 2.0); t.anisotropy = 8; return t;
    })();
    let mirror = null;
    if (!mobile) {
      mirror = new Reflector(new THREE.PlaneGeometry(22, floorLen), {
        textureWidth: Math.round(window.innerWidth * 0.6), textureHeight: Math.round(window.innerHeight * 0.6), color: 0x77726b, clipBias: 0.003
      });
      mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, -0.002, zMid);
      scene.add(mirror);
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, floorLen), new THREE.MeshStandardMaterial({
      map: floorTex, roughness: mobile ? 0.32 : 0.5, metalness: 0, envMap: mobile ? envTex : null, envMapIntensity: 0.25,
      transparent: !mobile, opacity: mobile ? 1 : 0.64
    }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, zMid);
    scene.add(floor);

    /* ---------- sky and sea ---------- */
    const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: SUN }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uSun; uniform float uTime;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 zenith = vec3(0.018,0.028,0.08);
          vec3 mid    = vec3(0.06,0.095,0.24);
          vec3 low    = vec3(0.30,0.22,0.33);
          vec3 col = mix(mid, zenith, smoothstep(0.02, 0.55, h));
          col = mix(low, col, smoothstep(-0.02, 0.16, h));
          float s = max(dot(d, uSun), 0.0);
          col += vec3(1.0,0.42,0.16) * pow(s, 14.0) * 0.6 * (1.0 - smoothstep(0.0, 0.22, h));
          col += vec3(1.0,0.66,0.36) * pow(s, 260.0) * 0.9;
          vec2 g = floor(d.xz / (d.y + 0.35) * 220.0);
          float st = step(0.9965, hash(g)) * smoothstep(0.12, 0.5, h);
          col += vec3(0.9,0.92,1.0) * st * (0.55 + 0.45 * sin(uTime * 2.0 + hash(g) * 40.0));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    scene.add(sky);

    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 900, 1, 1), new THREE.ShaderMaterial({
      fog: false,
      uniforms: { uSun: { value: SUN }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `
        varying vec3 vW; uniform vec3 uSun; uniform float uTime;
        float n(vec2 p){ return sin(p.x)*sin(p.y); }
        void main(){
          vec3 v = normalize(vW - cameraPosition);
          vec2 p = vW.xz;
          float w = n(p*0.35 + vec2(uTime*0.35, uTime*0.2)) * 0.5 + n(p*0.9 + vec2(-uTime*0.5, uTime*0.4)) * 0.3 + n(p*2.3 + vec2(uTime*0.9, -uTime*0.7)) * 0.2;
          vec3 nrm = normalize(vec3(w * 0.09, 1.0, w * 0.06));
          vec3 r = reflect(v, nrm);
          float fres = pow(1.0 - max(dot(-v, nrm), 0.0), 4.0);
          vec3 deep = vec3(0.012,0.024,0.06);
          vec3 skyc = mix(vec3(0.24,0.19,0.3), vec3(0.05,0.08,0.2), smoothstep(0.0, 0.3, r.y));
          vec3 col = mix(deep, skyc, 0.25 + 0.75 * fres);
          float s = max(dot(r, uSun), 0.0);
          col += vec3(1.0,0.58,0.28) * (pow(s, 140.0) * 1.8 + pow(s, 16.0) * 0.12);
          float dist = length(vW.xz - cameraPosition.xz);
          col = mix(col, vec3(0.26,0.2,0.3), smoothstep(150.0, 520.0, dist) * 0.6);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -1.15, zEnd - 460);
    scene.add(sea);

    /* ---------- the ship on the horizon (the NAAVAI mark, in silhouette) ---------- */
    const ship = new THREE.Group();
    const shipMat = new THREE.MeshBasicMaterial({ color: 0x151a2b, fog: false });
    const hull = new THREE.Shape();
    hull.moveTo(-43, 6.5); hull.bezierCurveTo(-33, -17.5, 33, -17.5, 43, 6.5); hull.bezierCurveTo(29, -6.5, -29, -6.5, -43, 6.5);
    const sail = new THREE.Shape();
    sail.moveTo(-25, 43.4); sail.quadraticCurveTo(0, 47.2, 25, 43.4); sail.quadraticCurveTo(29.6, 26, 25.6, 7);
    sail.quadraticCurveTo(0, 13.4, -25.6, 7); sail.quadraticCurveTo(-29.6, 26, -25, 43.4);
    [[0, 40.4], [-6, 34.4], [6, 34.4], [-12, 28.4], [0, 28.4], [12, 28.4], [-6, 22.4], [6, 22.4], [0, 16.4]].forEach(([cx, cy]) => {
      const hole = new THREE.Path(); hole.absarc(cx, cy, 2.35, 0, Math.PI * 2, true); sail.holes.push(hole);
    });
    const shipGeo = new THREE.ShapeGeometry([hull, sail], 24);
    const shipMesh = new THREE.Mesh(shipGeo, shipMat);
    const mast = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 58), shipMat); mast.position.set(0, 28, -0.01);
    ship.add(shipMesh, mast);
    ship.scale.setScalar(0.105);
    ship.position.set(7.5, -1.05, zEnd - 150);
    scene.add(ship);

    /* ---------- glow sprites ---------- */
    function glowTexture(inner, outer) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, inner); g.addColorStop(0.25, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    const flameTex = glowTexture('rgba(255,250,225,1)', 'rgba(255,170,70,0.55)');
    const haloTex = glowTexture('rgba(255,180,90,0.55)', 'rgba(255,140,60,0.16)');
    const shipLamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffc27a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    shipLamp.scale.set(0.9, 0.9, 1); shipLamp.position.set(ship.position.x, ship.position.y + 6.6, ship.position.z + 0.2);
    scene.add(shipLamp);

    /* ---------- brass lamps along the aisle ---------- */
    const Models = window.NaavaiModels ? window.NaavaiModels(THREE) : null;
    const flames = [], lights = [];
    const lampZ = [];
    for (let r = 2; r < ROWS - 1; r += 2) lampZ.push(Z0 - r * BAY - BAY / 2);
    const maxLights = mobile ? 4 : 8;
    if (Models) {
      const proto = Models.lamp('brass', { segments: mobile ? 24 : 40, divisions: mobile ? 90 : 140 });
      proto.traverse(o => { if (o.material) { o.material.envMap = envTex; o.material.envMapIntensity = 0.55; } });
      const S = 1.55;
      lampZ.forEach((z, i) => {
        [-1, 1].forEach(side => {
          const l = proto.clone();
          l.scale.setScalar(S);
          l.position.set(side * 2.15, 0, z);
          scene.add(l);
          proto.userData.tips.forEach(tp => {
            const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
            f.position.set(l.position.x + tp.x * S, tp.y * S + 0.07, l.position.z + tp.z * S);
            f.scale.set(0.11, 0.2, 1);
            f.userData.seed = Math.random() * 100;
            scene.add(f); flames.push(f);
          });
          const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffb066, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.65 }));
          halo.position.set(l.position.x, 1.32, l.position.z); halo.scale.set(1.9, 1.9, 1);
          halo.userData.seed = Math.random() * 100; halo.userData.halo = true;
          scene.add(halo); flames.push(halo);
          if (lights.length < maxLights) {
            const pl = new THREE.PointLight(0xff9f4a, 9, 0, 1.75);
            pl.position.set(l.position.x, 1.45, l.position.z);
            pl.userData.seed = Math.random() * 100;
            scene.add(pl); lights.push(pl);
          }
        });
      });
    }

    /* ---------- ambient light ---------- */
    scene.add(new THREE.HemisphereLight(0x6479b4, 0x15151d, 0.75));
    const fill = new THREE.DirectionalLight(0x7f92c8, 0.5); fill.position.set(3, 5, 24); fill.target.position.set(0, 2, -20); scene.add(fill, fill.target);
    const moon = new THREE.DirectionalLight(0x9db2e6, 0.9);
    moon.position.set(-8, 14, zEnd - 60); moon.target.position.set(0, 0, 4); scene.add(moon, moon.target);

    /* ---------- floating dust motes ---------- */
    const N = mobile ? 320 : 900;
    const pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 13; pos[i * 3 + 1] = 0.2 + Math.random() * 5.2; pos[i * 3 + 2] = zFront - Math.random() * hallLen;
      seed[i] = Math.random();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dustGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float seed; uniform float uTime; uniform float uPx; varying float vA;
        void main(){ vec3 p = position; p.x += sin(uTime*0.13 + seed*40.0)*0.35; p.y += sin(uTime*0.09 + seed*90.0)*0.25; p.z += cos(uTime*0.11 + seed*70.0)*0.3;
          vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = min((1.6 + seed*2.6) * uPx * (9.0 / -mv.z), 5.0 * uPx);
          vA = (0.25 + 0.75*seed) * smoothstep(40.0, 4.0, -mv.z) * (0.55 + 0.45*sin(uTime*0.8 + seed*60.0)); }`,
      fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard; gl_FragColor = vec4(1.0,0.78,0.5, vA * smoothstep(0.5, 0.0, d) * 0.9); }`
    }));
    scene.add(dust);

    /* ---------- camera, motion, resize ---------- */
    const camBase = { x: 0.2, y: 1.7, z: 9.6 };
    const look = new THREE.Vector3(0, 2.35, -70);
    let W = 0, H = 0;
    function resize() {
      const r = hero.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.fov = camera.aspect < 0.8 ? 66 : (camera.aspect < 1.25 ? 58 : 50);
      camera.filmOffset = camera.aspect > 1.25 ? -5.2 : 0;   // lens shift: the vanishing point sits right of the headline
      camera.updateProjectionMatrix();
      if (mirror) mirror.getRenderTarget().setSize(Math.round(W * renderer.getPixelRatio() * 0.6), Math.round(H * renderer.getPixelRatio() * 0.6));
    }
    resize();
    window.addEventListener('resize', resize);

    let mx = 0, my = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', e => { tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5); }, { passive: true });

    let visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);

    const clock = new THREE.Clock();
    const t0 = performance.now();
    let shown = false, manualT = null;
    function frame() {
      const t = manualT != null ? manualT : clock.getElapsedTime();
      const intro = reduce ? 1 : Math.min(1, (manualT != null ? manualT * 1000 : performance.now() - t0) / 2600);
      const ease = 1 - Math.pow(1 - intro, 3);
      renderer.toneMappingExposure = 0.08 + 1.07 * ease;
      const heroH = hero.offsetHeight || window.innerHeight;
      const p = Math.min(1, Math.max(0, (window.scrollY || 0) / heroH));
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      const z = camBase.z + (1 - ease) * 4.2 - p * 17 + (reduce ? 0 : Math.sin(t * 0.12) * 0.25);
      camera.position.set(camBase.x + mx * 0.6, camBase.y + p * 0.35 - my * 0.25, z);
      camera.lookAt(look.x + mx * 7, look.y - my * 3, look.z);
      // flames flicker
      for (const f of flames) {
        const s = f.userData.seed, fl = 0.82 + 0.18 * Math.sin(t * 9.0 + s) * Math.sin(t * 5.3 + s * 2.1);
        if (f.userData.halo) f.material.opacity = 0.5 + 0.18 * fl; else f.scale.set(0.11 * fl, 0.2 * (0.9 + 0.2 * fl), 1);
      }
      for (const l of lights) l.intensity = 8.4 + 1.6 * Math.sin(t * 7.0 + l.userData.seed);
      ship.position.y = -1.05 + Math.sin(t * 0.6) * 0.05; ship.rotation.z = Math.sin(t * 0.45) * 0.03;
      ship.position.x = 7.5 - t * 0.04;
      shipLamp.position.set(ship.position.x, ship.position.y + 6.3, ship.position.z + 0.3);
      sky.material.uniforms.uTime.value = t; sea.material.uniforms.uTime.value = t; dust.material.uniforms.uTime.value = t;
      renderer.render(scene, camera);
      if (!shown) { shown = true; root.classList.add('hall-ready'); }
    }
    function loop() {
      if (manualT == null && visible && !document.hidden) frame();
      if (!reduce) requestAnimationFrame(loop);
    }
    if (reduce) { frame(); window.addEventListener('resize', frame); }
    else requestAnimationFrame(loop);
    // at(t): render the hall at a fixed time (frame-exact recordings and tests); the live loop then stays paused
    window.__naavaiHall = { renderer, scene, camera, frame, at(sec, px, py) { manualT = sec; if (px != null) { tx = mx = px; ty = my = py; } frame(); } };
  }
})();
