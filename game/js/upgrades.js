// Upgrades offered between waves: what they are, what they do to the numbers, and which three are offered.
import { GUNS } from './guns.js';

const pc = v => Math.round(v * 100) + '%';
// max: how often it can be taken. text(n): what it says when n have been taken already. rare: mostly a reward for the boss.
export const UPS = {
  dmg: { name: 'Đạn nặng', max: 5, tone: 'red', text: n => `Mọi súng gây thêm 15% sát thương${n ? `, tổng cộng ${pc(.15 * (n + 1))}` : ''}.` },
  rate: { name: 'Cò nhạy', max: 3, tone: 'red', text: () => 'Mọi súng bắn nhanh hơn 12%.' },
  head: { name: 'Thiện xạ', max: 3, tone: 'red', text: () => 'Bắn trúng đầu gây thêm 30% sát thương.' },
  mag: { name: 'Băng đạn lớn', max: 3, tone: 'amber', text: n => `Mỗi băng chứa thêm 30% đạn. Súng trường: ${size(30, n)} lên ${size(30, n + 1)} viên.` },
  reload: { name: 'Tay nhanh', max: 3, tone: 'amber', text: () => 'Thay đạn nhanh hơn 20%.' },
  steady: { name: 'Chắc tay', max: 2, tone: 'amber', text: () => 'Súng giật ít hơn và đạn đi chụm hơn 30%.' },
  scav: { name: 'Nhặt nhạnh', max: 3, tone: 'amber', text: () => 'Zombie rơi đồ nhiều hơn 60%, hộp đạn cho thêm một nửa.' },
  hp: { name: 'Áo giáp', max: 4, tone: 'green', text: n => `Máu tối đa ${100 + 25 * n} lên ${125 + 25 * n}, hồi đầy ngay.` },
  leech: { name: 'Hút máu', max: 3, tone: 'green', text: n => `Mỗi zombie hạ được hồi ${2 * (n + 1)} máu.` },
  heal: { name: 'Hồi sức', max: 2, tone: 'green', text: () => 'Máu tự hồi sớm hơn và nhanh hơn 50%.' },
  speed: { name: 'Chân nhanh', max: 3, tone: 'blue', text: () => 'Đi và chạy nhanh hơn 8%.' },
  barrel: { name: 'Thùng nổ mới', max: 9, tone: 'blue', text: () => 'Đặt lại mọi thùng đỏ trên phố, và chúng nổ mạnh hơn 30%.' },
  pierce: { name: 'Đạn xuyên', max: 2, rare: true, tone: 'violet', text: n => `Mỗi viên đạn xuyên qua ${n + 1} zombie rồi trúng con đứng sau.` },
  burst: { name: 'Đạn nổ', max: 2, rare: true, tone: 'violet', text: n => n ? 'Vụ nổ khi bắn vỡ đầu mạnh gấp đôi.' : 'Zombie bị bắn vỡ đầu sẽ nổ, làm bị thương những con đứng gần.' },
  cold: { name: 'Đạn lạnh', max: 1, rare: true, tone: 'violet', text: () => 'Zombie trúng đạn đi chậm lại gần một nửa trong 2 giây. Trùm không bị ảnh hưởng.' },
  pellet: { name: 'Shotgun cỡ lớn', max: 2, rare: true, tone: 'violet', text: n => `Mỗi phát shotgun bắn ${9 + 4 * (n + 1)} viên bi, thay vì ${9 + 4 * n}.` },
  save: { name: 'Mạng thứ hai', max: 9, rare: true, tone: 'violet', text: () => 'Khi gục ngã, bạn đứng dậy một lần với nửa số máu.' },
  supply: { name: 'Tiếp tế', max: Infinity, tone: 'blue', text: () => 'Hồi đầy máu và nạp đầy đạn cho mọi súng.' },
};
const size = (mag, n) => Math.round(mag * (1 + .3 * n));

// Every number the game needs, from how many of each upgrade were taken. Always computed from the originals, so nothing drifts.
export function mods(ups) {
  const n = k => ups[k] || 0;
  return { dmg: 1 + .15 * n('dmg'), head: 1 + .3 * n('head'), loot: 1 + .6 * n('scav'), ammo: 1 + .5 * n('scav'), max: 100 + 25 * n('hp'), leech: 2 * n('leech'), wait: .67 ** n('heal'), heal: 1.5 ** n('heal'), speed: 1 + .08 * n('speed'), barrel: 1 + .3 * n('barrel'), pierce: n('pierce'), burst: n('burst'), cold: n('cold') };
}
export function tuneGuns(guns, ups) {
  const n = k => ups[k] || 0;
  guns.forEach((g, i) => { const o = GUNS[i], s = .7 ** n('steady'); g.mag = size(o.mag, n('mag')); g.dmg = o.dmg * mods(ups).dmg; g.rate = o.rate / (1 + .12 * n('rate')); g.reload = o.reload * .8 ** n('reload'); g.kick = o.kick * s; g.spread = o.spread * s; g.aim = o.aim * s; g.pellets = o.pellets + (g.id === 'shotgun' ? 4 * n('pellet') : 0); });
}

// Three different cards. After the boss all are rare; otherwise a rare one turns up now and then.
export function offer(ups, reward) {
  const open = rare => Object.keys(UPS).filter(k => k !== 'supply' && !!UPS[k].rare === rare && (ups[k] || 0) < UPS[k].max), out = [];
  const take = L => { const k = L.filter(k => !out.includes(k)), i = Math.floor(Math.random() * k.length); if (k.length) out.push(k[i]); return k.length > 0; };
  for (let i = 0; i < 3; i++) { const rare = reward || (i === 2 && Math.random() < .2); if (!take(open(rare)) && !take(open(!rare))) take(['supply']); }
  return out;
}
