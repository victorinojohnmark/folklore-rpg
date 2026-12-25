// Chests, torch stands and dungeon parts.
import { canvas } from './canvas.mjs';

const INK = '1f1524';

export function drawFurniture(out) {
  // Chest (closed, open) and stone torch stand, 24x24 each.
  const wood = ['5a351c', '8f5a30', 'c08548'], gold = ['a8741e', 'f2b63d', 'ffe58a'];
  const box = canvas(24 * 16, 24);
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
  const rock = ['3a3a4c', '62647c', '9094ac'], part = (i) => box.cell(i * 24, 0, 24, 24);
  // 3 and 4: a lever, before and after pulling.
  for (const [i, x] of [[3, 5], [4, 18]]) {
    const l = part(i);
    l.limb(11.5, 17, x, 6, 1.6, 1.4, ['5a351c', '8f5a30', 'c08548']); l.ball(x, 5, 2.8, 2.8, i === 3 ? ['8a2430', 'd0404c', 'ff8f88'] : ['2c6a3a', '4fae5c', 'a8e89a']);
    l.ball(11.5, 19, 7.5, 3.4, rock); l.rect(8, 16, 8, 2, '1d1622');
    l.outline(INK);
  }
  // 5: a floor plate.
  const plate = part(5);
  plate.rect(4, 4, 16, 16, '2b2838'); plate.rect(5, 5, 14, 14, '6f7088'); plate.rect(5, 5, 14, 1, 'a0a4bc'); plate.rect(5, 5, 1, 14, 'a0a4bc'); plate.rect(6, 18, 13, 1, '4a4a60'); plate.rect(18, 6, 1, 13, '4a4a60');
  plate.rect(10, 8, 4, 8, 'c9a24a'); plate.rect(8, 10, 8, 4, 'c9a24a'); plate.rect(10, 10, 4, 4, 'ffe58a');
  // 6: a heavy stone to push, with a carved sun.
  const stone = part(6);
  stone.rect(4, 3, 16, 17, rock[1]); stone.rect(5, 2, 14, 1, rock[2]); stone.rect(4, 3, 16, 7, rock[2]); stone.rect(5, 4, 14, 5, 'a8acc2'); stone.rect(4, 10, 16, 1, rock[0]); stone.rect(18, 11, 2, 9, rock[0]); stone.rect(4, 19, 16, 1, rock[0]);
  stone.rect(10, 13, 4, 4, 'c9a24a'); for (const [x, y] of [[11, 11], [11, 18], [8, 14], [15, 14]]) stone.rect(x, y, 2, 1, 'c9a24a');
  stone.rect(6, 14, 1, 3, rock[0]); stone.rect(7, 5, 3, 1, rock[1]); stone.rect(14, 7, 2, 1, rock[1]);
  stone.outline(INK);
  // 7: cracks, drawn over a wall.
  const crack = part(7);
  for (const [x, y, w, h] of [[11, 2, 2, 4], [9, 5, 2, 3], [10, 8, 2, 3], [12, 10, 2, 4], [11, 14, 2, 4], [12, 18, 2, 4], [6, 7, 3, 1], [4, 8, 2, 1], [14, 12, 3, 1], [17, 13, 2, 2], [7, 15, 4, 1], [5, 16, 2, 1]]) { crack.rect(x + 1, y + 1, w, h, '8a8ca6'); crack.rect(x, y, w, h, '0e0a16'); }
  // 8: a small key. 9: a padlock.
  const key = part(8);
  key.ball(7, 11, 4.5, 4.5, gold); key.oval(7, 11, 1.8, 1.8, '3a2212'); key.rect(11, 10, 9, 3, gold[1]); key.rect(11, 10, 9, 1, gold[2]); key.rect(15, 13, 2, 3, gold[1]); key.rect(18, 13, 2, 3, gold[1]);
  key.outline(INK);
  const lock = part(9);
  lock.rect(8, 3, 8, 8, rock[2]); lock.rect(10, 5, 4, 6, INK); lock.rect(5, 9, 14, 11, gold[1]); lock.rect(5, 9, 14, 1, gold[2]); lock.rect(5, 18, 14, 2, gold[0]); lock.rect(11, 12, 2, 5, '3a2212'); lock.rect(10, 12, 4, 2, '3a2212');
  lock.outline(INK);
  // 10 and 11: smoke, two shapes. 12: the woven fan.
  for (const [i, s] of [[10, 1], [11, -1]]) {
    const p = part(i);
    for (const [x, y, rx] of [[7, 15, 6], [16, 14, 6.6], [11.5, 8, 6.6], [12, 18, 6]]) p.ball(11.5 + (x - 11.5) * s, y, rx, rx * 0.85, ['7c7488', 'a49cb0', 'd4cedc']);
    p.outline('4c4458');
  }
  const fan = part(12);
  fan.limb(12, 14, 12, 22, 1.4, 1.6, ['5a351c', '8f5a30', 'c08548']); fan.ball(11.5, 9, 9, 7.5, ['b98d50', 'e6c37c', 'fff0b8']);
  for (let y = 4; y < 16; y += 3) for (let x = 5; x < 19; x += 3) if (((x - 11.5) / 8) ** 2 + ((y - 9) / 6.5) ** 2 < 1) fan.rect(x, y, 2, 1, (x + y) % 2 ? 'c23a44' : 'a8741e');
  fan.outline(INK);
  // 13: the shell horn.
  const horn = part(13), pearl = ['b0705c', 'eab08c', 'ffe8cc'];
  horn.ball(14, 11, 7.5, 7, pearl); horn.ball(8, 14, 5, 4.6, pearl); horn.ball(4.6, 16.4, 2.8, 2.6, pearl); horn.oval(16.5, 13, 3.4, 4.6, '7a2f42'); horn.oval(17, 13, 2, 3, 'c8505a');
  for (const [x, y] of [[13, 5], [9, 10], [6, 13]]) horn.line(x, y, x + 1, y + 5, 1, 'c88468');
  horn.outline(INK);
  // 14: the rope hook.
  const hook = part(14), steel = ['62647c', 'aeb2c4', 'eef0fa'];
  hook.ball(8, 16, 6, 5, ['7a5230', 'b98d50', 'e6c37c']); hook.oval(8, 16, 2.6, 2, '4a2a18'); hook.line(12, 13, 16, 8, 2, 'e6c37c');
  hook.limb(16, 8, 18, 4, 1.4, 1.2, steel); hook.limb(18, 4, 21, 6, 1.4, 1.2, steel); hook.limb(21, 6, 20, 10, 1.2, 0.7, steel);
  hook.outline(INK);
  // 15: the moon mirror.
  const hand = part(15);
  hand.limb(11.5, 15, 11.5, 22, 1.5, 1.8, gold); hand.ball(11.5, 9, 8, 8, gold); hand.oval(11.5, 9, 6, 6, '5a78b8'); hand.oval(10.5, 8, 4.6, 4.6, 'a8c8f0'); hand.oval(9.5, 7, 2, 2, 'ffffff'); hand.line(12, 13, 15, 9, 1, 'e8f4ff');
  hand.outline(INK);
  box.save(out('furniture'));
}
