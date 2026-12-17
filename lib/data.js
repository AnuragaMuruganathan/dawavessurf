const P = 'https://dawavessurf.com/product/';

export const NAV = [
  ['about', 'About'],
  ['learn', 'Learn'],
  ['lessons', 'Lessons'],
  ['rental', 'Rental'],
  ['gallery', 'Gallery'],
];

export const STEPS = [
  {
    title: 'Board position',
    text: 'Find your stance on the sand.',
    img: 'sand',
    alt: 'Two students practising their stance on boards on the beach while an instructor watches',
  },
  {
    title: 'Wave knowledge',
    text: 'Ride white water with your instructor.',
    img: 'coach',
    alt: 'An instructor standing in the water behind a child riding a small wave',
  },
  {
    title: 'Wave etiquette',
    text: 'Share the line-up safely.',
    img: 'together',
    alt: 'Two young surfers in orange vests riding the same wave side by side',
  },
];

export const LESSONS = [
  { id: 'private-beginner', name: 'Private Beginner', who: 'Private class', unit: 'per person', prices: { 1: 600000, 2: 1100000, 3: 1500000, 5: 2400000 }, deal: true, url: P + 'private-beginner-lessons/', alt: 'A smiling student in an orange vest balancing on her board in white water' },
  { id: 'group-beginner', name: 'Group Beginner', who: '1 instructor, 3 students', unit: 'per person', prices: { 1: 300000, 2: 500000, 3: 600000, 5: 1200000 }, url: P + 'group-beginner-class-1-instructor-3-student/', alt: 'Three students cheering on the beach with Da Waves Surf boards' },
  { id: 'family', name: 'Family Private', who: '1 instructor, 2 students', unit: 'for two people', prices: { 1: 800000, 2: 1400000, 3: 2000000, 5: 3200000 }, url: P + 'family-private-lesson-1-instructor-2-student/', alt: 'Two students side by side holding Da Waves Surf boards on the beach' },
  { id: 'group-intermediate', name: 'Group Intermediate', who: '1 instructor, 2 students', unit: 'per person', prices: { 1: 450000 }, deal: true, url: P + 'group-intermediate-lessons/', alt: 'A surfer in an orange vest riding in front of a green wave' },
  { id: 'private-intermediate', name: 'Private Intermediate', who: 'Private class', unit: 'per person', prices: { 1: 700000 }, deal: true, url: P + 'private-intermediate-lesson/', alt: 'A surfer riding ahead of a breaking wave' },
  { id: 'kids', name: 'ID Surfing Lessons', who: 'Under 10s, 1 teacher, 1 student', unit: 'per person', prices: { 1: 700000 }, url: P + 'id-surfing-lessons/', alt: 'An instructor fastening a leash for a young child on the beach' },
  { id: 'guiding', name: 'Surf Guiding', who: 'Small groups, best spots, every level', deal: true, url: P + 'surf-guiding/', alt: 'A surfer launching off the top of a wave in Bali' },
];

export const INCLUDED = ['2 hours', 'Surf photos', 'Equipment', 'Towel and locker'];

export const RENTAL = [
  { id: 'hour', label: '1 Hour', price: 50000 },
  { id: 'day', label: 'All Day', price: 200000 },
];
export const RENTAL_URL = P + 'board-rental/';

export const GALLERY = [
  ['A student riding white water with one arm up', 1000, 750],
  ['An instructor coaching on the wet sand at low tide', 1000, 750],
  ['A surfer trimming along a small blue wave', 1000, 750],
  ['Three students in orange vests carrying their boards', 1000, 750],
  ['A surfer riding beside an instructor in the water', 1000, 750],
  ['Two surfers waiting for a wave at dusk', 1000, 750],
  ['A young surfer in a yellow vest crouching on a board', 1000, 750],
  ['A large surf class meeting on the beach', 1000, 750],
  ['A student riding while two people cheer behind her', 1000, 750],
  ['A group of friends in orange vests after their lesson', 1000, 750],
  ['A surfer riding as another wave breaks behind him', 1000, 750],
  ['A surfer with his arms out for balance', 1000, 750],
  ['An instructor watching a student stand up', 1000, 750],
  ['A surf class lined up on the sand in pink and orange vests', 1000, 563],
];

// verbatim excerpts from the school's Google reviews
export const REVIEWS = [
  { name: 'Joseph Emmanuel', text: 'Great instructor had our son standing in no time' },
  { name: 'Arissa Hayu Riani', text: 'The staff is super friendly and the location is perfect.' },
  { name: 'Angelika Bermundo', text: 'I had such an amazing experience, I learned so much' },
  { name: 'Rebecca Noland', text: 'Surf board rentals for a good price, nice staff!' },
  { name: 'NaS Ticote', lang: 'fr', text: 'Une magnifique école avec une équipe fantastique.' },
];

export const idr = (n) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(n);
