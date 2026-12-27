/** What the player learned about the creatures of these islands. The stories are real folklore; docs/decisions.md has the sources. */
export interface Page {
  name: string;
  /** Known after winning against an enemy with this picture. */
  beat?: string;
  /** Known once this flag is set. */
  when?: string;
  portrait?: string;
  /** Short advice for this game. */
  tip: string;
  /** What people tell. */
  tale: string[];
}
export const NOTEBOOK: Page[] = [
  { name: 'Aswang', beat: 'aswang', tip: 'Red eyes mean a leap. Step aside, then strike while it rests.', tale: ['"Aswang" is a name for many night creatures. In some places it is a shape-shifter, in others a witch or an eater of the dead.', 'People feared that it could look like any neighbor by day. Salt and garlic were kept close, just in case.'] },
  { name: 'Tiyanak', beat: 'tiyanak', tip: 'Come close, step back, then strike. Or sing it to sleep.', tale: ['It takes the shape of a baby and cries in the forest. Whoever picks it up learns the truth too late.', 'Some also say that it leads travelers off the path, only by crying.'] },
  { name: 'Tikbalang', beat: 'tikbalang', portrait: 'tikbalang', tip: 'It runs very far. Let it hit a wall, then strike.', tale: ['Tall, with the head and legs of a horse. It makes travelers walk in circles. To break the trick, wear your shirt inside out.', 'In some regions it only plays jokes. In others it is dangerous. A hair or spine from its mane is a strong charm.'] },
  { name: 'Santelmo', beat: 'santelmo', tip: 'Strike its flames out of the air. Or greet it with a song.', tale: ['A ball of fire seen over water and swamps. The name comes from Saint Elmo\'s fire, a light that sailors knew.', 'Many say that it is a lost soul, and that you should not follow it.'] },
  { name: 'Manananggal', beat: 'manananggal', tip: 'Hit her lower half, and she will panic.', tale: ['At night her upper body flies away and leaves the legs behind. Many stories about her come from the Visayas.', 'Put salt, garlic or ash on the lower half, and she cannot join it again. If the sun finds her like that, it is her end.'] },
  { name: 'Sigbin', beat: 'sigbin', tip: 'Raised ears mean two jumps, one after the other.', tale: ['A creature from Visayan stories. It walks backwards with its head between its legs, and it smells terrible.', 'Nobody agrees on its shape. Some say a goat without horns, others something much stranger.'] },
  { name: 'Kapre', beat: 'kapre', portrait: 'kapre', tip: 'Leave the red circle before he lands, then strike while he rests.', tale: ['A dark, hairy giant who sits in big old trees and smokes a cigar. At night you see only the glow.', 'He is not always cruel. In some stories he follows one person for years, as a friend.'] },
  { name: 'Siyokoy', beat: 'siyokoy', portrait: 'siyokoy', tip: 'He throws water, then jumps. Then he rests.', tale: ['A man of the sea with scales, webbed hands and sharp teeth. Unlike the Sirena, he is no friend of people.'] },
  { name: 'Berberoka', beat: 'berberoka', tip: 'It fears crabs. Keep one in your bag.', tale: ['A water ogre from Apayao, Abra and Ilocos Norte. It drinks a pond dry, and people come to pick up the fish.', 'Then it lets all the water back in. They say that it is afraid of crabs.'] },
  { name: 'Buwaya', beat: 'buwaya', portrait: 'buwaya', tip: 'Nothing reaches it under water. Wait for its bite.', tale: ['The crocodile. In many places people respected it like an ancestor, and asked before they crossed a river.', 'Some gave it rice, and it was wrong to harm one without a reason.'] },
  { name: 'Bakunawa', beat: 'bakunawa', portrait: 'bakunawa', tip: 'Noise brings it down. Strike the bright gongs.', tale: ['A great serpent that rises from the sea to swallow the moon. That is why the moon turns dark.', 'People ran outside with pots, pans and gongs, and shouted until it gave the moon back.'] },
  { name: 'Nuno sa Punso', when: 'nuno-blessing', tip: 'Greet every small mound. It costs nothing.', tale: ['An old one who lives in a small mound of earth. Step on his house, and you may become sick.', 'So people say "tabi-tabi po", which means "excuse me, please", when they pass.'] },
  { name: 'White Lady', when: 'lady-met', portrait: 'white-lady', tip: 'Listen first. She hears everything that cries.', tale: ['Many towns have a story about a woman in white on a dark road. Most say that she waits for someone.'] },
  { name: 'Engkanto', when: 'met-engkantada', portrait: 'engkantada', tip: 'Be polite, and never eat their food.', tale: ['People of the unseen world. Where we see an old balete tree, they have a palace.', 'Whoever eats their food cannot go home. Some say it has no salt, and that is how you know.'] },
  { name: 'Sirena', when: 'sirena-met', portrait: 'sirena', tip: 'Talk to her. She knows the tide.', tale: ['Half woman, half fish. In some stories her song pulls sailors into the deep. In others she guards the water.'] },
  { name: 'Omen bird', when: 'promise-bird-2', tip: 'It sings on the old tree in Baryo Ulap, before sunset.', tale: ['Long ago, Tagalog travelers watched for a bird they called tigmamanukan. It told them to go on, or to turn back.', 'Which side was the lucky one? The old books do not agree.'] },
];
