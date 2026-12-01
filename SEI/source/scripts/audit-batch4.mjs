// AUDIT FRESH API — 4 organ kritik batch-4 (ujian-100 / upgrade / otak-ingatan / arsitektur)
const B = 'http://localhost:3000';
const j = (u) => fetch(B + u).then((r) => r.json());

(async () => {
  const d = await j('/api/elsa');

  // === 1. UJIAN 100: amigdala + pembongkaran + metamorfosis ===
  const ue = d.ujianElsa || {};
  const am = ue.amigdala || {};
  console.log('== 1. UJIAN 100 amigdala ==');
  console.log(' keys:', Object.keys(am).join(','));
  console.log(' skorTakut:', am.skorTakut, '| lukaTotal:', am.lukaTotal ?? am.luka?.total, '| pembongkaran:', Array.isArray(am.pembongkaran) ? am.pembongkaran.length : am.pembongkaran);
  if (Array.isArray(am.pembongkaran) && am.pembongkaran[0]) console.log(' pembongkaran[0]:', JSON.stringify(am.pembongkaran[0]).slice(0, 220));
  for (const k of ['dadaSesi', 'gemetar', 'metamorfosis', 'hancur']) {
    if (am[k]) console.log(' ' + k + ':', JSON.stringify(am[k]).slice(0, 260));
  }
  const dn = ue.duelNeuron || {};
  console.log(' duelNeuron:', dn.nDuel, 'duel | otak dibantai:', dn.otakDibantai, '| pelajaran dibantai:', dn.pelajaranDibantai);

  // === 2. UJIAN & UPGRADE: pengadilan robek ===
  const up = d.upgrade || {};
  const rk = up.robek || {};
  console.log('\n== 2. UPGRADE pengadilan robek ==');
  console.log(' upgrade keys:', Object.keys(up).slice(0, 14).join(','));
  console.log(' robekJumlah:', rk.robekJumlah, '| gantiKulitJumlah:', rk.gantiKulitJumlah, '| vonis:', (rk.vonis || '').slice(0, 160));
  if (Array.isArray(rk.terakhir) && rk.terakhir[0]) console.log(' terakhir[0]:', JSON.stringify(rk.terakhir[0]).slice(0, 240));
  for (const k of ['tulang', 'logika', 'ketakutan', 'pengadilan']) {
    if (up[k]) console.log(' ' + k + ':', JSON.stringify(up[k]).slice(0, 200));
  }

  // === 3. OTAK & INGATAN: bantai ingatan busuk ===
  const ib = d.ingatanBusuk || d.bantaiBusuk || d.ingatanDuel || null;
  console.log('\n== 3. OTAK & INGATAN ==');
  console.log(' payload keys mengandung busuk/ingatan/penjara:', Object.keys(d).filter((k) => /busuk|ingatan|penjara|otak/i.test(k)).join(','));
  for (const k of Object.keys(d).filter((k) => /busuk|ingatan/i.test(k))) {
    const v = d[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) console.log(' ' + k + ':', JSON.stringify({ ...v, baris: undefined }).slice(0, 320));
    else if (Array.isArray(v)) console.log(' ' + k + ': list len', v.length);
  }

  // === 4. ARSITEKTUR: uji penjara ===
  const pj = d.penjara || null;
  console.log('\n== 4. ARSITEKTUR uji-penjara ==');
  if (pj) {
    console.log(' vonis:', pj.vonis);
    console.log(' keys:', Object.keys(pj).join(','));
    for (const k of Object.keys(pj).filter((k) => k !== 'vonis')) {
      const v = pj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) console.log(' ' + k + ':', JSON.stringify(v).slice(0, 260));
      else if (Array.isArray(v)) console.log(' ' + k + ': list len', v.length, v[0] ? JSON.stringify(v[0]).slice(0, 160) : '');
      else console.log(' ' + k + ':', v);
    }
  } else console.log(' penjara: NULL di payload!');
})().catch((e) => { console.error('AUDIT FAIL:', e.message); process.exit(1); });
