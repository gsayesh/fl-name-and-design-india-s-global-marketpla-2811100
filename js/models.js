/* NAAVAI — procedural product models (shared by the hero hall, the 3D viewer and the product studio).
   Every object is built from turned (lathe) profiles, the way the real pieces are spun or cast.
   Usage: const M = NaavaiModels(THREE, { RoundedBoxGeometry }); const lamp = M.build('lamp', 'brass'); */
(function () {
  'use strict';

  window.NaavaiModels = function (THREE, extra) {
    extra = extra || {};
    const V2 = THREE.Vector2;

    const FINISHES = {
      brass:  { label: 'Polished brass', color: 0xd9a54a, roughness: 0.24, metalness: 1 },
      copper: { label: 'Hand-raised copper', color: 0xd0794e, roughness: 0.28, metalness: 1 },
      bronze: { label: 'Antique bronze', color: 0x8f6a3a, roughness: 0.42, metalness: 1 },
      silver: { label: 'Silver plate', color: 0xdcdad4, roughness: 0.18, metalness: 1 },
      bell:   { label: 'Bell metal', color: 0xcfae77, roughness: 0.3, metalness: 1 },
      gold:   { label: '22k gold plate', color: 0xf0bf55, roughness: 0.16, metalness: 1 }
    };

    function metal(name) {
      const f = FINISHES[name] || FINISHES.brass;
      return new THREE.MeshPhysicalMaterial({
        color: f.color, metalness: f.metalness, roughness: f.roughness,
        clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 1.15
      });
    }

    // smooth profile from control points; duplicate a point to keep an edge crisp
    function profile(points, divisions) {
      const curve = new THREE.SplineCurve(points.map(p => new V2(p[0], p[1])));
      return curve.getPoints(divisions || 160).map(p => new V2(Math.max(0, p.x), p.y));
    }

    function lathe(points, mat, segs, div) {
      const g = new THREE.LatheGeometry(profile(points, div), segs || 72);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true;
      return m;
    }

    function canvasTex(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    }

    /* ---------- Kuthuvilakku: the five-wick standing lamp ---------- */
    const LAMP_PROFILE = [
      [0, 0], [0.30, 0], [0.305, 0.008], [0.298, 0.02], [0.272, 0.03], [0.25, 0.042], [0.215, 0.062], [0.17, 0.08],
      [0.12, 0.095], [0.085, 0.106], [0.074, 0.114], [0.08, 0.124], [0.07, 0.134], [0.046, 0.142], [0.034, 0.152],
      [0.03, 0.2], [0.044, 0.216], [0.053, 0.23], [0.044, 0.245], [0.03, 0.258], [0.026, 0.33], [0.036, 0.345],
      [0.056, 0.37], [0.064, 0.395], [0.056, 0.42], [0.036, 0.44], [0.026, 0.456], [0.024, 0.56], [0.04, 0.574],
      [0.047, 0.59], [0.04, 0.605], [0.024, 0.618], [0.022, 0.7], [0.034, 0.712], [0.075, 0.726], [0.122, 0.746],
      [0.16, 0.77], [0.174, 0.786], [0.178, 0.793], [0.168, 0.797], [0.148, 0.786], [0.1, 0.772], [0.05, 0.764],
      [0.022, 0.764], [0.02, 0.8], [0.02, 0.878], [0.04, 0.887], [0.045, 0.896], [0.026, 0.905], [0.03, 0.92],
      [0.043, 0.945], [0.041, 0.968], [0.029, 0.99], [0.013, 1.01], [0.004, 1.024], [0, 1.03]
    ];
    function lamp(finish, opts) {
      opts = opts || {};
      const mat = metal(finish || 'brass');
      const g = new THREE.Group();
      g.add(lathe(LAMP_PROFILE, mat, opts.segments || 64, opts.divisions || 220));
      const spoutGeo = new THREE.SphereGeometry(0.022, 16, 10);
      spoutGeo.scale(2.3, 0.42, 1);
      const tips = [];
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 + Math.PI / 10;
        const s = new THREE.Mesh(spoutGeo, mat);
        s.position.set(Math.cos(a) * 0.182, 0.792, Math.sin(a) * 0.182);
        s.rotation.y = -a;
        g.add(s);
        tips.push(new THREE.Vector3(Math.cos(a) * 0.222, 0.808, Math.sin(a) * 0.222));
      }
      g.userData.tips = tips;
      g.userData.height = 1.03;
      return g;
    }

    /* ---------- Urli: wide bell-metal bowl for floating flowers ---------- */
    const URLI_PROFILE = [
      [0, 0.03], [0.1, 0.032], [0.12, 0.006], [0.126, 0], [0.13, 0.012], [0.2, 0.035], [0.26, 0.065], [0.3, 0.1],
      [0.322, 0.13], [0.338, 0.15], [0.362, 0.156], [0.368, 0.163], [0.356, 0.169], [0.328, 0.163], [0.31, 0.15],
      [0.28, 0.116], [0.24, 0.082], [0.18, 0.052], [0.1, 0.04], [0, 0.038]
    ];
    function urli(finish) {
      const mat = metal(finish || 'bell');
      const g = new THREE.Group();
      g.add(lathe(URLI_PROFILE, mat, 96, 200));
      const hg = new THREE.TorusGeometry(0.05, 0.011, 12, 32, Math.PI);
      [-1, 1].forEach(sx => {
        const h = new THREE.Mesh(hg, mat);
        h.position.set(sx * 0.352, 0.15, 0);
        h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        g.add(h);
      });
      // a few floating marigold-coloured petals in water would be styling; keep the object clean
      g.userData.height = 0.2;
      return g;
    }

    /* ---------- Kindi: spouted vessel ---------- */
    const KINDI_PROFILE = [
      [0, 0.004], [0.068, 0.004], [0.074, 0.0], [0.078, 0.012], [0.07, 0.024], [0.078, 0.034], [0.11, 0.062],
      [0.148, 0.11], [0.164, 0.16], [0.156, 0.208], [0.124, 0.248], [0.08, 0.274], [0.054, 0.29], [0.046, 0.33],
      [0.048, 0.366], [0.06, 0.388], [0.084, 0.403], [0.092, 0.41], [0.084, 0.415], [0.06, 0.402], [0.042, 0.39], [0, 0.386]
    ];
    function kindi(finish) {
      const mat = metal(finish || 'copper');
      const g = new THREE.Group();
      g.add(lathe(KINDI_PROFILE, mat, 72, 200));
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, 0.15, 0), new THREE.Vector3(0.19, 0.19, 0), new THREE.Vector3(0.245, 0.25, 0), new THREE.Vector3(0.285, 0.31, 0)
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.019, 14, false), mat);
      g.add(tube);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.005, 8, 20), mat);
      lip.position.set(0.285, 0.31, 0);
      lip.lookAt(0.285 + 0.6, 0.31 + 0.8, 0);
      g.add(lip);
      g.userData.height = 0.415;
      return g;
    }

    /* ---------- Temple bell (mani) ---------- */
    const BELL_PROFILE = [
      [0, 0.296], [0.04, 0.29], [0.08, 0.27], [0.104, 0.236], [0.112, 0.19], [0.12, 0.13], [0.138, 0.07], [0.158, 0.02],
      [0.164, 0.006], [0.172, 0], [0.18, 0.006], [0.176, 0.024], [0.156, 0.08], [0.137, 0.14], [0.128, 0.2], [0.12, 0.248],
      [0.1, 0.286], [0.07, 0.31], [0.034, 0.322], [0, 0.325]
    ];
    const BELL_TOP = [
      [0, 0.32], [0.03, 0.322], [0.034, 0.332], [0.02, 0.342], [0.016, 0.38], [0.03, 0.392], [0.036, 0.405], [0.026, 0.42],
      [0.014, 0.43], [0.018, 0.45], [0.03, 0.468], [0.032, 0.486], [0.02, 0.506], [0.006, 0.52], [0, 0.524]
    ];
    function bell(finish) {
      const mat = metal(finish || 'bell');
      const g = new THREE.Group();
      g.add(lathe(BELL_PROFILE, mat, 72, 180));
      g.add(lathe(BELL_TOP, mat, 48, 120));
      const clap = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), mat);
      clap.position.y = 0.035;
      g.add(clap);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 10), mat);
      rod.position.y = 0.16;
      g.add(rod);
      g.userData.height = 0.524;
      return g;
    }

    /* ---------- Terracotta kudam with painted bands ---------- */
    const KUDAM_PROFILE = [
      [0, 0], [0.06, 0], [0.1, 0.01], [0.15, 0.04], [0.19, 0.09], [0.206, 0.15], [0.196, 0.21], [0.162, 0.26],
      [0.112, 0.295], [0.086, 0.31], [0.08, 0.33], [0.09, 0.346], [0.112, 0.356], [0.114, 0.364], [0.1, 0.367],
      [0.08, 0.357], [0.06, 0.35], [0, 0.348]
    ];
    function kudam() {
      const tex = canvasTex(1024, 512, (x, w, h) => {
        const grd = x.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, '#7d3a22'); grd.addColorStop(0.45, '#a9532f'); grd.addColorStop(1, '#b9643a');
        x.fillStyle = grd; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) { // clay grain
          x.fillStyle = `rgba(${60 + Math.random() * 60},${25 + Math.random() * 25},15,${Math.random() * 0.12})`;
          x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
        }
        // painted bands (texture v runs bottom->top of the profile; canvas y is flipped)
        x.strokeStyle = 'rgba(244,232,212,0.92)'; x.fillStyle = 'rgba(244,232,212,0.92)';
        const yb = h * 0.34;                    // shoulder band
        x.lineWidth = 3; x.beginPath(); x.moveTo(0, yb - 26); x.lineTo(w, yb - 26); x.stroke();
        x.beginPath(); x.moveTo(0, yb + 26); x.lineTo(w, yb + 26); x.stroke();
        for (let i = 0; i < 24; i++) {          // kolam loops between dots
          const cx = (i + 0.5) * w / 24;
          x.beginPath(); x.arc(cx, yb, 4.5, 0, Math.PI * 2); x.fill();
          x.lineWidth = 2.4; x.beginPath();
          x.ellipse(cx + w / 48, yb, w / 48 - 4, 15, 0, 0, Math.PI * 2); x.stroke();
        }
        x.lineWidth = 2; x.beginPath(); x.moveTo(0, h * 0.5); x.lineTo(w, h * 0.5); x.stroke();
        for (let i = 0; i < 48; i++) { const cx = (i + 0.5) * w / 48; x.beginPath(); x.arc(cx, h * 0.53, 2.6, 0, Math.PI * 2); x.fill(); }
      });
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 });
      const g = new THREE.Group();
      g.add(lathe(KUDAM_PROFILE, mat, 72, 180));
      g.userData.height = 0.367;
      return g;
    }

    /* ---------- Davara-tumbler coffee set ---------- */
    function coffeeSet(finish) {
      const mat = metal(finish || 'brass');
      const g = new THREE.Group();
      const davara = lathe([[0, 0.006], [0.1, 0.006], [0.104, 0], [0.108, 0.01], [0.112, 0.042], [0.118, 0.07], [0.126, 0.076],
        [0.121, 0.081], [0.11, 0.074], [0.103, 0.04], [0.098, 0.014], [0, 0.012]], mat, 72, 140);
      const tumbler = lathe([[0, 0.006], [0.044, 0.006], [0.047, 0], [0.05, 0.012], [0.056, 0.1], [0.059, 0.146], [0.064, 0.152],
        [0.059, 0.156], [0.053, 0.146], [0.046, 0.016], [0, 0.012]], mat, 64, 140);
      tumbler.position.set(0.02, 0.012, -0.01);
      g.add(davara, tumbler);
      g.userData.height = 0.17;
      return g;
    }

    /* ---------- Lacquered bambaram (spinning top) ---------- */
    function top() {
      const tex = canvasTex(64, 1024, (x, w, h) => {
        const bands = ['#1e1b18', '#c8361f', '#e7b23a', '#c8361f', '#1f6f4a', '#e7b23a', '#c8361f', '#1e1b18', '#e7b23a', '#c8361f', '#1f6f4a', '#c8361f'];
        const stops = [0, 0.12, 0.2, 0.3, 0.42, 0.47, 0.58, 0.7, 0.73, 0.8, 0.9, 0.95, 1];
        for (let i = 0; i < bands.length; i++) { x.fillStyle = bands[i]; x.fillRect(0, h - stops[i + 1] * h, w, (stops[i + 1] - stops[i]) * h + 1); }
      });
      const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
      const g = new THREE.Group();
      g.add(lathe([[0, 0], [0.01, 0.012], [0.04, 0.045], [0.08, 0.08], [0.112, 0.106], [0.124, 0.126], [0.116, 0.146],
        [0.075, 0.164], [0.03, 0.174], [0.024, 0.19], [0.024, 0.226], [0.016, 0.236], [0, 0.238]], mat, 64, 160));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.024, 12), metal('silver'));
      tip.rotation.x = Math.PI; tip.position.y = -0.006;
      g.add(tip);
      g.rotation.z = 0.12;
      g.userData.height = 0.238;
      return g;
    }

    /* ---------- Kemp-stone temple bangles ---------- */
    function bangles() {
      const gold = metal('gold');
      const kemp = new THREE.MeshPhysicalMaterial({ color: 0x9d0d22, roughness: 0.08, metalness: 0, clearcoat: 1, transmission: 0, sheen: 0 });
      const pearl = new THREE.MeshPhysicalMaterial({ color: 0xf3ece0, roughness: 0.25, clearcoat: 1 });
      const g = new THREE.Group();
      const R = 0.13;
      for (let b = 0; b < 3; b++) {
        const ring = new THREE.Group();
        const base = new THREE.Mesh(new THREE.TorusGeometry(R, 0.014, 20, 128), gold);
        ring.add(base);
        [-1, 1].forEach(s => { const bead = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0042, 10, 128), gold); bead.position.z = s * 0.0135; ring.add(bead); });
        const n = 26;
        const sg = new THREE.SphereGeometry(0.0092, 18, 12);
        const pg = new THREE.SphereGeometry(0.0046, 12, 8);
        const stones = new THREE.InstancedMesh(sg, b === 1 ? pearl : kemp, n);
        const pearls = new THREE.InstancedMesh(pg, b === 1 ? kemp : pearl, n);
        const m4 = new THREE.Matrix4();
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2;
          m4.makeTranslation(Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), 0); stones.setMatrixAt(i, m4);
          const a2 = (i + 0.5) / n * Math.PI * 2;
          m4.makeTranslation(Math.cos(a2) * (R + 0.013), Math.sin(a2) * (R + 0.013), 0); pearls.setMatrixAt(i, m4);
        }
        ring.add(stones, pearls);
        ring.rotation.x = Math.PI / 2 - 0.08;
        ring.position.y = 0.02 + b * 0.034;
        ring.position.x = (b - 1) * 0.03;
        ring.rotation.z = b * 0.4;
        g.add(ring);
      }
      g.userData.height = 0.12;
      return g;
    }

    /* ---------- Folded silk with zari border ---------- */
    function silk() {
      const RB = extra.RoundedBoxGeometry;
      const palette = [['#c98b1f', '#7d1630'], ['#16496b', '#e0b458'], ['#8e1f2c', '#e0b458']];
      const g = new THREE.Group();
      palette.forEach((p, i) => {
        const tex = canvasTex(1024, 512, (x, w, h) => {
          x.fillStyle = p[0]; x.fillRect(0, 0, w, h);
          for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; x.fillRect(0, Math.random() * h, w, 1); }
          // body butta motifs
          x.fillStyle = 'rgba(232,190,104,0.55)';
          for (let yy = 40; yy < h * 0.66; yy += 54) for (let xx = (yy / 54 % 2) * 30 + 20; xx < w; xx += 60) {
            x.beginPath(); x.arc(xx, yy, 4, 0, Math.PI * 2); x.fill();
          }
          // zari border with temple (gopuram) triangles
          const by = h * 0.7;
          x.fillStyle = p[1]; x.fillRect(0, by, w, h - by);
          x.fillStyle = p[0];
          for (let xx = 0; xx < w; xx += 32) { x.beginPath(); x.moveTo(xx, by); x.lineTo(xx + 16, by + 26); x.lineTo(xx + 32, by); x.fill(); }
          x.fillRect(0, by + 52, w, 6); x.fillRect(0, by + 100, w, 3);
          x.fillStyle = 'rgba(255,240,200,0.35)';
          for (let k = 0; k < 400; k++) x.fillRect(Math.random() * w, by + Math.random() * (h - by), 2, 1);
        });
        const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.55, sheen: 1, sheenRoughness: 0.32, sheenColor: new THREE.Color(0xffe2a8) });
        const geo = RB ? new RB(0.56, 0.046, 0.38, 5, 0.022) : new THREE.BoxGeometry(0.56, 0.046, 0.38);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(i * 0.03 - 0.03, 0.023 + i * 0.047, i * -0.024);
        m.rotation.y = (i - 1) * 0.07;
        g.add(m);
      });
      g.userData.height = 0.2;
      return g;
    }

    const BUILDERS = { lamp, urli, kindi, bell, kudam, coffee: coffeeSet, top, bangles, silk };

    function build(name, finish, opts) {
      const fn = BUILDERS[name];
      if (!fn) throw new Error('unknown model ' + name);
      return fn(finish, opts);
    }

    function shadowTexture() {
      return canvasTex(256, 256, (x, w, h) => {
        const r = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        r.addColorStop(0, 'rgba(30,20,10,0.55)'); r.addColorStop(0.45, 'rgba(30,20,10,0.22)'); r.addColorStop(1, 'rgba(30,20,10,0)');
        x.fillStyle = r; x.fillRect(0, 0, w, h);
      });
    }

    return { FINISHES, metal, build, lamp, shadowTexture, canvasTex, names: Object.keys(BUILDERS) };
  };
})();
