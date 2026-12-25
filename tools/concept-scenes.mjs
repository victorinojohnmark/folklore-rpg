// Cuts faces out of docs/concept.png, already at game size.
import { canvas } from './canvas.mjs';
import { cut, dress, fit, LADIES, readPng, stamp, trim, VILLAGERS } from './concept.mjs';

export function drawScenes(out) {
  const get = readPng(new URL('../docs/concept.png', import.meta.url));
  // ---- The hero's head for the bar at the top ----
  const front = trim(cut(get, 24, 624, 52, 88, { holes: 0.8 }));
  const small = fit(front.slice(0, 50), 0.72), head = canvas(small[0].length, small.length);
  stamp(head.cell(0, 0, head.w, head.h), small, Math.floor(head.w / 2), head.h);
  head.save(out('hud-head'), 24);

  // ---- Faces for the dialogue box, 56x56, at the concept's full detail ----
  const face = (name, pic) => {
    const img = canvas(56, 56), c = img.cell(0, 0, 56, 56);
    c.rect(0, 0, 56, 56, '1b2947'); c.rect(0, 40, 56, 16, '16213c');
    stamp(c, pic, 28, 56);
    img.save(out(`portraits/${name}`), 32);
  };
  face('player', front.slice(0, 54));
  for (const [name, look] of Object.entries(VILLAGERS)) if (name !== 'aling-rosa') face(name, dress(front, { ...look, size: 80 }, 'front').slice(0, 55));
  face('sirena', dress(front, { ...LADIES.sirena, size: 80 }, 'front').slice(0, 55));
  face('aling-rosa', trim(cut(get, 502, 697, 44, 70, { clean: 0 })).slice(0, 56));
  face('white-lady', trim(cut(get, 344, 826, 58, 108, { clean: 1 })).slice(0, 56));
  face('nuno', trim(cut(get, 282, 852, 54, 84)).slice(0, 56));
}
