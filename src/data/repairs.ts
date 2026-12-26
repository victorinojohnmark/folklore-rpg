import type { AreaId } from './areas';

/** What can be fixed in the village, for coins only. It stays fixed, also when the moon turns back. */
export type RepairId = 'lamps' | 'garden' | 'kalesa' | 'fiesta';
export const REPAIRS: Record<RepairId, { name: string; price: number; about: string; done: string; pages: string[] }> = {
  lamps: {
    name: 'Road lamps', price: 40, about: 'Light for the roads. No monster enters the village at night.', done: 'The roads are bright at night.',
    pages: ['You buy oil and new glass. By noon, every lamp stands straight again.', 'Night creatures hate warm light. They will stay out of the village now.'],
  },
  garden: {
    name: 'Village garden', price: 90, about: 'Free herbs and tamarind to pick, after every trip.', done: 'It grows back after every trip.',
    pages: ['You buy seeds, and the neighbors bring their tools. The dry garden is green again!', 'Pick what you need. It is behind the store, and it grows back after every trip.'],
  },
  kalesa: {
    name: 'Old kalesa', price: 150, about: 'A horse carriage. Ride to big places you already reached.', done: 'It waits near the forest road.',
    pages: ['A new wheel, new ropes, and a brave little horse named Kidlat. The kalesa is ready!', 'Ride it to places you already reached. At a campfire outside, whistle, and Kidlat will take you home.'],
  },
  fiesta: {
    name: 'Fiesta flags', price: 300, about: 'Banderitas for the plaza. Just because life is good.', done: 'The plaza is ready for a fiesta.',
    pages: ['Everyone comes out to hang the banderitas. Somebody starts to sing.', 'Nobody remembers when they last had a reason for a fiesta. Today they do.'],
  },
};
/** Said when the last one is fixed. The gift is one more heart. */
export const ALL_FIXED = [
  'The whole village stands in the plaza. Everyone carried something, and everyone helped. This is bayanihan.',
  'The moon can make them forget your name. It cannot take down a lamp that you put up. You gain one more heart!',
];

/** Where the kalesa goes. `when` is a flag the story sets once the player has been there. */
export const RIDES: { label: string; about: string; when: string; to: AreaId; at: string }[] = [
  { label: 'Cave of Lost Paths', about: 'To the door of the cave.', when: 'found-cave', to: 'forest', at: 'from-cave' },
  { label: 'Sleeping Bakawan', about: 'To the edge of the swamp.', when: 'lady-met', to: 'forest', at: 'swamp-edge' },
  { label: 'The Old Balete', about: 'To the door of the hidden city.', when: 'entered-city', to: 'forest', at: 'from-balete' },
  { label: 'House of Apo Ines', about: 'Up the mountain road.', when: 'mountain-started', to: 'mountain', at: 'kalesa-stop' },
  { label: 'Baryo Ulap', about: 'To the weaving village above the clouds.', when: 'found-ulap', to: 'ulap', at: 'kalesa-stop' },
  { label: 'Shell Island', about: 'To the dock. Mang Tomas takes you over the sea.', when: 'coast-started', to: 'coast', at: 'from-sea' },
  { label: 'Stone Circle', about: 'To the stones in the forest.', when: 'room-temple-gate', to: 'forest', at: 'from-ruins' },
];
