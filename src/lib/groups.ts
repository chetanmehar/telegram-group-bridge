export type Group = { id: string; name: string; members: number; active: boolean };

const NAMES = ["Deals & Offers 🔥", "Crypto Trading 💰", "Movies Hub 🎬", "Game Zone 🎮", "Airdrop Update 🎁", "Telegram Tools ⚙️", "Tech News 📱", "Music Lovers 🎵", "Study Group 📚", "Fitness Club 💪", "Travel Buddies ✈️", "Food Corner 🍔"];

export const SAMPLE_GROUPS: Group[] = Array.from({ length: 60 }, (_, i) => ({
  id: `-100${1000000 + i}`,
  name: i < NAMES.length ? NAMES[i]! : `${NAMES[i % NAMES.length]!.split(" ")[0]} Group ${i + 1}`,
  members: Math.max(1200, 256840 - i * 4321),
  active: i % 9 !== 8,
}));

export function toCsv(groups: Group[]) {
  return ["id,name,members,active", ...groups.map((g) => `${g.id},"${g.name.replace(/"/g, '""')}",${g.members},${g.active}`)].join("\n");
}

export function fromCsv(text: string): Group[] {
  return text.split(/\r?\n/).slice(1).filter(Boolean).flatMap((line) => {
    const m = line.match(/^([^,]+),"?(.*?)"?,(\d+),(true|false)$/);
    return m ? [{ id: m[1]!, name: m[2]!.replace(/""/g, '"'), members: Number(m[3]), active: m[4] === "true" }] : [];
  });
}
