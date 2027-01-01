export const PAPER_TYPES = [
  { id: 'smooth', labelKey: 'smooth' },
  { id: 'soft_touch', labelKey: 'soft_touch' },
  { id: 'textured', labelKey: 'textured' },
  { id: 'dense', labelKey: 'dense' },
  { id: 'metallic', labelKey: 'metallic' },
  { id: 'velvet', labelKey: 'velvet' },
  { id: 'plastic', labelKey: 'plastic' },
];

export const PAPER_TYPE_IMAGES = {
  smooth: '/assets/papers/smooth.webp',
  soft_touch: '/assets/papers/soft_touch.webp',
  textured: '/assets/papers/textured.webp',
  dense: '/assets/papers/dense.webp',
  metallic: '/assets/papers/metallic.webp',
  velvet: '/assets/papers/velvet.webp',
  plastic: null,
};

export const FALLBACK_MATERIALS = [
  {
    id: 'plike-330',
    paperType: 'soft_touch',
    name: 'Plike 330 г/м²',
    colors: [
      { id: 'black', name: 'Чорний', hex: '#141518' },
      { id: 'white', name: 'Білий', hex: '#f4f4f2' },
      { id: 'graphite', name: 'Графіт', hex: '#4a4e56' },
      { id: 'navy', name: 'Темно-синій', hex: '#1c2b44' },
      { id: 'red', name: 'Червоний', hex: '#a4232c' },
      { id: 'bordeaux', name: 'Бордо', hex: '#5c1f2b' },
    ],
  },
  {
    id: 'touch-cover-301',
    paperType: 'soft_touch',
    name: 'Touch Cover 301 г/м²',
    colors: [
      { id: 'black', name: 'Чорний', hex: '#18181b' },
      { id: 'ivory', name: 'Айворі', hex: '#f1ece1' },
      { id: 'cool-gray', name: 'Сірий', hex: '#8b9096' },
      { id: 'royal-blue', name: 'Паризький синій', hex: '#1e3a5f' },
      { id: 'olive', name: 'Оливковий', hex: '#545f43' },
    ],
  },
  {
    id: 'ispira-360',
    paperType: 'soft_touch',
    name: 'Ispira 360 г/м²',
    colors: [
      { id: 'nero', name: 'Nero (чорний)', hex: '#161618' },
      { id: 'bianco', name: 'Bianco (білий)', hex: '#f5f5f5' },
      { id: 'fumo', name: 'Fumo (димчастий)', hex: '#63666c' },
    ],
  },
  {
    id: 'sirio-ultra-black',
    paperType: 'smooth',
    name: 'Sirio Ultra Black / Color 370 г/м²',
    colors: [
      { id: 'ultra-black', name: 'Ультрачорний', hex: '#111214' },
      { id: 'white', name: 'Білий', hex: '#f7f7f5' },
      { id: 'dark-blue', name: 'Темно-синій', hex: '#1e2f4d' },
      { id: 'violet', name: 'Фіолетовий', hex: '#4d2b63' },
      { id: 'emerald', name: 'Смарагдовий', hex: '#1b5043' },
      { id: 'yellow', name: 'Жовтий', hex: '#e8c439' },
    ],
  },
  {
    id: 'splendorgel-340',
    paperType: 'smooth',
    name: 'Splendorgel 340 г/м²',
    colors: [
      { id: 'extra-white', name: 'Екстра-білий', hex: '#fbfbfa' },
      { id: 'ivory', name: 'Слонова кістка', hex: '#f2ead7' },
    ],
  },
  {
    id: 'sirio-linen-300',
    paperType: 'textured',
    name: 'Sirio / Constellation Snow (льон) 300 г/м²',
    colors: [
      { id: 'white-linen', name: 'Білий льон', hex: '#f6f6f2' },
      { id: 'black-linen', name: 'Чорний льон', hex: '#191a1d' },
      { id: 'ivory-linen', name: 'Кремовий льон', hex: '#eee6d4' },
    ],
  },
  {
    id: 'astroprint-linen-280',
    paperType: 'textured',
    name: 'Astroprint Canvas (льон) 280 г/м²',
    colors: [
      { id: 'white', name: 'Білий', hex: '#f5f5f3' },
      { id: 'cream', name: 'Кремовий', hex: '#f0e7d2' },
      { id: 'silver-gray', name: 'Світло-сірий', hex: '#c8ccd0' },
    ],
  },
  {
    id: 'wild-cotton-450',
    paperType: 'dense',
    name: 'Wild (бавовна) 450 г/м²',
    colors: [
      { id: 'white', name: 'Білий', hex: '#f4f2ec' },
      { id: 'natural', name: 'Натуральний', hex: '#e8e0cf' },
      { id: 'black', name: 'Чорний', hex: '#18181a' },
    ],
  },
  {
    id: 'gmund-cotton-600',
    paperType: 'dense',
    name: 'Gmund Cotton 600 г/м²',
    colors: [
      { id: 'max-white', name: 'Максі білий', hex: '#f8f7f3' },
      { id: 'linen-cream', name: 'Кремовий', hex: '#efe8d8' },
      { id: 'gentlemen-blue', name: 'Темно-синій', hex: '#1c2940' },
    ],
  },
  {
    id: 'stardream-285',
    paperType: 'metallic',
    name: 'Stardream 285 г/м²',
    colors: [
      { id: 'crystal', name: 'Перламутр (Crystal)', hex: '#f0f0ee' },
      { id: 'gold', name: 'Золотий (Gold)', hex: '#c9a653' },
      { id: 'silver', name: 'Срібний (Silver)', hex: '#b6bbc2' },
      { id: 'onyx', name: 'Онікс (Onyx)', hex: '#232428' },
      { id: 'sapphire', name: 'Сапфір (Sapphire)', hex: '#233b66' },
      { id: 'bronze', name: 'Бронза (Bronze)', hex: '#8b6844' },
    ],
  },
  {
    id: 'majestic-290',
    paperType: 'metallic',
    name: 'Majestic 290 г/м²',
    colors: [
      { id: 'marble-white', name: 'Білий мармур', hex: '#f2f1ed' },
      { id: 'classic-gold', name: 'Класичне золото', hex: '#d1b060' },
      { id: 'obsidian', name: 'Обсидіан', hex: '#1f2126' },
    ],
  },
  {
    id: 'daniel-velvet-350',
    paperType: 'velvet',
    name: 'Daniel Velvet 350 г/м²',
    colors: [
      { id: 'black', name: 'Чорний оксамит', hex: '#121215' },
      { id: 'bordeaux', name: 'Бордо', hex: '#581a24' },
      { id: 'navy', name: 'Глибокий синій', hex: '#17253d' },
      { id: 'emerald', name: 'Темно-зелений', hex: '#173e34' },
    ],
  },
  {
    id: 'velours-330',
    paperType: 'velvet',
    name: 'Flock / Velours 330 г/м²',
    colors: [
      { id: 'black', name: 'Чорний', hex: '#151517' },
      { id: 'ruby', name: 'Рубіновий', hex: '#7a1929' },
    ],
  },
  {
    id: 'plastic-05',
    paperType: 'plastic',
    name: 'Пластик 0,5 мм',
    colors: [
      { id: 'transparent', name: 'Прозорий матовий', hex: '#d9dfe6' },
      { id: 'white', name: 'Білий матовий', hex: '#f2f4f6' },
      { id: 'black', name: 'Чорний матовий', hex: '#16181c' },
    ],
  },
];
