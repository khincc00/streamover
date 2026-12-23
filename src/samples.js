// Fake events for testing overlays without going live.
const TEST_GIFTS = [
  { name: 'Rose', diamonds: 1, count: 5 },
  { name: 'Doughnut', diamonds: 30, count: 1 },
  { name: 'Corgi', diamonds: 299, count: 1 },
  { name: 'Galaxy', diamonds: 1000, count: 1 },
];
let testGiftTurn = 0;
export const SAMPLES = {
  chat: () => ({
    type: 'chat',
    user: { uniqueId: 'budi_test', nickname: 'Budi', avatar: '' },
    text: 'Halo, ini pesan tes dari panel kontrol!',
  }),
  // Each test gift is worth more than the last (then starts over), so every gift tier of the
  // gamer overlay can be seen without going live: common, rare, epic, legendary.
  gift: () => ({
    type: 'gift',
    user: { uniqueId: 'sari_test', nickname: 'Sari', avatar: '' },
    gift: { image: '', ...TEST_GIFTS[testGiftTurn++ % TEST_GIFTS.length] },
  }),
  // A burst of taps from one viewer, for the top tap board.
  like: () => ({
    type: 'like',
    user: { uniqueId: 'tap_test', nickname: 'Tap Tester', avatar: '' },
    count: 30,
  }),
  follow: () => ({
    type: 'follow',
    user: { uniqueId: 'andi_test', nickname: 'Andi', avatar: '' },
  }),
  share: () => ({
    type: 'share',
    user: { uniqueId: 'rina_test', nickname: 'Rina', avatar: '' },
  }),
  join: () => ({
    type: 'join',
    user: { uniqueId: 'joko_test', nickname: 'Joko', avatar: '' },
  }),
  // A chat message that asks for a song, so the request list can be tested without going live.
  request: () => ({
    type: 'chat',
    user: { uniqueId: 'req_test', nickname: 'Penonton Tes', avatar: '' },
    text: '!req Jupiter - dustbox',
  }),
};
