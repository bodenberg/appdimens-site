import type { Strategy } from './engine';
import type { Text } from './text';

/** `d` is the side of the screen that the size follows, 300 the reference phone. */
export const ABOUT: Record<Strategy, { formula: string; says: Text; use: Text }> = {
  scaled: { formula: 'd / 300', says: { en: 'Grows in proportion to the screen.', pt: 'Cresce na proporção da tela.' }, use: { en: 'Phone apps and most interfaces', pt: 'Apps de celular e a maioria das interfaces' } },
  auto: { formula: 'd ≤ 480: d / 300\nd > 480: 1.6 + 0.4 · ln(1 + (d − 480) / 300)', says: { en: 'Proportional up to 480, then it slows down.', pt: 'Proporcional até 480, depois desacelera.' }, use: { en: 'One app for phone, tablet and TV', pt: 'Um app só para celular, tablet e TV' } },
  percent: { formula: 'd / 300', says: { en: 'The same curve as scaled, beside literal percentages of the window.', pt: 'A mesma curva do scaled, ao lado de porcentagens literais da janela.' }, use: { en: 'Panels that take a share of the screen', pt: 'Painéis que ocupam uma parte da tela' } },
  power: { formula: '(d / 300) ^ 0.75', says: { en: 'Grows a little less than the screen, at every size.', pt: 'Cresce um pouco menos que a tela, em todos os tamanhos.' }, use: { en: 'Icons and touch targets', pt: 'Ícones e áreas de toque' } },
  fluid: { formula: '0.8 + 0.4 · (d − 320) / 448\nmin 0.8, max 1.2', says: { en: 'Moves between a minimum and a maximum and stops there.', pt: 'Vai de um mínimo a um máximo e para ali.' }, use: { en: 'Text and spacing that must stay in a range', pt: 'Texto e espaços que precisam ficar numa faixa' } },
  interpolated: { formula: '1 + (d / 300 − 1) · 0.5', says: { en: 'Halfway between fixed and proportional.', pt: 'No meio do caminho entre fixo e proporcional.' }, use: { en: 'Dense screens that should grow a little', pt: 'Telas densas que devem crescer um pouco' } },
  logarithmic: { formula: '1 + 0.4 · ln(d / 300)', says: { en: 'The calmest growth on huge screens.', pt: 'O crescimento mais calmo em telas enormes.' }, use: { en: 'TVs and very large displays', pt: 'TVs e telas muito grandes' } },
  diagonal: { formula: '√(w² + h²) / 611.63', says: { en: 'Follows the diagonal, as screens are sold.', pt: 'Segue a diagonal, como as telas são vendidas.' }, use: { en: 'Elements tied to the physical size of the screen', pt: 'Elementos ligados ao tamanho físico da tela' } },
  perimeter: { formula: '(w + h) / 833', says: { en: 'Counts both sides the same.', pt: 'Conta os dois lados por igual.' }, use: { en: 'Layouts that change shape a lot', pt: 'Layouts que mudam muito de formato' } },
  fit: { formula: 'min(short / 300, long / 533)', says: { en: 'The largest size at which the whole design still fits.', pt: 'O maior tamanho em que o desenho inteiro ainda cabe.' }, use: { en: 'Games and canvases that must not be cut', pt: 'Jogos e telas de desenho que não podem ser cortados' } },
  fill: { formula: 'max(short / 300, long / 533)', says: { en: 'Covers the whole screen, even if the edges are cut.', pt: 'Cobre a tela inteira, mesmo cortando as bordas.' }, use: { en: 'Backgrounds and full-screen art', pt: 'Fundos e artes de tela cheia' } },
  density: { formula: 'density', says: { en: 'Follows the pixel density and ignores the size.', pt: 'Segue a densidade de pixels e ignora o tamanho.' }, use: { en: 'Bitmaps and hairlines in physical pixels', pt: 'Bitmaps e linhas finas em pixels físicos' } },
};
