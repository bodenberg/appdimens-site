import type { Text } from './text';
/** Order and names of the guides in src/content/docs. */
export const GUIDES: { id: string; name: Text; says: Text }[] = [
  { id: 'guide', name: { en: 'Start here', pt: 'Comece aqui' }, says: { en: 'What it is, what to install and which strategy to choose', pt: 'O que é, o que instalar e qual estratégia escolher' } },
  { id: 'examples', name: { en: 'Examples', pt: 'Exemplos' }, says: { en: 'Working code for each platform', pt: 'Código pronto para cada plataforma' } },
  { id: 'platforms', name: { en: 'Platforms', pt: 'Plataformas' }, says: { en: 'How each feature is written in each library', pt: 'Como cada recurso é escrito em cada biblioteca' } },
  { id: 'orientation', name: { en: 'Rotation', pt: 'Rotação' }, says: { en: 'Rotation, split screen and foldables', pt: 'Rotação, tela dividida e dobráveis' } },
  { id: 'custom', name: { en: 'Custom strategies', pt: 'Estratégias personalizadas' }, says: { en: 'Your own rule, in code or as JSON', pt: 'Sua própria regra, em código ou em JSON' } },
  { id: 'migration', name: { en: 'Migration', pt: 'Migração' }, says: { en: 'From older versions and names', pt: 'De versões e nomes antigos' } },
  { id: 'theory', name: { en: 'Theory', pt: 'Teoria' }, says: { en: 'The math behind each strategy', pt: 'A matemática de cada estratégia' } },
  { id: 'specification', name: { en: 'Specification', pt: 'Especificação' }, says: { en: 'What every library must compute', pt: 'O que toda biblioteca precisa calcular' } },
];
