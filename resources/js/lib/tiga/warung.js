/* eslint-disable */
// Warung Takar (DESIGN.md §6.1): kios malam dilihat lurus dari depan untuk layar login.
// Rolling door = takaran form, maskot agen menjaga di balik etalase. Modul terpisah dari mesin.js
// supaya login tidak ikut memuat pulau dan meja packing. Digambar hanya saat ada yang bergerak.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LOGO_T, SLOGAN } from '@/lib/logo';

const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

// Ukuran kios (meter kira-kira): bukaan dari meja etalase (1,25) sampai kusen atas (4,25).
const BX = 2.9, BAWAH = 1.25, ATAS = 4.25, TINGGI = ATAS - BAWAH;

/**
 * @param {object} o
 * @param {HTMLElement} o.panggung  wadah kanvas (seluruh panggung gelap)
 * @param {HTMLElement} o.pusat     area tempat kios diletakkan (kolom kiri)
 * @param {HTMLElement} o.gelembung pembungkus gelembung ucapan, ditaruh di samping kios
 * @param {boolean} o.hemat         perangkat lemah: rasio piksel 1, tanpa antialias
 * @param {boolean} o.gerakKurang   prefers-reduced-motion: tanpa parallax, intro, dan kamera maju
 */
export function buatWarung({ panggung, pusat, gelembung, hemat = false, gerakKurang = false }) {
    const cv = document.createElement('canvas');
    cv.className = 'msk-cv';
    cv.setAttribute('aria-hidden', 'true');
    let R;
    try {
        R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) {
        return null;
    }
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, hemat ? 1 : 1.5));
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.toneMapping = THREE.NeutralToneMapping;
    R.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(28, 1, 0.5, 160);
    const sampah = [];
    const instan = [];
    const simpan = (x) => (sampah.push(x), x);
    const mat = (c, o = {}) => simpan(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o }));
    const dasar = (c, o = {}) => simpan(new THREE.MeshBasicMaterial({ color: c, ...o }));
    const KOTAK = simpan(new THREE.BoxGeometry(1, 1, 1));
    const kotak = (m, w, h, d, x, y, z, induk = scene) => {
        const o = new THREE.Mesh(KOTAK, m);
        o.scale.set(w, h, d);
        o.position.set(x, y, z);
        induk.add(o);
        return o;
    };
    const kanvas = (w, h, gambar) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        gambar(c.getContext('2d'), w, h);
        const t = simpan(new THREE.CanvasTexture(c));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
    };
    const bulat = (dalam, luar = 'rgba(0,0,0,0)') =>
        kanvas(128, 128, (g, w, h) => {
            const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
            r.addColorStop(0, dalam);
            r.addColorStop(1, luar);
            g.fillStyle = r;
            g.fillRect(0, 0, w, h);
        });
    const lantai = (tex, w, d, x, z, opacity, aditif = false) => {
        const m = dasar(0xffffff, { map: tex, transparent: true, opacity, depthWrite: false, blending: aditif ? THREE.AdditiveBlending : THREE.NormalBlending });
        const o = new THREE.Mesh(simpan(new THREE.PlaneGeometry(w, d)), m);
        o.rotation.x = -Math.PI / 2;
        o.position.set(x, 0.012, z);
        scene.add(o);
        return o;
    };

    /* ── cahaya: malam kebiruan, lampu dalam kios putih dingin, lampu jalan ── */
    const langit = new THREE.HemisphereLight(0x9fb0e0, 0x161927, 0.62);
    scene.add(langit);
    const bulan = new THREE.DirectionalLight(0xd4dcff, 0.75);
    bulan.position.set(-6, 10, 12);
    scene.add(bulan);
    const lampuDalam = new THREE.PointLight(0xf1f4ff, 2, 11, 1.4);
    lampuDalam.position.set(0, 3.7, -0.7);
    scene.add(lampuDalam);
    const lampuJalan = new THREE.PointLight(0xdfe6ff, 9, 8, 1.6);
    lampuJalan.position.set(-4.3, 4.6, 3.4);
    scene.add(lampuJalan);

    /* ── jalan dan trotoar ── */
    const aspal = mat(0x12141c, { roughness: 0.95 });
    kotak(aspal, 60, 0.2, 30, 0, -0.32, 18);
    kotak(mat(0x3b4052, { roughness: 0.95 }), 40, 0.32, 5.2, 0, -0.16, 1.4);
    kotak(mat(0x5a6072), 40, 0.34, 0.22, 0, -0.15, 4.05);
    const deret = (m, daftar) => {
        const o = new THREE.InstancedMesh(KOTAK, m, daftar.length), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Qn = new THREE.Quaternion();
        daftar.forEach(([x, y, z, w, h, d], i) => o.setMatrixAt(i, M.compose(P.set(x, y, z), Qn, S.set(w, h, d))));
        scene.add(o);
        instan.push(o);
        return o;
    };
    const nat = [], marka = [];
    for (let x = -18; x <= 18; x += 1.6) nat.push([x, 0.005, 1.4, 0.03, 0.01, 5]);
    for (let x = -24; x <= 24; x += 3.2) marka.push([x, -0.21, 8.5, 1.4, 0.01, 0.14]);
    deret(mat(0x333847), nat);
    deret(mat(0x2c3142), marka);

    /* ── bangunan: dinding terang, kusen tinta ── */
    const dinding = mat(0xdfe2e9);
    const tinta = mat(0x1d1f26, { roughness: 0.6 });
    // bangunan tetangga: siluet gelap dengan beberapa jendela redup, supaya terasa jalan di malam hari
    const siluet = mat(0x1c2033, { roughness: 0.95 });
    const jendelaMati = mat(0x262b42, { roughness: 0.6 });
    const jendelaNyala = dasar(0x3b4c8c);
    const jendela = [[], []];
    [
        [-9.2, 7.6, 6.2, -1.2], [8.6, 6.6, 5.4, -1.0], [-15.5, 9.5, 6.6, -2.2], [14.6, 8.6, 6.4, -2.0], [0, 11, 9, -3.6],
    ].forEach(([x, h, w, z], b) => {
        kotak(siluet, w, h, 2, x, h / 2, z - 1);
        for (let r = 0; r < Math.floor((h - 1.5) / 1.6); r++)
            for (let c = 0; c < Math.floor(w / 1.5); c++)
                jendela[(r * 7 + c * 3 + b * 5) % 11 === 0 ? 1 : 0].push([x - w / 2 + 0.75 + c * 1.5 + (w % 1.5) / 2, 1.6 + r * 1.6, z + 0.02]);
    });
    const banyakJendela = jendela.map((L, i) => {
        const m = new THREE.InstancedMesh(KOTAK, i ? jendelaNyala : jendelaMati, L.length);
        const M = new THREE.Matrix4(), S = new THREE.Vector3(0.5, 0.7, 0.04), Qn = new THREE.Quaternion(), P = new THREE.Vector3();
        L.forEach(([x, y, z], k) => m.setMatrixAt(k, M.compose(P.set(x, y, z), Qn, S)));
        scene.add(m);
        return m;
    });
    kotak(dinding, 1.15, ATAS, 0.7, -BX - 0.575, ATAS / 2, 0);
    kotak(dinding, 1.15, ATAS, 0.7, BX + 0.575, ATAS / 2, 0);
    kotak(dinding, 8.1, 2.05, 0.7, 0, ATAS + 1.025, 0);
    kotak(tinta, 8.3, 0.14, 0.8, 0, 6.35, 0);
    // tiang kusen tinta di kiri kanan bukaan
    kotak(tinta, 0.12, TINGGI + 0.12, 0.76, -BX - 0.06, BAWAH + TINGGI / 2, 0);
    kotak(tinta, 0.12, TINGGI + 0.12, 0.76, BX + 0.06, BAWAH + TINGGI / 2, 0);

    /* ── etalase: badan tinta, strip lampu kobalt, meja putih ── */
    kotak(tinta, 6.0, BAWAH, 0.9, 0, BAWAH / 2, 0.05);
    const strip = dasar(0x5a7fff);
    kotak(strip, 5.7, 0.05, 0.02, 0, BAWAH - 0.16, 0.51);
    kotak(mat(0xf2f3f6, { roughness: 0.5 }), 6.3, 0.1, 1.15, 0, BAWAH + 0.02, 0.15);

    /* ── isi kios: dinding belakang, rak, toples, bungkus ── */
    const ruang = new THREE.Group();
    scene.add(ruang);
    kotak(mat(0xeef0f5), 2 * BX, 3.2, 0.1, 0, BAWAH + 1.5, -2.2, ruang);
    kotak(mat(0xe4e7ee), 0.1, 3.2, 2.4, -BX + 0.05, BAWAH + 1.5, -1.0, ruang);
    kotak(mat(0xe4e7ee), 0.1, 3.2, 2.4, BX - 0.05, BAWAH + 1.5, -1.0, ruang);
    kotak(mat(0xf6f7fa), 2 * BX, 0.1, 2.4, 0, ATAS - 0.02, -1.0, ruang);
    const papan = mat(0xc7ccd6, { roughness: 0.7 });
    const RAK = [2.35, 3.25];
    RAK.forEach((y) => kotak(papan, 2 * BX - 0.3, 0.07, 0.55, 0, y, -1.88, ruang));
    // lampu tabung di langit-langit
    const tabung = kotak(dasar(0xffffff), 3.2, 0.06, 0.12, 0, ATAS - 0.12, -0.6, ruang);
    // toples (instanced): badan kaca terang, tutup tinta/kobalt/putih
    const tGeo = simpan(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 16));
    const tutupGeo = simpan(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16));
    const isiGeo = simpan(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 12));
    const letak = [];
    RAK.forEach((y, r) => {
        for (let i = 0; i < 11; i++) {
            const x = -2.45 + i * 0.49 + (r ? 0.12 : 0);
            if ((i + r * 2) % 4 === 3) continue; // ruang untuk bungkus
            letak.push([x, y + 0.245, -1.88]);
        }
    });
    const badan = new THREE.InstancedMesh(tGeo, mat(0xdbe3f6, { roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.55 }), letak.length);
    const tutup = new THREE.InstancedMesh(tutupGeo, mat(0xffffff, { roughness: 0.4 }), letak.length);
    const isi = new THREE.InstancedMesh(isiGeo, mat(0xffffff, { roughness: 0.9 }), letak.length);
    const M4 = new THREE.Matrix4(), WARNA_TUTUP = [0x1d1f26, 0x2f5bea, 0xf2f3f6], WARNA_ISI = [0xc9b48f, 0xe8e2d6, 0x8a7560, 0xd8cdb8];
    const cTmp = new THREE.Color();
    letak.forEach(([x, y, z], i) => {
        M4.makeTranslation(x, y, z);
        badan.setMatrixAt(i, M4);
        isi.setMatrixAt(i, M4.makeTranslation(x, y - 0.06, z));
        isi.setColorAt(i, cTmp.set(WARNA_ISI[i % 4]).multiplyScalar(0.85));
        tutup.setMatrixAt(i, M4.makeTranslation(x, y + 0.25, z));
        tutup.setColorAt(i, cTmp.set(WARNA_TUTUP[i % 3]));
    });
    [isi, badan, tutup].forEach((m) => ruang.add(m));
    // bungkus kue (kotak putih berlabel kobalt) di sela toples
    const bungkus = mat(0xf7f8fa, { roughness: 0.7 });
    const label = mat(0x2f5bea, { roughness: 0.6 });
    [
        [-0.98, 0], [0.98, 0], [-1.84, 1], [0.12, 1], [2.08, 1],
    ].forEach(([x, r]) => {
        kotak(bungkus, 0.3, 0.4, 0.2, x, RAK[r] + 0.235, -1.86, ruang);
        kotak(label, 0.3, 0.1, 0.01, x, RAK[r] + 0.26, -1.755, ruang);
    });
    // di meja etalase: dua toples besar dan setumpuk nota
    const tBesar = simpan(new THREE.CylinderGeometry(0.26, 0.26, 0.56, 20));
    const kaca = mat(0xdbe3f6, { roughness: 0.12, transparent: true, opacity: 0.5 });
    [-2.35, -1.75].forEach((x, i) => {
        const o = new THREE.Mesh(tBesar, kaca);
        o.position.set(x, BAWAH + 0.35, 0.28);
        scene.add(o);
        const k = new THREE.Mesh(isiGeo, mat(i ? 0xb99a6b : 0xe0d6c2));
        k.scale.set(1.5, 1.2, 1.5);
        k.position.set(x, BAWAH + 0.28, 0.28);
        scene.add(k);
        const tt = new THREE.Mesh(tutupGeo, i ? tinta : label);
        tt.scale.set(1.5, 1, 1.5);
        tt.position.set(x, BAWAH + 0.67, 0.28);
        scene.add(tt);
    });
    const kertas = mat(0xffffff, { roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
        const n = kotak(kertas, 0.46, 0.015, 0.6, 2.15 + (i % 2) * 0.02, BAWAH + 0.08 + i * 0.016, 0.3);
        n.rotation.y = 0.12 * (i - 1.5);
    }

    /* ── maskot agen: kubus kaca membulat, gradasi kobalt, dua mata menyala ── */
    const maskot = new THREE.Group();
    maskot.position.set(0.15, 1.6, -0.75);
    maskot.scale.setScalar(1.25);
    scene.add(maskot);
    const mGeo = simpan(new RoundedBoxGeometry(1.5, 1.4, 1.2, 5, 0.38));
    {
        const pos = mGeo.attributes.position, warna = [];
        const bawahC = new THREE.Color(0x2448c8), tengahC = new THREE.Color(0x6a8cff), atasC = new THREE.Color(0x0e1440);
        for (let i = 0; i < pos.count; i++) {
            const t = (pos.getY(i) + 0.7) / 1.4;
            const c = t < 0.42 ? bawahC.clone().lerp(tengahC, t / 0.42) : tengahC.clone().lerp(atasC, Math.pow((t - 0.42) / 0.58, 0.8));
            warna.push(c.r, c.g, c.b);
        }
        mGeo.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    }
    const tubuh = new THREE.Mesh(mGeo, mat(0xffffff, { vertexColors: true, roughness: 0.22, metalness: 0.15, emissive: 0x1a2a8a, emissiveIntensity: 0.95 }));
    maskot.add(tubuh);
    // garis ukur di sisi kiri muka (seperti maskot 2D)
    const ukurM = dasar(0xb8c8ff, { transparent: true, opacity: 0.55 });
    [0.22, 0.02, -0.18].forEach((y) => kotak(ukurM, 0.12, 0.018, 0.01, -0.5, y, 0.605, maskot));
    // pendar di belakang mata
    const pendar = new THREE.Mesh(simpan(new THREE.PlaneGeometry(1.5, 1.1)), dasar(0xffffff, { map: bulat('rgba(120,150,255,.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pendar.position.set(0.1, 0.02, 0.62);
    maskot.add(pendar);
    const mataG = new THREE.Group();
    mataG.position.set(0.1, 0.02, 0.62);
    maskot.add(mataG);
    const putih = dasar(0xffffff);
    const kapsul = simpan(new THREE.CapsuleGeometry(0.075, 0.2, 4, 12));
    const mataKiri = new THREE.Mesh(kapsul, putih), mataKanan = new THREE.Mesh(kapsul, putih);
    mataKiri.position.x = -0.2;
    mataKanan.position.x = 0.2;
    // mata senyum: setengah cincin
    const busur = simpan(new THREE.TorusGeometry(0.1, 0.035, 8, 20, Math.PI));
    const senyumKiri = new THREE.Mesh(busur, putih), senyumKanan = new THREE.Mesh(busur, putih);
    senyumKiri.position.set(-0.2, -0.04, 0);
    senyumKanan.position.set(0.2, -0.04, 0);
    mataG.add(mataKiri, mataKanan, senyumKiri, senyumKanan);
    const titikMerah = new THREE.Mesh(simpan(new THREE.SphereGeometry(0.1, 16, 12)), dasar(0xe5484d));
    titikMerah.position.set(0.62, 0.55, 0.45);
    maskot.add(titikMerah);

    /* ── rolling door: lempeng bergaris, ujung bawah tinta ── */
    const rol = kanvas(64, 256, (g, w, h) => {
        for (let y = 0; y < h; y += 32) {
            const r = g.createLinearGradient(0, y, 0, y + 32);
            r.addColorStop(0, '#c3c8d2');
            r.addColorStop(0.55, '#9aa1ae');
            r.addColorStop(0.85, '#7d8492');
            r.addColorStop(1, '#5d6370');
            g.fillStyle = r;
            g.fillRect(0, y, w, 32);
        }
    });
    rol.wrapS = rol.wrapT = THREE.RepeatWrapping;
    const pintuGeo = simpan(new THREE.PlaneGeometry(2 * BX, 1));
    pintuGeo.translate(0, -0.5, 0);
    const pintu = new THREE.Mesh(pintuGeo, mat(0xffffff, { map: rol, roughness: 0.55, metalness: 0.35 }));
    pintu.position.set(0, ATAS, 0.37);
    scene.add(pintu);
    const ujung = kotak(tinta, 2 * BX, 0.1, 0.08, 0, ATAS, 0.39);
    const gagang = kotak(mat(0x5a6072, { metalness: 0.6, roughness: 0.35 }), 0.5, 0.05, 0.06, 0, ATAS, 0.44);

    /* ── kanopi bergaris tinta/putih dengan tepi bergelombang ── */
    const garis = kanvas(512, 64, (g, w, h) => {
        for (let i = 0; i < 16; i++) {
            g.fillStyle = i % 2 ? '#f2f3f6' : '#1d1f26';
            g.fillRect((i * w) / 16, 0, w / 16, h);
        }
    });
    const kanopi = new THREE.Mesh(simpan(new THREE.BoxGeometry(6.9, 0.06, 1.5)), mat(0xffffff, { map: garis, roughness: 0.75 }));
    kanopi.position.set(0, ATAS + 0.42, 0.95);
    kanopi.rotation.x = 0.38;
    scene.add(kanopi);
    const tepi = kanvas(512, 64, (g, w, h) => {
        const n = 16, lw = w / n;
        for (let i = 0; i < n; i++) {
            g.fillStyle = i % 2 ? '#f2f3f6' : '#1d1f26';
            g.beginPath();
            g.moveTo(i * lw, 0);
            g.lineTo((i + 1) * lw, 0);
            g.lineTo((i + 1) * lw, h * 0.45);
            g.arc((i + 0.5) * lw, h * 0.45, lw / 2, 0, Math.PI);
            g.closePath();
            g.fill();
        }
    });
    const rumbai = new THREE.Mesh(simpan(new THREE.PlaneGeometry(6.9, 0.34)), mat(0xffffff, { map: tepi, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }));
    rumbai.position.set(0, ATAS + 0.02, 1.66);
    scene.add(rumbai);

    /* ── papan nama: logo T + "Takar", menyala ── */
    let tekPapan;
    const gambarPapan = (g, w, h) => {
        g.fillStyle = '#16181e';
        g.fillRect(0, 0, w, h);
        const s = h / 192;
        const lx = w / 2 - 300 * s;
        /* Lencana dibalik (putih, huruf gelap) supaya menyala di papan gelap. */
        g.save();
        g.translate(lx - 10 * s, 34 * s);
        g.scale(1.24 * s, 1.24 * s);
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(50, 50, 50, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#16181e';
        g.fill(new Path2D(LOGO_T));
        g.restore();
        g.fillStyle = '#ffffff';
        g.font = `600 ${100 * s}px "Plus Jakarta Sans", system-ui, sans-serif`;
        g.textBaseline = 'alphabetic';
        g.fillText('Takar', lx + 140 * s, 132 * s);
        g.fillStyle = 'rgba(200,212,255,.75)';
        g.font = `500 ${30 * s}px "Plus Jakarta Sans", system-ui, sans-serif`;
        g.fillText(SLOGAN, lx + 146 * s, 172 * s);
    };
    tekPapan = kanvas(1024, 192, gambarPapan);
    const papanM = mat(0xffffff, { map: tekPapan, emissive: 0xffffff, emissiveMap: tekPapan, emissiveIntensity: 0, roughness: 0.5 });
    const papanNama = new THREE.Mesh(KOTAK, [tinta, tinta, tinta, tinta, papanM, tinta]);
    papanNama.scale.set(5.4, 1.01, 0.18);
    papanNama.position.set(0, 5.55, 0.46);
    scene.add(papanNama);
    const halo = lantai(bulat('rgba(143,169,255,.35)'), 1, 1, 0, 0, 0, true);
    halo.rotation.x = 0;
    halo.scale.set(8, 2.6, 1);
    halo.position.set(0, 5.55, 0.365);

    /* ── papan berdiri di trotoar: "Segera buka" / "Buka" ── */
    let tulisanPapan = '';
    const tekA = kanvas(256, 320, () => {});
    const gambarA = (teks) => {
        if (teks === tulisanPapan) return;
        tulisanPapan = teks;
        const c = tekA.image, g = c.getContext('2d');
        g.fillStyle = '#1d1f26';
        g.fillRect(0, 0, c.width, c.height);
        g.strokeStyle = 'rgba(255,255,255,.25)';
        g.lineWidth = 6;
        g.strokeRect(14, 14, c.width - 28, c.height - 28);
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.font = '600 56px "Plus Jakarta Sans", system-ui, sans-serif';
        const baris = teks.split('\n');
        baris.forEach((b, i) => g.fillText(b, c.width / 2, 150 + (i - (baris.length - 1) / 2) * 66));
        g.fillStyle = '#8fa9ff';
        g.fillRect(c.width / 2 - 34, 236, 68, 8);
        tekA.needsUpdate = true;
    };
    const papanA = new THREE.Group();
    papanA.position.set(4.75, 0, 2.2);
    papanA.rotation.y = -0.35;
    scene.add(papanA);
    const mukaA = new THREE.Mesh(KOTAK, [tinta, tinta, tinta, tinta, mat(0xffffff, { map: tekA, roughness: 0.6, emissive: 0xffffff, emissiveMap: tekA, emissiveIntensity: 0.12 }), tinta]);
    mukaA.scale.set(0.85, 1.1, 0.05);
    mukaA.position.set(0, 0.62, 0.18);
    mukaA.rotation.x = -0.16;
    papanA.add(mukaA);
    const belakangA = kotak(tinta, 0.85, 1.1, 0.05, 0, 0.62, -0.18, papanA);
    belakangA.rotation.x = 0.16;

    /* ── peti titipan ── */
    // lampu jalan di luar bingkai kiri: hanya cahayanya (lampuJalan + kolamJalan) yang terlihat di trotoar
    const peti = mat(0x9da3b0, { roughness: 0.85 });
    kotak(peti, 0.9, 0.5, 0.6, -4.25, 0.25, 1.1);
    kotak(peti, 0.9, 0.5, 0.6, -4.2, 0.75, 1.12).rotation.y = 0.08;
    kotak(mat(0xc5cad4), 0.8, 0.4, 0.55, -3.7, 0.2, 1.95).rotation.y = -0.2;

    /* ── cahaya palsu dan bayangan kontak ── */
    const tumpah = lantai(bulat('rgba(225,232,255,.9)'), 9, 4.2, 0, 1.9, 0.2, true);
    const kolamJalan = lantai(bulat('rgba(210,220,255,.7)'), 4.4, 3.4, -3.9, 2.6, 0.45, true);
    const gelap = bulat('rgba(0,0,0,.55)');
    lantai(gelap, 7.4, 1.2, 0, 0.55, 0.9);
    lantai(gelap, 1.6, 1.1, -4.1, 1.5, 0.8);
    lantai(gelap, 1.3, 0.8, 4.75, 2.2, 0.8);

    /* ── keadaan ── */
    const target = { buka: 0.33, mata: 'idle', masuk: false };
    const kini = { buka: 0, papan: 0, terang: 0, mataY: 1, kiri: 1, senyum: 0, merah: 0, putar: 0, angguk: 0, gx: 0, gy: 0, px: 0, py: 0, maju: 0, naik: 0 };
    let tatapKetik = null, tatapPointer = { x: 0, y: 0 }, waktuPointer = 0, waktuKetik = 0;
    let kedip = 0, goyang = 0, celup = 0, intro = gerakKurang ? 0 : 1.4, gagalLalu = 0;
    const L = gerakKurang ? 1000 : 1;

    /* ── ukuran dan bingkai kamera: kios di tengah area `pusat` ── */
    let W = 1, H = 1, px = 0.33, py = 0.5, jarak = 24, kananPusat = 9999;
    const TUJUAN = new THREE.Vector3(0.4, 3.1, 0), DALAM = new THREE.Vector3(0.15, 2.3, -0.75);
    const ukur = () => {
        const r = panggung.getBoundingClientRect(), p = pusat.getBoundingClientRect();
        W = Math.max(1, r.width);
        H = Math.max(1, r.height);
        R.setSize(W, H, false);
        cam.aspect = W / H;
        const pakaiLebar = Math.max(300, p.width - 170);
        px = p.left - r.left + pakaiLebar / 2;
        py = p.top - r.top + p.height / 2;
        kananPusat = p.right - r.left;
        const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        // tinggi adegan 6,8 m harus muat di tinggi `pusat`; lebar 10,2 m (peti sampai papan berdiri) di lebarnya dikurangi ruang gelembung
        const tinggiTerlihat = Math.max((6.8 * H) / Math.max(200, p.height), (10.2 * H) / pakaiLebar);
        jarak = tinggiTerlihat / (2 * tan);
        minta();
    };

    /* ── gelembung ucapan diletakkan di kanan atas bukaan ── */
    const V = new THREE.Vector3();
    let gbx = -1, gby = -1;
    const letakGelembung = () => {
        if (!gelembung) return;
        V.set(BX + 1.0, ATAS + 0.7, 0.4).project(cam);
        const x = Math.round(Math.min((V.x * 0.5 + 0.5) * W, kananPusat - 240)), y = Math.round((-V.y * 0.5 + 0.5) * H);
        if (x !== gbx || y !== gby) {
            gbx = x;
            gby = y;
            gelembung.style.setProperty('--bx', `${x}px`);
            gelembung.style.setProperty('--by', `${y}px`);
        }
    };

    /* ── putaran gambar: hanya saat ada yang bergerak ── */
    let raf = 0, jalan = false, aktif = true, lalu = 0, timerKedip = 0;
    const minta = () => {
        if (jalan || !aktif) return;
        jalan = true;
        panggung.dataset.gambar = '1';
        lalu = performance.now();
        raf = requestAnimationFrame(langkah);
    };
    const jadwalKedip = () => {
        clearTimeout(timerKedip);
        timerKedip = setTimeout(() => {
            kedip = 0.18;
            minta();
            jadwalKedip();
        }, 2600 + Math.random() * 2800);
    };

    const langkah = (now) => {
        const dt = Math.min(0.1, (now - lalu) / 1000);
        lalu = now;
        let gerak = 0;
        const d = (k, v, l) => {
            const s = kini[k];
            kini[k] = damp(s, v, l * L, dt);
            gerak += Math.abs(kini[k] - s);
        };

        // intro: papan menyala dulu, lalu pintu naik ke takaran awal
        if (intro > 0) intro = Math.max(0, intro - dt);
        const nyala = intro > 0.7 ? 0 : 1;
        const kedipPapan = intro > 0.7 ? 0 : intro > 0.45 ? (Math.sin(now * 0.06) > 0 ? 1 : 0.2) : 1;
        d('papan', nyala * kedipPapan, 18);
        const bukaT = intro > 0.7 ? 0.02 : target.masuk ? 1 : target.buka;
        d('buka', bukaT, target.masuk ? 5 : 3.2);
        d('terang', target.masuk ? 1 : clamp(kini.buka, 0, 1), 4);
        d('maju', target.masuk && !gerakKurang ? 1 : 0, target.masuk ? 1.6 : 6);

        const m = target.mata;
        d('mataY', m === 'tutup' ? 0.12 : m === 'warn' ? 0.55 : 1, 14);
        d('kiri', m === 'intip' ? 0.12 : 1, 14);
        d('senyum', m === 'happy' || target.masuk ? 1 : 0, 12);
        d('merah', m === 'warn' ? 1 : 0, 10);
        d('naik', target.masuk ? 0.35 : kini.buka * 0.32, 4);

        // tatapan: masukan terbaru menang (ketikan atau kursor)
        const pakai = tatapKetik && waktuKetik >= waktuPointer ? tatapKetik : tatapPointer;
        d('gx', m === 'tutup' ? -0.6 : pakai.x, 9);
        d('gy', m === 'tutup' ? 0.2 : pakai.y, 9);
        d('putar', m === 'tutup' ? -0.55 : kini.gx * 0.38, 7);
        d('angguk', kini.gy * 0.22, 7);
        if (!gerakKurang) {
            d('px', tatapPointer.x, 3);
            d('py', tatapPointer.y, 3);
        }

        if (kedip > 0) kedip = Math.max(0, kedip - dt);
        if (goyang > 0) goyang = Math.max(0, goyang - dt);
        if (celup > 0) celup = Math.max(0, celup - dt);
        const kedipF = kedip > 0 ? Math.abs(Math.cos((kedip / 0.18) * Math.PI)) : 1;

        // terapkan ke adegan
        const tinggiPintu = Math.max(0.001, TINGGI * (1 - kini.buka) + (celup > 0 ? Math.sin((celup / 0.5) * Math.PI) * 0.35 : 0));
        pintu.scale.y = tinggiPintu;
        rol.repeat.set(1, tinggiPintu * 3.2);
        ujung.position.y = ATAS - tinggiPintu - 0.05;
        gagang.position.y = ATAS - tinggiPintu + 0.12;

        papanM.emissiveIntensity = 0.95 * kini.papan;
        halo.material.opacity = 0.9 * kini.papan;
        lampuDalam.intensity = 2 + kini.terang * 24;
        tabung.material.color.setScalar(0.35 + kini.terang * 0.65);
        tumpah.material.opacity = 0.12 + kini.terang * 0.5;
        strip.color.setRGB(0.2 + 0.15 * kini.terang, 0.33 + 0.17 * kini.terang, 0.6 + 0.4 * kini.terang);

        const geleng = goyang > 0 ? Math.sin(goyang * 38) * 0.16 * (goyang / 0.6) : 0;
        maskot.position.y = 1.62 + kini.naik + (target.masuk && !gerakKurang ? Math.abs(Math.sin(now * 0.012)) * 0.12 : 0);
        maskot.rotation.set(kini.angguk, kini.putar + geleng * 0.6, geleng);
        mataG.position.set(0.1 + kini.gx * 0.12, 0.02 - kini.gy * 0.08, 0.62);
        const sy = kini.mataY * kedipF * (1 - kini.senyum);
        mataKiri.scale.set(1, Math.max(0.02, sy * kini.kiri), 1);
        mataKanan.scale.set(1, Math.max(0.02, sy), 1);
        senyumKiri.scale.setScalar(Math.max(0.001, kini.senyum));
        senyumKanan.scale.setScalar(Math.max(0.001, kini.senyum));
        titikMerah.scale.setScalar(Math.max(0.001, kini.merah));
        pendar.material.opacity = 0.6 + 0.4 * kini.terang;

        // kamera: lurus dari depan, sedikit dari atas; parallax kursor; maju masuk saat login
        const maju = kini.maju * kini.maju * (3 - 2 * kini.maju);
        const dj = jarak * (1 - 0.62 * maju);
        const tujuan = V.copy(TUJUAN).lerp(DALAM, maju);
        cam.position.set(tujuan.x + kini.px * 1.1 * (1 - maju), tujuan.y + 1.1 - kini.py * 0.5 * (1 - maju), dj);
        cam.lookAt(tujuan);
        // geser proyeksi supaya titik tujuan jatuh di tengah area `pusat`
        const ox = W / 2 - (px + (W / 2 - px) * maju * 0.5), oy = H / 2 - py;
        cam.setViewOffset(W, H, ox, oy, W, H);
        cam.updateProjectionMatrix();

        R.render(scene, cam);
        letakGelembung();

        const sibuk = intro > 0 || kedip > 0 || goyang > 0 || celup > 0 || target.masuk;
        if (gerak > 0.0004 || sibuk) raf = requestAnimationFrame(langkah);
        else {
            jalan = false;
            panggung.dataset.gambar = '0';
        }
    };

    /* ── masukan ── */
    const onPointer = (e) => {
        const r = panggung.getBoundingClientRect();
        tatapPointer = {
            x: clamp((e.clientX - (r.left + px)) / (r.width / 2), -1, 1),
            y: clamp((e.clientY - (r.top + py)) / (r.height / 2), -1, 1),
        };
        waktuPointer = performance.now();
        minta();
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    const onTampak = () => {
        aktif = document.visibilityState === 'visible';
        if (aktif) minta();
    };
    document.addEventListener('visibilitychange', onTampak);
    const ro = new ResizeObserver(ukur);
    ro.observe(panggung);

    const atur = (t) => {
        if (t.buka !== undefined) target.buka = clamp(t.buka, 0, 1);
        if (t.mata) target.mata = t.mata;
        if (t.masuk !== undefined) target.masuk = t.masuk;
        if (t.gagal !== undefined && t.gagal !== gagalLalu) {
            gagalLalu = t.gagal;
            if (t.gagal) {
                goyang = gerakKurang ? 0 : 0.6;
                celup = gerakKurang ? 0 : 0.5;
            }
        }
        if (t.tatap !== undefined) {
            tatapKetik = t.tatap;
            waktuKetik = performance.now();
        }
        gambarA(target.masuk ? 'Buka' : 'Segera\nbuka');
        minta();
    };

    /* ── siap: tunggu huruf, gambar ulang papan, kompilasi shader, satu bingkai ── */
    const siap = (async () => {
        try {
            await Promise.race([document.fonts.load('600 100px "Plus Jakarta Sans"'), new Promise((r) => setTimeout(r, 1200))]);
        } catch (e) {}
        gambarPapan(tekPapan.image.getContext('2d'), 1024, 192);
        tekPapan.needsUpdate = true;
        tulisanPapan = '';
        gambarA('Segera\nbuka');
        panggung.prepend(cv);
        ukur();
        try {
            await R.compileAsync(scene, cam);
        } catch (e) {}
        minta();
        if (!gerakKurang) jadwalKedip();
        return true;
    })();

    const buang = () => {
        aktif = false;
        cancelAnimationFrame(raf);
        clearTimeout(timerKedip);
        window.removeEventListener('pointermove', onPointer);
        document.removeEventListener('visibilitychange', onTampak);
        ro.disconnect();
        banyakJendela.forEach((m) => m.dispose());
        instan.forEach((m) => m.dispose());
        badan.dispose();
        tutup.dispose();
        isi.dispose();
        sampah.forEach((x) => x.dispose?.());
        R.dispose();
        R.forceContextLoss();
        cv.remove();
    };

    return { atur, siap, ukur, buang, info: () => ({ ...R.info.render, jalan }) };
}
