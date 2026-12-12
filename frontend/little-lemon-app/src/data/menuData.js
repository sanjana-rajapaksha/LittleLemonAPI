import {
  heroMediterraneanTable,
  storyChefPlating,
} from '../assets/images'

export const EDITORIAL_CONTENT = {
  locationTag: 'Chicago · West Loop',
  kitchenTag: 'Mediterranean Kitchen & Table',
  heroImage: heroMediterraneanTable,
  heroImageAlt: 'Sunlit Mediterranean dining table with olive oil, mezze, and warm pita',
  heroInsetImage: storyChefPlating,
  heroInsetImageAlt: 'Chef plating a seasonal Mediterranean dish',
  storyImage: storyChefPlating,
  storyImageAlt: 'Chef plating a fresh Mediterranean dish with lemon zest',
  storyStats: [
    { key: 'delivery', value: '25m', label: 'Avg. delivery' },
    { key: 'rating', value: '4.9', label: 'Guest rating' },
    { key: 'oil', value: '100%', label: 'Cold-pressed oil' },
  ],
}

export const MENU_CATEGORIES = [
  { id: 'all', slug: 'all', title: 'All Dishes' },
  { id: 'starters', slug: 'starters', title: 'Starters' },
  { id: 'mains', slug: 'mains', title: 'Mains' },
  { id: 'salads', slug: 'salads', title: 'Salads' },
  { id: 'desserts', slug: 'desserts', title: 'Desserts' },
]

export const MENU_ITEMS = [
  {
    id: 1,
    slug: 'greek-salad',
    title: 'Greek Salad',
    category: { id: 3, slug: 'salads', title: 'Salads' },
    menuSection: 'Starters & Salads',
    price: 12.99,
    prepTime: 10,
    portion: '1 Large Bowl',
    calories: 380,
    dietaryTag: 'Vegetarian',
    shortDescription:
      'Crisp romaine, peppers, Kalamata olives, and barrel-aged feta.',
    description:
      'Crisp romaine, sweet peppers, Kalamata olives, and aged barrel feta with rosemary garlic croutons.',
    image: '',
    imageAlt: 'Greek Salad with feta and Kalamata olives',
    featured: true,
    available: true,
    stockStatus: 'In Stock',
    addons: [
      { id: 'addon-pita', label: 'Warm Wood-Fired Pita', price: 2.5 },
      { id: 'addon-feta', label: 'Extra Barrel-Aged Feta', price: 2.0 },
    ],
  },
  {
    id: 2,
    slug: 'heirloom-bruschetta',
    title: 'Heirloom Bruschetta',
    category: { id: 1, slug: 'starters', title: 'Starters' },
    menuSection: 'Starters & Salads',
    price: 9.5,
    prepTime: 12,
    portion: '4 Pieces',
    calories: 310,
    dietaryTag: 'Vegan',
    shortDescription:
      'Grilled sourdough with marinated tomatoes, garlic, and sweet basil.',
    description:
      'Charred country sourdough rubbed with roasted garlic, marinated heirloom tomatoes, and sweet basil.',
    image: '',
    imageAlt: 'Artisan Bruschetta on grilled sourdough',
    featured: true,
    available: true,
    stockStatus: 'In Stock',
    addons: [
      { id: 'addon-burrata', label: 'Whipped Ricotta Side', price: 3.0 },
      { id: 'addon-olives', label: 'Marinated Kalamata Olives', price: 2.25 },
    ],
  },
  {
    id: 3,
    slug: 'mezze-platter',
    title: 'Mezze Platter',
    category: { id: 1, slug: 'starters', title: 'Starters' },
    menuSection: 'Starters & Salads',
    price: 16.5,
    prepTime: 15,
    portion: 'Serves 2',
    calories: 520,
    dietaryTag: 'Vegetarian',
    shortDescription:
      'Whipped tahini hummus, baba ganoush, olives, and warm pita.',
    description:
      'Whipped tahini hummus, smoky roasted eggplant baba ganoush, pickled Aegean vegetables, Kalamata olives, and wood-fired pita.',
    image: '',
    imageAlt: 'Mezze Platter',
    featured: false,
    available: true,
    stockStatus: 'In Stock',
    addons: [
      { id: 'addon-pita', label: 'Warm Wood-Fired Pita', price: 2.5 },
      { id: 'addon-falafel', label: 'Crispy Herb Falafel (3 pcs)', price: 4.5 },
    ],
  },
  {
    id: 4,
    slug: 'grilled-branzino',
    title: 'Grilled Branzino',
    category: { id: 2, slug: 'mains', title: 'Mains' },
    menuSection: 'Mains & Desserts',
    price: 26.0,
    prepTime: 20,
    portion: '1 Whole Fillet',
    calories: 540,
    dietaryTag: 'Gluten-Free',
    shortDescription:
      'Whole-roasted sea bass with capers, Meyer lemon, and potatoes.',
    description:
      'Wild-caught Mediterranean sea bass butterflied and wood-grilled over olive wood, finished with Sicilian capers, charred Meyer lemon, fresh rosemary, and roasted fingerling potatoes.',
    image: '',
    imageAlt: 'Grilled Mediterranean Branzino with charred lemon and capers',
    featured: true,
    available: true,
    stockStatus: 'In Stock',
    addons: [
      { id: 'addon-pita', label: 'Warm Wood-Fired Pita', price: 2.5 },
      { id: 'addon-sauce', label: 'Extra Lemon Caper Herb Sauce', price: 1.75 },
    ],
  },
  {
    id: 5,
    slug: 'lamb-souvlaki',
    title: 'Lamb Souvlaki',
    category: { id: 2, slug: 'mains', title: 'Mains' },
    menuSection: 'Mains & Desserts',
    price: 22.5,
    prepTime: 18,
    portion: '2 Skewers',
    calories: 610,
    dietaryTag: 'High Protein',
    shortDescription:
      'Char-grilled lamb skewers with cucumber tzatziki and warm pita.',
    description:
      'Oregano-marinated pasture-raised lamb skewers grilled over charcoal, served with cool cucumber dill tzatziki, charred red onion, and warm flatbread.',
    image: '',
    imageAlt: 'Lamb Souvlaki',
    featured: false,
    available: true,
    stockStatus: 'Low Stock',
    addons: [
      { id: 'addon-tzatziki', label: 'Extra Cucumber Tzatziki', price: 1.75 },
      { id: 'addon-pita', label: 'Warm Wood-Fired Pita', price: 2.5 },
    ],
  },
  {
    id: 6,
    slug: 'lemon-olive-oil-cake',
    title: 'Lemon Olive Oil Cake',
    category: { id: 4, slug: 'desserts', title: 'Desserts' },
    menuSection: 'Mains & Desserts',
    price: 8.5,
    prepTime: 8,
    portion: '1 Generous Slice',
    calories: 410,
    dietaryTag: 'Vegetarian',
    shortDescription:
      'Amalfi lemon zest, candied citrus peel, and whipped mascarpone.',
    description:
      'Tender extra-virgin olive oil sponge baked with Amalfi lemon zest, candied citrus peel, and lightly sweetened whipped mascarpone.',
    image: '',
    imageAlt: 'Lemon Olive Oil Cake',
    featured: false,
    available: true,
    stockStatus: 'In Stock',
    addons: [
      { id: 'addon-mascarpone', label: 'Extra Whipped Mascarpone', price: 1.5 },
      { id: 'addon-pistachio', label: 'Crushed Roasted Pistachios', price: 1.25 },
    ],
  },
]
