// The fretting hand, palm toward you, with the finger to use now lit up. Each finger has the
// same color as its notes (FINGER_COLORS in tab.js).
//
// The drawing is the raised hand from Twemoji, copyright Twitter, Inc and other contributors,
// licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed here: mirrored to
// a left hand, recolored, and split into fingers. The credit is also in README.md.

import { FINGER_COLORS, INK, ON_COLOR } from './tab.js';

const HAND = 'M32.375 16.219c-1.381-.611-3.354.208-4.75 2.188-.917 1.3-1.187 3.151-2.391 3.344-.46.074-.71-.206-.84-.609-.137-.68-.107-1.731.147-3.201l2.74-12.315c.218-.941-.293-1.852-1.523-2.149s-2.155.306-2.374 1.247L20.938 15.89c-.493 2.466-1.407 2.018-1.186-.775v-.001l.701-13.092C20.51 1.01 19.732.183 18.582.139c-1.15-.044-1.979.646-2.038 1.657l-.668 13.409c-.143 2.707-1.112 1.687-1.322-.274L13 4.083c-.159-1.023-1.118-1.73-2.268-1.546-1.15.185-1.845 1.136-1.686 2.159l1.495 9.914c.593 3.785-.182 4.833-1.458.723L7.489 9.308c-.26-.967-1.213-1.567-2.41-1.231-1.197.336-1.713 1.299-1.454 2.266l1.558 5.663c.651 4.077.651 5.686.651 8.493S7.125 36 17 36s11.906-10.031 12-10.666c0 0 .123-1.48 1.156-2.865a57.846 57.846 0 0 1 3.125-3.866c.317-.359.625-1.707-.906-2.384z';
const CREASE = 'M24.911 21.741c-.3-.122-.554-.436-.584-1.119-1.892.259-4.451.789-6.42 2.715-2.556 2.499-2.992 5.2-2.971 7.007.017 1.457.812 2.147 1.045-.012.293-2.727 2.282-8.143 8.93-8.591z';
// The part of the drawing each finger is in, 1 index to 4 little.
const FINGERS = [null,
  '22,-1 32,-1 27.5,17 25.2,19.2 20.3,16.8',
  '14.7,-1 22,-1 20.3,16.8 15.2,16.3',
  '8,-1 14.7,-1 15.2,16.3 10,17.8',
  '0,5 8.3,5 10,17.8 4.9,18.7 0,18',
];

// Where each finger's number sits, inside the tip, after the mirroring.
const TIPS = [null, [11, 5.6], [17.45, 2.8], [24.75, 5], [30.2, 10.2]];

// finger: 1 to 4, or 0 for none. 5 is a tap by the other hand, so none here.
export function handSvg(finger) {
  const lit = [1, 2, 3, 4].map(k => `<polygon class="finger${k === finger ? ' on' : ''}" data-finger="${k}" points="${FINGERS[k]}" fill="${FINGER_COLORS[k]}"/>`).join('');
  const tips = [1, 2, 3, 4].map(k => `<text x="${TIPS[k][0]}" y="${TIPS[k][1] + 1.35}" text-anchor="middle" font-size="3.8" font-weight="700" fill="${k === finger ? ON_COLOR : INK}">${k}</text>`).join('');
  return `<svg class="hand" viewBox="2 0 33 36" role="img" aria-label="${finger === 5 ? 'Tap with the other hand' : finger ? `Finger ${finger}` : 'No finger'}">
    <clipPath id="handShape"><path d="${HAND}"/></clipPath>
    <g transform="matrix(-1 0 0 1 36 0)"><path class="palm" d="${HAND}"/><g clip-path="url(#handShape)">${lit}</g><path class="crease" d="${CREASE}"/></g>${tips}</svg>`;
}
