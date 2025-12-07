const adjectives = ['Cool', 'Happy', 'Swift', 'Brave', 'Calm', 'Epic', 'Gentle', 'Jolly'];
const nouns = ['Tiger', 'Falcon', 'Wolf', 'Dragon', 'Eagle', 'Shark', 'Phoenix', 'Lion'];

export function generateChatId() {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const number = Math.floor(Math.random() * 900) + 100; // 100-999
  return `${adj}-${noun}-${number}`.toLowerCase();
}