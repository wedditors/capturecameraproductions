// Every film is a YouTube video on the Capture Camera channel.
// To add one: put its 800x450 poster in public/media/poster/<id>.webp and add a line here.
export const CATEGORIES = ['Commercials', '3D animation', 'Corporate and events', 'Resorts and real estate', 'E-commerce'];

// The films behind the star: a small mix that turns with the scroll. Any id from the list below.
const PICKS = [['U1UMn5SKw34', 'Gym'], ['MX1htcFoDxQ', '3D animation'], ['JzofaBXv6Ug', 'Travel'], ['39hZOX_gBDY', 'Colour grading'], ['opje4LjHc-0', 'Gym']];

export const FILMS = [
  ['MX1htcFoDxQ', 'Kora Strom Headphones', 1],
  ['U1UMn5SKw34', 'Fitness Nation', 0],
  ['JzofaBXv6Ug', 'Holistic Resort, Kerala', 3],
  ['b88akCOruZ0', 'Kora 3D Earphones', 1],
  ['B3PVfGK5rmg', 'Cafe Coffee', 0],
  ['GOAVtxewMLM', 'Bouge Asticou', 2],
  ['FE_sxDPWt1g', 'Kampai Japanese Restaurant', 0],
  ['DK1AD4t8UdE', 'Kora 3D Smartwatch', 1],
  ['Pl7bJyDanjo', 'Maple Outhomes, Jibhi', 3],
  ['gek0TH6VbQA', 'St Martha’s Brasserie', 0],
  ['sw2m4cVuifA', 'TeakWood Leather Bag, film 2', 4],
  ['RS-s2aTiQfI', 'Sparta Trainer Promo', 2],
  ['fm1kPY5DofI', 'PiSquared', 0],
  ['Lc6otfdAFDY', 'Shivadya Karjan Resort, Manali', 3],
  ['qjzQjqfGOC8', 'Défi FSS Teaser', 2],
  ['jMM987WsTtw', 'Margarita', 0],
  ['bt_x-vwk2Eg', 'Super Shelf', 4],
  ['opje4LjHc-0', 'FITnFAB Women’s Fitness Club', 0],
  ['-hkyi_c4MpY', 'Festival des sucres', 2],
  ['ndAJff7S1Bs', 'Back to Brooklyn', 0],
  ['39hZOX_gBDY', 'Fitness Talk 1', 2],
  ['VbnVVyL8d-c', '19 Hardy Court, Lucan', 3],
  ['75eEuXehk4Q', 'Groomd Trailer', 0],
  ['kfUYo3PQa8s', 'Dry Fruits', 4],
  ['WtRl3pUBCJM', 'Défi FSS', 2],
  ['B5rj7INHi1c', 'Anabella’s Kitchen and Lounge', 0],
  ['U1-zeT-D2Ho', 'TeakWood Leather Bag, film 1', 4],
  ['-GqvovbAjts', 'Fitness Talk 2', 2],
  ['l7MNiGOkHeQ', 'Défi: Application of Knowledge', 2],
].map(([id, title, cat]) => ({ id, title, cat, poster: `./media/poster/${id}.webp` }));

export const FEATURED = PICKS.map(([id, label]) => ({ ...FILMS.find((f) => f.id === id), label }));
