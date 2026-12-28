/**
 * Gatekeeper (PRD §9.3) — conditions.
 * Write rules that decide who passes the castle gate.
 * Levels: one rule, if-else, several branches, and/or.
 * Every visitor must be sorted correctly.
 */

const v = (name, age, ticket, vip, member, guard, expected) => ({
  name,
  age,
  ticket,
  vip,
  member,
  guard,
  expected,
})

export const GATEKEEPER_LEVELS = [
  {
    number: 1,
    title: 'Age Check',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 2,
    rule: 'Admit visitors aged 18 or older.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Maya', 19, false, false, false, false, true),
      v('Leo', 16, false, false, false, false, false),
      v('Sam', 18, false, false, false, false, true),
      v('Ana', 12, false, false, false, false, false),
      v('Ben', 30, false, false, false, false, true),
    ],
    hints: [
      'The rule only looks at age. Which comparison checks "18 or older"?',
      'Use >= so that age 18 is allowed too.',
      'Write return age >= 18 inside the gate function.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    return age >= 18',
  },
  {
    number: 2,
    title: 'Ticket Please',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 2,
    rule: 'Admit visitors who have a ticket.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Nora', 22, true, false, false, false, true),
      v('Eli', 15, false, false, false, false, false),
      v('Uma', 31, true, false, false, false, true),
      v('Ravi', 9, false, false, false, false, false),
      v('Kai', 40, false, true, true, false, false),
    ],
    hints: [
      'The rule only checks the ticket. Which value is True when a visitor has a ticket?',
      'Return the ticket value directly — no comparison is needed.',
      'Write return ticket inside the gate function.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    return ticket',
  },
  {
    number: 3,
    title: 'Members Only',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 2,
    rule: 'Admit members only.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Aria', 28, true, false, true, false, true),
      v('Omar', 35, true, false, false, true, false),
      v('Zoe', 67, false, true, true, false, true),
      v('Tan', 14, true, false, false, false, false),
      v('Lin', 52, false, false, true, false, true),
    ],
    hints: [
      'Only membership matters in this level, no matter the age or ticket.',
      'The member parameter is already True or False.',
      'Write return member inside the gate function.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    return member',
  },
  {
    number: 4,
    title: "Guard's Pass",
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 5,
    rule: 'Guards always pass. Everyone else needs a ticket.',
    visitors: [
      v('Ivo', 30, false, false, false, true, true),
      v('Mira', 30, true, false, false, false, true),
      v('Nia', 30, false, false, false, false, false),
      v('Oren', 20, true, false, false, true, true),
      v('Pia', 17, false, false, false, false, false),
      v('Rex', 50, false, false, true, false, false),
    ],
    hints: [
      'Guards get in even without a ticket, so check guard first.',
      'Use if guard: return True, then else: return ticket.',
      'Put the lines in this order: def gate(...), if guard:, return True, else:, return ticket.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if guard:\n        return True\n    else:\n        return ticket',
  },
  {
    number: 5,
    title: 'Three Branches',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 90,
    targetLines: 9,
    rule: 'Guards and VIPs always pass. Anyone else aged 18 or older passes with a ticket. Everyone else is stopped.',
    visitors: [
      v('Sia', 22, false, true, false, false, true),
      v('Tobi', 22, true, false, false, false, true),
      v('Umar', 17, true, false, false, false, false),
      v('Vera', 17, false, false, false, true, true),
      v('Wes', 40, false, false, true, false, false),
      v('Xena', 18, true, false, false, false, true),
    ],
    hints: [
      'Guards and VIPs pass first, before checking age or tickets.',
      'After those two checks, use elif age >= 18 and ticket: to join two conditions.',
      'Use if guard:, elif vip:, elif age >= 18 and ticket:, then else:.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if guard:\n        return True\n    elif vip:\n        return True\n    elif age >= 18 and ticket:\n        return True\n    else:\n        return False',
  },
  {
    number: 6,
    title: 'Family Entry',
    difficulty: 'Medium',
    mode: 'type',
    xp: 95,
    targetLines: 6,
    rule: 'Admit anyone with a ticket. Members also pass if they are aged 10 or older.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Yara', 14, false, false, true, false, true),
      v('Zane', 9, false, false, true, false, false),
      v('Abel', 9, true, false, false, false, true),
      v('Bea', 10, false, false, true, false, true),
      v('Cy', 30, false, false, false, false, false),
      v('Dee', 25, true, false, true, false, true),
    ],
    hints: [
      'A ticket is enough on its own; membership only works from age 10 up.',
      'Combine the member rule with and: member and age >= 10.',
      'Use if ticket: return True, then if member and age >= 10: return True, then return False.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if ticket:\n        return True\n    if member and age >= 10:\n        return True\n    return False',
  },
  {
    number: 7,
    title: 'And / Or',
    difficulty: 'Medium',
    mode: 'type',
    xp: 100,
    targetLines: 6,
    rule: 'Admit VIPs and guards. Also admit anyone aged 12 or older who has a ticket or is a member.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Eze', 10, true, false, false, false, false),
      v('Fay', 12, true, false, false, false, true),
      v('Gus', 11, false, false, true, false, false),
      v('Hana', 30, false, true, false, false, true),
      v('Ian', 40, false, false, true, false, true),
      v('Jo', 16, false, false, false, true, true),
      v('Kit', 10, false, false, false, false, false),
    ],
    hints: [
      'VIPs and guards pass with or. The age rule combines age with a ticket OR membership.',
      'Use age >= 12 and (ticket or member) — the brackets keep the age check attached to both options.',
      'Return True for vip or guard first, then check age >= 12 and (ticket or member), otherwise False.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if vip or guard:\n        return True\n    if age >= 12 and (ticket or member):\n        return True\n    return False',
  },
  {
    number: 8,
    title: 'Night Gate',
    difficulty: 'Hard',
    mode: 'type',
    xp: 120,
    targetLines: 10,
    rule: 'Guards and VIPs always enter. Under 12s need a member with them. Ages 12–17 need a ticket and a member. Ages 18–64 need a ticket or membership. Ages 65+ enter free.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Lia', 8, true, false, false, false, false),
      v('Max', 8, false, false, true, false, true),
      v('Ned', 15, true, false, true, false, true),
      v('Ola', 15, true, false, false, false, false),
      v('Pia', 15, false, false, true, false, false),
      v('Quin', 30, false, false, false, false, false),
      v('Ray', 30, true, false, false, false, true),
      v('Sue', 30, false, false, true, false, true),
      v('Tom', 70, false, false, false, false, true),
      v('Uri', 12, true, false, true, false, true),
      v('Val', 65, false, false, false, false, true),
      v('Ward', 18, false, false, false, false, false),
      v('Xan', 64, false, false, false, false, false),
    ],
    hints: [
      'Check the special cases first: guards/VIPs, then children, then teenagers, then seniors.',
      'Age ranges use < and >=. “Under 12” is age < 12; “12–17” is age < 18 after that check.',
      'Build the six branches with if/elif/else and return early in each branch.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if guard or vip:\n        return True\n    if age < 12:\n        return member\n    if age < 18:\n        return ticket and member\n    if age >= 65:\n        return True\n    return ticket or member',
  },
  {
    number: 9,
    title: 'Royal Court',
    difficulty: 'Hard',
    mode: 'type',
    xp: 135,
    targetLines: 10,
    rule: 'VIPs always enter. Guards enter if aged 18 or older. Anyone under 18 needs both a ticket and a member. Ages 18–64 need a ticket or membership. Ages 65+ enter free.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Yan', 17, true, false, true, false, true),
      v('Zed', 17, false, false, true, false, false),
      v('Ami', 10, true, false, true, false, true),
      v('Bo', 10, true, false, false, false, false),
      v('Cal', 20, false, false, false, true, true),
      v('Dot', 16, false, false, false, true, false),
      v('Eve', 30, true, false, false, false, true),
      v('Fin', 30, false, false, true, false, true),
      v('Gil', 30, false, false, false, false, false),
      v('Hal', 66, false, false, false, false, true),
      v('Ivy', 5, false, true, false, false, true),
      v('Jay', 18, false, false, false, false, false),
      v('Kim', 64, false, false, false, false, false),
    ],
    hints: [
      'Someone can be a guard but still too young — check guard and age together.',
      'The under-18 rule comes before the adult rule so age 16 with a guard badge is still stopped without a ticket and member.',
      'Order the checks: vip, guard and age >= 18, age < 18, age >= 65, then ticket or member.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if vip:\n        return True\n    if guard and age >= 18:\n        return True\n    if age < 18:\n        return ticket and member\n    if age >= 65:\n        return True\n    return ticket or member',
  },
  {
    number: 10,
    title: 'Master Gate',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 12,
    rule: 'VIPs always enter. Guards enter if aged 18 or older. Under 12s need a member. Ages 12–17 need both a ticket and a member. Ages 18–64 need a ticket or membership. Ages 65+ enter free.',
    starterCode: '# Define gate(age, ticket, vip, member, guard) to return True to admit and False to stop.\ndef gate(age, ticket, vip, member, guard):\n    return False\n',
    visitors: [
      v('Lou', 6, false, false, true, false, true),
      v('Mia', 6, true, false, false, false, false),
      v('Neo', 14, true, false, true, false, true),
      v('Oli', 14, true, false, false, false, false),
      v('Pax', 14, false, false, true, false, false),
      v('Qi', 20, false, false, false, false, false),
      v('Rae', 20, true, false, false, false, true),
      v('Sol', 20, false, false, true, false, true),
      v('Tau', 20, false, false, false, true, true),
      v('Uma', 15, false, false, false, true, false),
      v('Vic', 70, false, false, false, false, true),
      v('Wes', 64, false, false, false, false, false),
      v('Xia', 11, false, true, false, false, true),
      v('Yul', 12, true, false, true, false, true),
    ],
    hints: [
      'There are six cases. Handle the easy always/young checks before the age-band rules.',
      'Under 12 only checks member; 12–17 checks ticket and member; 18–64 checks ticket or member.',
      'Use early returns for vip, guard with age, under 12, under 18, 65+, then return ticket or member.',
    ],
    solution: 'def gate(age, ticket, vip, member, guard):\n    if vip:\n        return True\n    if guard and age >= 18:\n        return True\n    if age < 12:\n        return member\n    if age < 18:\n        return ticket and member\n    if age >= 65:\n        return True\n    return ticket or member',
  },
]

export const GATEKEEPER_TOTAL_LEVELS = GATEKEEPER_LEVELS.length

export function getGatekeeperLevel(number) {
  return GATEKEEPER_LEVELS.find((l) => l.number === Number(number)) || null
}

export function getGatekeeperVisitorAttrs(visitor) {
  return {
    age: visitor.age,
    ticket: Boolean(visitor.ticket),
    vip: Boolean(visitor.vip),
    member: Boolean(visitor.member),
    guard: Boolean(visitor.guard),
  }
}

export function buildGatekeeperPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'gatekeeper',
    gameConfig: {
      visitors: (level.visitors || []).map((visitor) => ({
        ...getGatekeeperVisitorAttrs(visitor),
        name: visitor.name,
        expected: Boolean(visitor.expected),
      })),
    },
  })
}

export function evaluateGatekeeperStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
