// Paksa rebuild neuron (hukum SELALU EKSEKUSI 2026-11-27) — index harus
// berisi pedang BUY/SELL saja, TOLAK dihapus dari seluruh buku.
import { jalankanUpgradePenuh } from '../src/lib/init/arena';

const up = await jalankanUpgradePenuh(true);
const aks = new Set((up.neuron?.index ?? {}) ? Object.values(up.neuron!.index ?? {}).map((e) => e.aksi) : []);
console.log('neuron baru:', up.neuron?.at, '| entries:', Object.keys(up.neuron?.index ?? {}).length);
console.log('aksi set:', [...aks].sort());
console.log('validasi:', JSON.stringify(up.neuron?.validasi ?? up.neuron?.knob ?? null).slice(0, 200));
