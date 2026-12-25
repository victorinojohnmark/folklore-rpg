// Chests and torch stands.
import { canvas } from './canvas.mjs';

const INK = '1f1524';

export function drawFurniture(out) {
  // Chest (closed, open) and stone torch stand, 24x24 each.
  const wood = ['5a351c', '8f5a30', 'c08548'], gold = ['a8741e', 'f2b63d', 'ffe58a'];
  const box = canvas(24 * 3, 24);
  for (let f = 0; f < 2; f++) {
    const c = box.cell(f * 24, 0, 24, 24);
    c.rect(2, 11, 20, 11, wood[1]); c.rect(2, 11, 20, 1, wood[2]); c.rect(2, 20, 20, 2, wood[0]); for (const x of [7, 12, 17]) c.rect(x, 12, 1, 8, wood[0]);
    if (f === 0) { c.ball(11.5, 10, 10, 6.5, wood); c.rect(2, 10, 20, 2, gold[1]); c.rect(2, 11, 20, 1, gold[0]); c.rect(9, 9, 6, 6, gold[1]); c.rect(9, 9, 6, 1, gold[2]); c.rect(11, 11, 2, 3, '3a2212'); }
    else { c.rect(2, 2, 20, 8, wood[0]); c.rect(3, 3, 18, 6, '2a1812'); c.rect(2, 2, 20, 2, gold[1]); c.rect(3, 9, 18, 3, '1a0f14'); c.rect(2, 12, 20, 1, gold[1]); c.oval(11, 10.5, 5, 1.6, 'ffe58a'); }
    for (const x of [2, 20]) c.rect(x, f ? 12 : 6, 2, f ? 10 : 16, gold[f ? 0 : 1]);
    c.outline(INK);
  }
  const c = box.cell(48, 0, 24, 24);
  c.ball(11.5, 21, 7, 2.4, ['3a3a4c', '62647c', '9094ac']); c.limb(11.5, 13, 11.5, 20, 2.4, 3.2, ['3a3a4c', '62647c', '9094ac']); c.ball(11.5, 11, 6.5, 3, ['3a3a4c', '62647c', '9094ac']); c.oval(11.5, 10, 4.5, 1.5, '1d1622');
  c.outline(INK);
  box.save(out('furniture'));
}
