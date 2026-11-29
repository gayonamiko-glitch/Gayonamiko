#!/usr/bin/env python3
# Patch 3b — sumber.ts (identitas token BULLA: CoinGecko/CMC/DEX/matriks)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

S = 'src/lib/elsa/sumber.ts'

rep(S, "const KONTRAK_BASE = '0x29cC30f9D113B356Ce408667aa6433589CeCBDcA';",
       "const KONTRAK_BASE = '0x595E21b20E78674F8a64C1566A20b2b316Bc3511'; // kontrak BULLA di BSC")

rep(S, "  const j = (await getJson('https://api.coingecko.com/api/v3/coins/elsa?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false')) as CGCoin;",
       "  const j = (await getJson('https://api.coingecko.com/api/v3/coins/bulla-3?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false')) as CGCoin;")

rep(S, "  const j = (await getJson('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=heyelsa')) as CMCDetail;",
       "  const j = (await getJson('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=bulla')) as CMCDetail;")

rep(S, "  const j = (await getJson(`https://api.dexscreener.com/tokens/v1/base/${KONTRAK_BASE}`)) as DSPair[];",
       "  const j = (await getJson(`https://api.dexscreener.com/tokens/v1/bsc/${KONTRAK_BASE}`)) as DSPair[];")

rep(S, "        dex: p.dexId ?? '—', pasangan: `${p.baseToken?.symbol ?? 'ELSA'}/${p.quoteToken?.symbol ?? '—'}`,",
       "        dex: p.dexId ?? '—', pasangan: `${p.baseToken?.symbol ?? 'BULLA'}/${p.quoteToken?.symbol ?? '—'}`,")

rep(S, "  const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/base/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc`)) as { data?: GTPool[] };",
       "  const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/bsc/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc`)) as { data?: GTPool[] };")

rep(S, """    { kategori: 'DERIVATIF', sumber: 'CoinGlass', status: 'TERWAKILI', apa: 'OI, funding, rasio long/short, likuidasi per exchange',
      catatan: 'API publik butuh kunci (endpoint tanpa kunci 404). TAPI data yang sama sudah dibaca LANGSUNG dari venue asalnya: OI+funding+likuidasi resmi Gate, OI+funding Bybit/Bitget/BingX/Toobit, jumlah akun long/short Gate — agregasi CoinGlass kini redundant untuk ELSA' },
    { kategori: 'DERIVATIF', sumber: 'Coinalyze', status: 'TERWAKILI', apa: 'banding OI & funding antar exchange',
      catatan: 'API butuh kunci (401). Perbandingan antar venue sudah dilakukan otak modal langsung: sensus lintas venue menghitung OI universe + funding per venue sendiri' },
    { kategori: 'DERIVATIF', sumber: 'Gate.io futures (resmi)', status: 'HIDUP', apa: 'OI, funding, jumlah akun long/short, likuidasi resmi, posisi whale top-20',
      catatan: 'satu-satunya venue yang membuka JUMLAH akun long/short nyata + likuidasi resmi — tulang punggung otak aliran' },
    { kategori: 'DERIVATIF', sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)', status: 'HIDUP', apa: 'OI, funding, ticker per venue',
      catatan: 'rasio akun Bybit terbatas (rasio, bukan jumlah); Bitget endpoint rasio akun 404 publik — jujur dicatat per venue di sensus' },
    { kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR', apa: '—',
      catatan: 'ELSA tidak terdaftar di Binance (spot & futures Invalid symbol) dan OKX (instrument tidak ada) — bukan buta, memang tidak ada pasar' },
    // ---------- ON-CHAIN ----------
    { kategori: 'ON-CHAIN', sumber: 'Etherscan (top holder, jumlah holder, transfer besar)', status: 'TERKUNCI', apa: 'distribusi holder, transfer whale on-chain',
      catatan: 'ELSA kontrak di Base (0x29cC…DcA) & Mantle — plan gratis Etherscan hanya menjangkau eth mainnet (respon: "Free API access is not supported for this chain"); Blockscout Base diblok Cloudflare. BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis' },
    { kategori: 'ON-CHAIN', sumber: 'Arkham / Nansen (label dompet)', status: 'TERKUNCI', apa: 'label dompet (exchange, fund, market maker) & pergerakannya',
      catatan: 'butuh akun/kunci berbayar — belum terjangkau dari server ini; label dompet tetap titik buta' },
    { kategori: 'ON-CHAIN', sumber: 'Bubblemaps (graf dompet terkait, penguasaan supply)', status: 'TERKUNCI', apa: 'konsentrasi supply di segelintir dompet',
      catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: lastKnownBalance kontrak Mantle via CMC + likuiditas pool (GeckoTerminal) — bukan pengganti penuh graf dompet' },
    { kategori: 'ON-CHAIN', sumber: 'GeckoTerminal + DEXScreener (on-chain yang terbaca)', status: hidup.gt || hidup.ds ? 'HIDUP' : 'MATI', apa: 'likuiditas pool, volume DEX, jumlah transaksi beli vs jual',
      catatan: hidup.gt || hidup.ds ? 'tekanan beli/jual on-chain 24j terbaca per pool — proksi aktivitas holder di DEX' : 'kedua jalur DEX gagal kali ini — dicoba lagi berikutnya' },
    // ---------- HARGA / VOLUME ----------
    { kategori: 'HARGA-VOLUME', sumber: 'CoinGecko', status: hidup.cg ? 'HIDUP' : 'MATI', apa: 'volume per exchange & per pasangan, harga lintas venue, FDV, supply',
      catatan: hidup.cg ? 'tickers per venue masuk nyata: venue mana yang memimpin volume + dislokasi harga antar venue' : 'rate-limit / gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'CoinMarketCap (data-api)', status: hidup.cmc ? 'HIDUP' : 'MATI', apa: 'volume CEX vs DEX, supply resmi vs self-reported, statistik pasar',
      catatan: hidup.cmc ? 'detail lengkap masuk tanpa kunci (slug heyelsa) — termasuk jadwal unlock' : 'gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'DEXScreener', status: hidup.ds ? 'HIDUP' : 'MATI', apa: 'aktivitas DEX: pool, likuiditas, volume, buy/sell',
      catatan: hidup.ds ? 'pair ELSA/USDC Base masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },
    { kategori: 'HARGA-VOLUME', sumber: 'Tokenomist (unlock tracker)', status: hidup.cmc ? 'TERWAKILI' : 'TERKUNCI', apa: 'jadwal unlock, cliff + vesting',
      catatan: hidup.cmc ? 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar — TAPI data unlock setara sudah didapat via CMC tokenUnlockLatest (self-reported): ELSA ada cliff besar + vesting linear Seed/Pre-seed' : 'tokenomist.ai memblokir akses otomatis (403); data unlock belum terbaca kali ini' },""", """    { kategori: 'DERIVATIF', sumber: 'CoinGlass', status: 'TERWAKILI', apa: 'OI, funding, rasio long/short, likuidasi per exchange',
      catatan: 'API publik butuh kunci (endpoint tanpa kunci 404). TAPI data yang sama sudah dibaca LANGSUNG dari venue asalnya: OI+funding+likuidasi resmi Gate, funding & premium BingX, jumlah akun long/short Gate — agregasi CoinGlass kini redundant untuk BULLA' },
    { kategori: 'DERIVATIF', sumber: 'Coinalyze', status: 'TERWAKILI', apa: 'banding OI & funding antar exchange',
      catatan: 'API butuh kunci (401). Perbandingan antar venue sudah dilakukan otak modal langsung: sensus lintas venue menghitung OI universe + funding per venue sendiri' },
    { kategori: 'DERIVATIF', sumber: 'Gate.io futures (resmi)', status: 'HIDUP', apa: 'OI, funding, jumlah akun long/short, likuidasi resmi, posisi whale top-20',
      catatan: 'satu-satunya venue yang membuka JUMLAH akun long/short nyata + likuidasi resmi — tulang punggung otak aliran' },
    { kategori: 'DERIVATIF', sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)', status: 'HIDUP', apa: 'ticker & funding per venue (yang memasangkan BULLA)',
      catatan: 'BULLA hanya terdaftar di BingX di antara venue itu (Bybit/Bitget/Toobit TIDAK TERDAFTAR, ditandai jujur di sensus); funding & premium BingX resmi' },
    { kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR', apa: '—',
      catatan: 'BULLA tidak terdaftar di Binance (spot Invalid symbol) dan OKX (instrument tidak ada) — bukan buta, memang tidak ada pasar' },
    // ---------- ON-CHAIN ----------
    { kategori: 'ON-CHAIN', sumber: 'Etherscan (top holder, jumlah holder, transfer besar)', status: 'TERKUNCI', apa: 'distribusi holder, transfer whale on-chain',
      catatan: 'BULLA kontrak di BSC (0x595E…3511) — API BscScan gratis menjangkau BSC, namun endpoint holder/transfer belum dirangkai di otak ini; BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis' },
    { kategori: 'ON-CHAIN', sumber: 'Arkham / Nansen (label dompet)', status: 'TERKUNCI', apa: 'label dompet (exchange, fund, market maker) & pergerakannya',
      catatan: 'butuh akun/kunci berbayar — belum terjangkau dari server ini; label dompet tetap titik buta' },
    { kategori: 'ON-CHAIN', sumber: 'Bubblemaps (graf dompet terkait, penguasaan supply)', status: 'TERKUNCI', apa: 'konsentrasi supply di segelintir dompet',
      catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: likuiditas pool kontrak BSC via GeckoTerminal + DEXScreener — bukan pengganti penuh graf dompet' },
    { kategori: 'ON-CHAIN', sumber: 'GeckoTerminal + DEXScreener (on-chain yang terbaca)', status: hidup.gt || hidup.ds ? 'HIDUP' : 'MATI', apa: 'likuiditas pool, volume DEX, jumlah transaksi beli vs jual',
      catatan: hidup.gt || hidup.ds ? 'tekanan beli/jual on-chain 24j terbaca per pool — proksi aktivitas holder di DEX' : 'kedua jalur DEX gagal kali ini — dicoba lagi berikutnya' },
    // ---------- HARGA / VOLUME ----------
    { kategori: 'HARGA-VOLUME', sumber: 'CoinGecko', status: hidup.cg ? 'HIDUP' : 'MATI', apa: 'volume per exchange & per pasangan, harga lintas venue, FDV, supply',
      catatan: hidup.cg ? 'tickers per venue masuk nyata: venue mana yang memimpin volume + dislokasi harga antar venue' : 'rate-limit / gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'CoinMarketCap (data-api)', status: hidup.cmc ? 'HIDUP' : 'MATI', apa: 'volume CEX vs DEX, supply resmi vs self-reported, statistik pasar',
      catatan: hidup.cmc ? 'detail lengkap masuk tanpa kunci (slug bulla) — jadwal unlock diikuti bila CMC menyediakan' : 'gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'DEXScreener', status: hidup.ds ? 'HIDUP' : 'MATI', apa: 'aktivitas DEX: pool, likuiditas, volume, buy/sell',
      catatan: hidup.ds ? 'pool BULLA/USDT di BSC masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },
    { kategori: 'HARGA-VOLUME', sumber: 'Tokenomist (unlock tracker)', status: hidup.cmc ? 'TERWAKILI' : 'TERKUNCI', apa: 'jadwal unlock, cliff + vesting',
      catatan: hidup.cmc ? 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar — TAPI data unlock setara diikuti via CMC tokenUnlockLatest bila tersedia; kalau tidak ada, overhang dilaporkan belum terbaca (jujur)' : 'tokenomist.ai memblokir akses otomatis (403); data unlock belum terbaca kali ini' },""")

rep(S, "      putusan: `dua sumber tidak sepakat beredar (${Math.round(supCmc).toLocaleString('id-ID')} vs ${Math.round(supCg).toLocaleString('id-ID')} ELSA) — dipakai angka CMC (supply resmi + self-reported dipisah jujur); selisih ini sendiri adalah sinyal: angka beredar yang direkayasa membuat FDV/dilusi menipu`,",
       "      putusan: `dua sumber tidak sepakat beredar (${Math.round(supCmc).toLocaleString('id-ID')} vs ${Math.round(supCg).toLocaleString('id-ID')} BULLA) — dipakai angka CMC (supply resmi + self-reported dipisah jujur); selisih ini sendiri adalah sinyal: angka beredar yang direkayasa membuat FDV/dilusi menipu`,")

rep(S, "  if (bt) suara.push({ dari: 'Bybit v5 (venue eksekusi)', at: now, teks: `harga hidup $${fmtHarga(bt.lastPrice)} (24j ${bt.perubahan24jPct >= 0 ? '+' : ''}${bt.perubahan24jPct.toFixed(2)}%, turnover $${(bt.turnover24h / 1e6).toFixed(2)} jt) — semua entry/TP/SL diadili di harga ini` });",
       "  if (bt) suara.push({ dari: 'MEXC v3 (venue eksekusi)', at: now, teks: `harga hidup $${fmtHarga(bt.lastPrice)} (24j ${bt.perubahan24jPct >= 0 ? '+' : ''}${bt.perubahan24jPct.toFixed(2)}%, turnover $${(bt.turnover24h / 1e6).toFixed(2)} jt) — semua entry/TP/SL diadili di harga ini` });")

rep(S, "  if (cmc) suara.push({ dari: 'CMC data-api', at: now, teks: (() => { const u = cmc.unlock.berikutnya; const cd = cmc.cexDex; return `${u ? `unlock berikutnya ${u.tanggal}: ${Math.round(u.token).toLocaleString('id-ID')} ELSA (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}, ${u.hariDariSekarang} hari lagi)` : 'jadwal unlock tidak terbaca'}; volume 24j CEX $${fmtId(Math.round(cd.cexUsd ?? 0))} vs DEX $${fmtId(Math.round(cd.dexUsd ?? 0))} (porsi DEX ${cd.dexSharePct !== null ? `${cd.dexSharePct.toFixed(1)}%` : '—'})`; })() });",
       "  if (cmc) suara.push({ dari: 'CMC data-api', at: now, teks: (() => { const u = cmc.unlock.berikutnya; const cd = cmc.cexDex; return `${u ? `unlock berikutnya ${u.tanggal}: ${Math.round(u.token).toLocaleString('id-ID')} BULLA (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}, ${u.hariDariSekarang} hari lagi)` : 'jadwal unlock tidak terbaca'}; volume 24j CEX $${fmtId(Math.round(cd.cexUsd ?? 0))} vs DEX $${fmtId(Math.round(cd.dexUsd ?? 0))} (porsi DEX ${cd.dexSharePct !== null ? `${cd.dexSharePct.toFixed(1)}%` : '—'})`; })() });")

rep(S, """      `UNLOCK OVERHANG: ${u.token.toLocaleString('id-ID')} ELSA (${u.pctTotal.toFixed(2)}% total supply ≈ ${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}) buka ${u.tanggal} (${u.hariDariSekarang} hari lagi) — rincian: ${u.rincian.map((r) => `${r.alokasi} ${fmtId(r.token)} (${r.tipe})`).join(' + ')}. Ini cliff ganda vesting linear: pasar tahu tanggalnya, harga bisa sudah dibumbukan SEBELUM tanggal itu`,
    );
    catatanJujur.push(`BARA TERKUNCI: ${(cmc.unlock.terkunciToken / 1e6).toFixed(1)} juta ELSA masih terkunci (unlocked ${(cmc.unlock.terbukaPct).toFixed(2)}%) — aliran token locked→circulating adalah tekanan jual terjadwal yang bisa dibaca di muka (self-reported: ${cmc.unlock.selfReported ? 'ya' : 'tidak'})`);""", """      `UNLOCK OVERHANG: ${u.token.toLocaleString('id-ID')} BULLA (${u.pctTotal.toFixed(2)}% total supply ≈ ${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}) buka ${u.tanggal} (${u.hariDariSekarang} hari lagi) — rincian: ${u.rincian.map((r) => `${r.alokasi} ${fmtId(r.token)} (${r.tipe})`).join(' + ')}. Pasar tahu tanggalnya, harga bisa sudah dibumbukan SEBELUM tanggal itu`,
    );
    catatanJujur.push(`BARA TERKUNCI: ${(cmc.unlock.terkunciToken / 1e6).toFixed(1)} juta BULLA masih terkunci (unlocked ${(cmc.unlock.terbukaPct).toFixed(2)}%) — aliran token locked→circulating adalah tekanan jual terjadwal yang bisa dibaca di muka (self-reported: ${cmc.unlock.selfReported ? 'ya' : 'tidak'})`);""")

rep(S, "  catatanJujur.push('titik buta yang diakui: distribusi holder on-chain (Etherscan Base), label dompet (Arkham/Nansen), graf dompet (Bubblemaps), dan pasar OTC — semua butuh kunci berbayar / tanpa sumber publik');\n  const denyut = [\n    bangunDenyut(store, 'bybit', 'Bybit v5 (venue eksekusi)'),",
       "  catatanJujur.push('titik buta yang diakui: distribusi holder on-chain (BscScan), label dompet (Arkham/Nansen), graf dompet (Bubblemaps), dan pasar OTC — semua butuh kunci berbayar / tanpa sumber publik');\n  const denyut = [\n    bangunDenyut(store, 'bybit', 'MEXC v3 (venue eksekusi)'),")

rep(S, """  // Bybit — jangkar venue eksekusi (validator: momentum sudah dibaca dewan candle)
  if (b.bt) {
    const m = b.bt.perubahan24jPct;
    ks.push({
      dari: 'Bybit', vote: Math.abs(m) >= 8 ? (m > 0 ? 'NAIK' : 'TURUN') : 'NETRAL',""", """  // Bybit → venue eksekusi (jangkar harga hidup MEXC) — validator: momentum sudah dibaca dewan candle
  if (b.bt) {
    const m = b.bt.perubahan24jPct;
    ks.push({
      dari: 'MEXC', vote: Math.abs(m) >= 8 ? (m > 0 ? 'NAIK' : 'TURUN') : 'NETRAL',""")

rep(S, """  // 1) harga: venue eksekusi (Bybit, harga yang benar-benar dipakai TP/SL) vs agregat CoinGecko
  if (b.bt && b.cg?.supply.hargaUsd) {
    const dev = (b.bt.lastPrice / b.cg.supply.hargaUsd - 1) * 100;
    if (Math.abs(dev) >= 1.2) {
      out.push({
        topik: 'HARGA-LINTAS-SUMBER', sumber: ['Bybit v5 (venue eksekusi)', 'CoinGecko (agregat)'],
        selisihPct: Math.round(dev * 100) / 100,
        putusan: 'harga hidup venue eksekusi yang memenangkan selisih — entry/TP/SL wajib memakai harga Bybit yang benar-benar terjadi; agregat CG dianggap telat, dislokasi diawasi (termahal memancing jual, termurah memancing beli)',""", """  // 1) harga: venue eksekusi (MEXC, harga yang benar-benar dipakai TP/SL) vs agregat CoinGecko
  if (b.bt && b.cg?.supply.hargaUsd) {
    const dev = (b.bt.lastPrice / b.cg.supply.hargaUsd - 1) * 100;
    if (Math.abs(dev) >= 1.2) {
      out.push({
        topik: 'HARGA-LINTAS-SUMBER', sumber: ['MEXC v3 (venue eksekusi)', 'CoinGecko (agregat)'],
        selisihPct: Math.round(dev * 100) / 100,
        putusan: 'harga hidup venue eksekusi yang memenangkan selisih — entry/TP/SL wajib memakai harga MEXC yang benar-benar terjadi; agregat CG dianggap telat, dislokasi diawasi (termahal memancing jual, termurah memancing beli)',""")

# header + unit strings sisa (dilakukan via sed versi asli)
p = os.path.join(ROOT, S)
s = open(p, encoding='utf-8').read()
s = s.replace('// MICAPROFITA-ELSA · OTAK SUMBER', '// MICAPROFITA · OTAK SUMBER')
s = s.replace('tentang ELSA, bukan teks pajangan statis.', 'tentang BULLA, bukan teks pajangan statis.')
s = s.replace('listing ELSA) · MATI.', 'listing BULLA) · MATI.')
open(p, 'w', encoding='utf-8').write(s)
print(f'OK  {S} :: header & unit strings')

print('patch3b selesai: sumber.ts tuntas')
