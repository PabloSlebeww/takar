// Generator nota tulisan tangan tiruan untuk uji akurasi baca nota Takar (bukan nota asli).
const { chromium } = await import('playwright-core')
const fs = await import('node:fs')
const OUT = process.argv[2]
let s = 20261228; const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); const ac = (a, b) => a + r() * (b - a)

// [tulisan di nota, nama produk, sisa, retur]
const NOTA = [
  { judul: 'Wr. Bu Sari  28/12', font: 'Ink Free', tinta: '#1f3a93', kertas: 'garis', miring: -1.5, cahaya: 'terang', baris: [['Blado', 'Keripik Blado', 3, 0, '3'], ['Ori', 'Keripik Original', 9, 0, '9'], ['Nastar', 'Nastar', 1, 2, '1 / 2'], ['Kastengel', 'Kastengel', 4, 0, '4']] },
  { judul: 'Toko Berkah', font: 'Segoe Print', tinta: '#151515', kertas: 'polos', miring: 4, cahaya: 'bayang', baris: [['Opak', 'Opak', 7, 0, '7'], ['Rmpyk', 'Rempeyek', 0, 0, '-'], ['Ptr salju', 'Putri Salju', 5, 1, '5/1'], ['Kue bawang', 'Kue Bawang', 2, 0, '2'], ['Basreng', 'Basreng', 6, 0, '6']] },
  { judul: 'sisa titipan', font: 'Ink Free', tinta: '#5a5a5a', kertas: 'garis', miring: -3, cahaya: 'redup', pensil: true, baris: [['Stik keju', 'Stik Keju', 8, 0, '8'], ['Ldh kucing', 'Lidah Kucing', 3, 1, '3 / 1'], ['Makaroni', 'Makaroni Pedas', 10, 0, '10']] },
  { judul: 'Kedai Mang Ujang', font: 'Segoe Print', tinta: '#1d2f7a', kertas: 'struk', miring: -6, cahaya: 'terang', baris: [['Blado', 'Keripik Blado', 12, 0, '12'], ['Ori', 'Keripik Original', 4, 3, '4/3'], ['Kstngl', 'Kastengel', 1, 0, '1'], ['Nastar', 'Nastar', 0, 1, '- / 1'], ['Opak', 'Opak', 5, 0, '5'], ['Rempeyek', 'Rempeyek', 2, 0, '2']] },
  { judul: 'Wr Bang Odi', font: 'Mistral', tinta: '#22337f', kertas: 'polos', miring: 2, cahaya: 'terang', blur: 0.7, besar: 1.25, baris: [['Basreng', 'Basreng', 3, 0, '3'], ['Makaroni', 'Makaroni Pedas', 7, 2, '7/2'], ['Stik keju', 'Stik Keju', 0, 0, '-'], ['Kue bawang', 'Kue Bawang', 4, 0, '4']] },
  { judul: 'Bu Narti', font: 'Ink Free', tinta: '#111', kertas: 'garis', miring: 1, cahaya: 'lampu', baris: [['Nastar', 'Nastar', 6, 0, '6'], ['Ptr salju', 'Putri Salju', 2, 0, '2/-'], ['Ldh kucing', 'Lidah Kucing', 0, 2, '- / 2'], ['Blado', 'Keripik Blado', 9, 1, '9/1'], ['Ori', 'Keripik Original', 11, 0, '11']] },
  { judul: 'Toko Sumber Rejeki', font: 'Segoe Print', tinta: '#203a8f', kertas: 'kusut', miring: -2, cahaya: 'bayang', perspektif: true, baris: [['Opak', 'Opak', 4, 0, '4'], ['Rmpyk', 'Rempeyek', 1, 1, '1 / 1'], ['Kastengel', 'Kastengel', 7, 0, '7'], ['Basreng', 'Basreng', 2, 0, '2']] },
  { judul: 'Warung Pojok', font: 'Ink Free', tinta: '#000', kertas: 'polos', miring: 3, cahaya: 'terang', tebal: true, besar: 1.35, baris: [['Makaroni', 'Makaroni Pedas', 5, 0, '5'], ['Stik keju', 'Stik Keju', 3, 0, '3'], ['Kue bawang', 'Kue Bawang', 0, 0, '-']] },
  { judul: 'Bu Yati 28-12', font: 'Ink Free', tinta: '#2a3f88', kertas: 'garis', miring: -4, cahaya: 'redup', coret: true, baris: [['Blado', 'Keripik Blado', 7, 0, '7'], ['Ori', 'Keripik Original', 1, 0, '1'], ['Nastar', 'Nastar', 4, 0, '4'], ['Ptr salju', 'Putri Salju', 9, 0, '9'], ['Ldh kucing', 'Lidah Kucing', 6, 1, '6/1']] },
  { judul: 'Kios Dewi', font: 'Segoe Print', tinta: '#161616', kertas: 'struk', miring: 7, cahaya: 'lampu', perspektif: true, blur: 0.5, baris: [['Kastengel', 'Kastengel', 2, 0, '2'], ['Opak', 'Opak', 0, 0, '-'], ['Rempeyek', 'Rempeyek', 8, 2, '8 / 2'], ['Basreng', 'Basreng', 5, 0, '5'], ['Makaroni', 'Makaroni Pedas', 3, 1, '3/1']] },
]

const goyang = (t) => [...t].map((c) => c === ' ' ? '<span style="display:inline-block;width:.32em"></span>'
  : `<span style="display:inline-block;transform:translateY(${ac(-2.5, 2.5).toFixed(1)}px) rotate(${ac(-7, 7).toFixed(1)}deg);font-size:${ac(0.92, 1.08).toFixed(2)}em">${c}</span>`).join('')

const halaman = (n) => {
  const kertas = { garis: 'repeating-linear-gradient(#fbfaf4 0 46px, #9fb7d8 46px 47.5px)', polos: '#f7f5ee', struk: '#fdfcf8', kusut: '#f3f0e6' }[n.kertas]
  const lebar = n.kertas === 'struk' ? 430 : 600
  const cahaya = { terang: 'transparent', bayang: 'linear-gradient(115deg, transparent 45%, rgba(0,0,0,.28) 75%)', redup: 'rgba(30,25,20,.38)', lampu: 'radial-gradient(circle at 30% 25%, rgba(255,220,140,.25), rgba(90,60,10,.35))' }[n.cahaya]
  const isi = n.baris.map(([t, , , , a], i) => {
    const angka = n.coret && i === 3 ? `<s style="text-decoration-thickness:3px">6</s> ${a}` : a
    return `<div style="margin:0 0 ${ac(4, 14).toFixed(0)}px ${ac(0, 18).toFixed(0)}px;transform:rotate(${ac(-1.5, 1.5).toFixed(1)}deg)">${goyang(t)}<span style="display:inline-block;width:${ac(1.2, 2.6).toFixed(1)}em"></span>${n.coret && i === 3 ? angka : goyang(angka)}</div>`
  }).join('')
  return `<!doctype html><html><body style="margin:0;width:900px;height:1200px;overflow:hidden;background:
  repeating-linear-gradient(${ac(80, 100).toFixed(0)}deg,#7a5232 0 18px,#6d4729 18px 31px,#82583a 31px 44px);display:grid;place-items:center">
  <svg width="0" height="0" style="position:absolute"><filter id="k"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="${Math.floor(ac(1, 99))}"/><feDisplacementMap in="SourceGraphic" scale="${n.kertas === 'kusut' ? 22 : 6}"/></filter>
  <filter id="b"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .18 0"/></filter></svg>
  <div style="transform:${n.perspektif ? 'perspective(900px) rotateX(14deg) rotateY(-9deg) ' : ''}rotate(${n.miring}deg);filter:url(#k)${n.blur ? ` blur(${n.blur}px)` : ''}">
   <div style="position:relative;width:${lebar}px;padding:44px 40px 60px;background:${kertas};box-shadow:0 18px 40px rgba(0,0,0,.45);
     font-family:'${n.font}';font-size:${(n.besar || 1) * 40}px;line-height:1.15;color:${n.tinta};${n.tebal ? 'font-weight:700;-webkit-text-stroke:1px ' + n.tinta + ';' : ''}${n.pensil ? 'opacity:.72;' : ''}">
    <div style="font-size:.8em;margin-bottom:18px;transform:rotate(-1deg)">${goyang(n.judul)}</div>${isi}
    <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><rect width="100%" height="100%" filter="url(#b)"/></svg>
   </div></div>
  <div style="position:fixed;inset:0;background:${cahaya};pointer-events:none"></div></body></html>`
}

const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await (await b.newContext({ viewport: { width: 900, height: 1200 } })).newPage()
const harap = {}
for (const [i, n] of NOTA.entries()) {
  const nama = String(i + 1).padStart(2, '0') + '.jpg'
  await p.setContent(halaman(n)); await p.waitForTimeout(150)
  await p.screenshot({ path: `${OUT}/${nama}`, type: 'jpeg', quality: 72 })
  harap[nama] = n.baris.map(([, produk, sisa, retur]) => ({ produk, sisa, retur }))
}
fs.writeFileSync(`${OUT}/expected.json`, JSON.stringify(harap, null, 2) + '\n')
await b.close(); console.log('dibuat', NOTA.length, 'nota,', Object.values(harap).flat().length, 'baris')
