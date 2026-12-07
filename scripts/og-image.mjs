// Renders the link-preview card to public/og.png. Run after changing the text:
//   node scripts/og-image.mjs
import sharp from 'sharp';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#faf9f7"/>
  <rect x="80" y="96" width="96" height="6" fill="#a8541f"/>
  <g font-family="Georgia, serif" fill="#1a1917">
    <text x="80" y="270" font-size="92" font-weight="bold">Javier Saldana</text>
    <text x="80" y="360" font-size="42">Identity and authorization infrastructure,</text>
    <text x="80" y="416" font-size="42">and AI agent tooling.</text>
  </g>
  <line x1="80" y1="500" x2="1120" y2="500" stroke="#ddd9d2" stroke-width="2"/>
  <text x="80" y="556" font-family="Menlo, monospace" font-size="28" fill="#6b6862">saldanaj27.github.io</text>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile('public/og.png');
