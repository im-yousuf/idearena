/**
 * Inventory Quest (PRD §9.17) — lists and dictionaries.
 * Add, remove, find and count backpack items to complete quests.
 */
export const INVENTORY_QUEST_LEVELS = [
  { number: 1, title: 'First Item', difficulty: 'Easy', mode: 'blocks', xp: 50, targetLines: 5, hints: ['Create a list of items.', 'Use .append() to add an item.'], solution: 'backpack = []\nbackpack.append("potion")\nprint(backpack)' },
  { number: 2, title: 'Count Items', difficulty: 'Easy', mode: 'blocks', xp: 60, targetLines: 6, hints: ['Use len() to count list items.', 'Print the count.'], solution: 'backpack = ["potion", "torch", "map"]\nprint(len(backpack))' },
  { number: 3, title: 'Find Item', difficulty: 'Easy', mode: 'blocks', xp: 75, targetLines: 7, hints: ['Use "in" to check if an item exists.', 'Print True or False.'], solution: 'backpack = ["potion", "torch", "map"]\nprint("torch" in backpack)' },
  { number: 4, title: 'Remove Item', difficulty: 'Medium', mode: 'arrange', xp: 85, targetLines: 8, hints: ['Use .remove() to take an item out.', 'Print the updated list.'], solution: 'backpack = ["potion", "torch", "map"]\nbackpack.remove("torch")\nprint(backpack)' },
  { number: 5, title: 'Item Counts', difficulty: 'Medium', mode: 'arrange', xp: 90, targetLines: 10, hints: ['Use a dictionary to count each item type.', 'Loop through the list and update counts.'], solution: 'items = ["potion", "potion", "torch"]\ncounts = {}\nfor item in items:\n    counts[item] = counts.get(item, 0) + 1\nprint(counts)' },
  { number: 6, title: 'Quest Check', difficulty: 'Medium', mode: 'arrange', xp: 95, targetLines: 12, hints: ['Check if the backpack has all quest items.', 'Use "all()" with a generator.'], solution: 'backpack = ["potion", "torch", "map", "key"]\nquest = ["potion", "key"]\nprint(all(item in backpack for item in quest))' },
  { number: 7, title: 'Sort Backpack', difficulty: 'Hard', mode: 'type', xp: 110, targetLines: 14, hints: ['Sort the list alphabetically.', 'Use .sort() or sorted().'], solution: 'backpack = ["map", "potion", "torch"]\nbackpack.sort()\nprint(backpack)' },
  { number: 8, title: 'Item Values', difficulty: 'Hard', mode: 'type', xp: 120, targetLines: 16, hints: ['Store item values in a dictionary.', 'Sum the values of items in the backpack.'], solution: 'values = {"potion": 50, "torch": 30, "map": 20}\nbackpack = ["potion", "torch"]\ntotal = sum(values[item] for item in backpack)\nprint(total)' },
  { number: 9, title: 'Trade', difficulty: 'Hard', mode: 'type', xp: 130, targetLines: 18, hints: ['Remove one item and add another.', 'Use .remove() and .append().'], solution: 'backpack = ["potion", "torch", "map"]\nbackpack.remove("torch")\nbackpack.append("sword")\nprint(backpack)' },
  { number: 10, title: 'Quest Master', difficulty: 'Hard', mode: 'type', xp: 150, targetLines: 25, hints: ['Complete a multi-step inventory quest.', 'Add, remove, count, and check items.'], solution: 'backpack = []\nbackpack.append("potion")\nbackpack.append("torch")\nprint(len(backpack))' },
]

export const INVENTORY_QUEST_TOTAL_LEVELS = INVENTORY_QUEST_LEVELS.length

export function getInventoryQuestLevel(number) {
  return INVENTORY_QUEST_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildInventoryQuestPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'inventory-quest',
    gameConfig: { level: level.number },
  })
}

export function evaluateInventoryQuestStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
