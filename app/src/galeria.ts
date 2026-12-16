import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-700-italic.css';
import '@fontsource/nunito/latin-800.css';
import { CARDS } from './data/cards';
import { drawFace, loadImage } from './view/cardFace';

(async () => {
  await Promise.all(['40px "Lilita One"', '700 20px Nunito', 'italic 700 20px Nunito', '800 20px Nunito'].map(f => document.fonts.load(f)));
  const g = document.getElementById('g')!; g.textContent = '';
  document.getElementById('tot')!.textContent = `${CARDS.reduce((a, c) => a + c.copias, 0)} en total`;
  for (const c of CARDS) {
    const art = await loadImage(`img/cartas/${c.archivo}`);
    const f = document.createElement('figure');
    const img = document.createElement('img'); img.alt = c.nombre; img.src = drawFace(c, art).toDataURL('image/webp', .85);
    const cap = document.createElement('figcaption'); cap.textContent = `${c.id}. ${c.nombre} ×${c.copias}`;
    f.append(img, cap); g.append(f);
  }
})();
