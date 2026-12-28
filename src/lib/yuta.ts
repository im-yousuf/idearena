/**
 * Rule-based Yuta tutor for Phase 1 (PRD §7).
 * - Clearly states it is an AI.
 * - Stays on programming; redirects off-topic questions.
 * - Never judges correctness against tests (tests decide correctness).
 * - Admits uncertainty instead of inventing an answer.
 * - Never receives or uses names or usernames.
 * - Offers a Report button in the UI.
 */

export type TutorMessage = { from: 'yuta' | 'you'; text: string; mood?: 'teaching' | 'thinking' | 'curious' }

const PROGRAMMING_TERMS = /\b(python|print|input|int|float|str|bool|string|number|variable|assign|loop|for|while|if|else|elif|and|or|not|range|list|dict|index|indent|syntax|quote|comma|error|traceback|code|line|return|function|def|parameter|argument|operator|remainder|modulo|test|output|run|program|comment|order|value|true|false|condition|conditional|gate|gatekeeper|visitor|oracle|predict|streak|sorter|bin|convert|conversion|trace|vault|dial|move|turn_left|turn_right|turn|maze|gem|flag|wall|robot|plant|water|harvest|is_dry|farm|crop|soil|seed|dry|wet|field|bridge|plank|span|island|place_span|drop_plank|cross_island|drone|parcel|rooftop|pad|battery|deliver|fly_to|drop_parcel|forge|password|rule|is_strong|uppercase|lowercase|digit|symbol|isupper|islower|isdigit|isalpha|banned|any|all)\b|%|>=|<=|==|\+/i

export const YUTA_INTRO: TutorMessage = {
  from: 'yuta',
  mood: 'teaching',
  text: "Hi! I'm Yuta, an AI Python study buddy. I can explain the current idea, give another example, or help you read an error — I won't tell you if your code passes the tests. That's what Check is for!",
}

export function yutaReply(question: string, context: { concept: string; errorType?: string }): TutorMessage {
  const q = question.trim()
  if (!q) return { from: 'yuta', mood: 'thinking', text: "I'm not sure what you'd like to look at — try asking about a line of code or an error message." }

  if (!PROGRAMMING_TERMS.test(q)) {
    return {
      from: 'yuta',
      mood: 'curious',
      text: "I'm an AI tutor that only helps with Python and coding. I can't help with that topic, but I'm happy to look at a line of code or explain an error. If I ever seem off, use the Report button.",
    }
  }

  const lower = q.toLowerCase()

  if (context.errorType || /error|traceback|why.*(crash|break|stop)/.test(lower)) {
    const type = context.errorType || 'the error'
    return {
      from: 'yuta',
      mood: 'thinking',
      text: `Let's read ${type} together. Find the line number in the original error, then check the spelling, quotes, brackets and indentation on that line. Python usually points close to where it got confused. If you paste the exact error text, I can explain what that error type means. I don't judge whether your solution passes tests — I only help you understand the message.`,
    }
  }

  if (/indent|spaces|tab/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'Indentation tells Python which lines belong inside an if, for or while block. Use 4 spaces for each level. Lines with the same indentation belong to the same block; dedent to leave the block.',
    }
  }

  if (/password|is_strong|isupper|islower|isdigit|isalpha|uppercase|lowercase|symbol|banned|forge/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'In Password Forge, write is_strong(pw) to return one True or False for the whole password. len(pw) checks the length, and any(c.isdigit() for c in pw), any(c.isupper() for c in pw) and any(c.islower() for c in pw) check for a digit, an uppercase letter or a lowercase letter. Combine every check with and in the return line. For banned words, use all(word not in pw.lower() for word in banned). Use made-up passwords only, and let Run show which rules match.',
    }
  }

  if (/bridge|plank|span|island|place_span|drop_plank|cross_island/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'In Bridge Builder, define place_span(length, kind="wood") once. Inside it, loop for i in range(length): and call drop_plank(kind); add return length when the level asks for the total. Then call place_span(...) for each gap and cross_island() to move to the next gap. A parameter lets the same function build wood or stone, and a default value lets callers leave kind out. Run shows how much of the bridge is built.',
    }
  }

  if (/drone|parcel|rooftop|battery|deliver|fly_to|drop_parcel/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'In Drone Delivery, deliver(rooftop, parcel) is your reusable function: it calls fly_to(rooftop) and then drop_parcel(parcel). Call deliver(...) once for every parcel. Flying between pads costs battery equal to the distance between them, so visit pads from left to right and drop all parcels for the same pad before moving on. Run shows which parcels arrived and how much battery is left.',
    }
  }

  if (/function|def |return|parameter|argument/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'A function is a reusable block of code. def name(parameters): defines it, the indented lines are its body, and return sends a value back to the caller. Call it by writing name(values). Parameters can have defaults, like def add(a, b=5):, so the caller may leave b out when calling add(2).',
    }
  }

  if (/print|comma|output|line/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'Each print() call writes one line. Text goes in quotation marks, and a comma between values inside print() puts a space between them on that same line. What do you expect the line to look like?',
    }
  }

  if (/variable|assign|=\b|store|name/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'A variable is a name that holds a value. The = sign stores the value on the right into the name on the left. After that you can use the name in print() or in calculations.',
    }
  }

  if (/input|int\(|convert|type|str|float/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'input() always returns text (a str). If you want to do arithmetic with it, wrap it in int(...) to make a whole number, or float(...) for a decimal. Adding two strings joins them; adding two numbers adds their values.',
    }
  }

  if (context.concept === 'farm_bot' || /farm|plant|water|harvest|is_dry|crop|soil|seed|field/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'In Farm Bot, move() and the turn commands walk Yuta around the field. plant() works on bare soil (.), water() works on a dry seed (s), and harvest() works on a watered crop (w). is_dry() returns True only on a dry seed, so if is_dry(): with an indented water() avoids over-watering. The goal is met when every tile matches the target field — Run shows what happened, I only coach.',
    }
  }

  if (/if|else|condition|compare|>=|<=|==|\band\b|\bor\b|%/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'An if statement checks a condition that is True or False. Use == to compare, >= and <= to include the boundary, and and / or to combine checks. The indented lines under if run only when the condition is True; else runs otherwise.',
    }
  }

  if (/move|turn|maze|gem|flag|wall|robot/.test(lower)) {
    return {
      from: 'yuta',
      mood: 'teaching',
      text: 'In Robot Maze, move() walks one tile in the direction Yuta faces. turn_left() and turn_right() rotate in place without moving. A for-loop such as for _ in range(3): with an indented move() repeats that command three times. Collect every gem before stepping on the flag. I only coach — Run shows what actually happened.',
    }
  }

  if (/example|another|show|help/.test(lower)) {
    const examples: Record<string, string> = {
      print_sequence: 'Here is a small example of sequence:\nprint("One")\nprint("Two") — each call makes a new line.',
      variables: 'Here is a small example of variables:\nscore = 3\nscore = score + 1\nprint(score) — the name score now holds 4.',
      input_types: 'Here is a small example of converting input:\nage = int(input("Age? "))\nprint(age + 1) — int() turns the text into a number first.',
      conditions: 'Here is a small example of a condition:\nn = 10\nif n >= 10:\n    print("big")\nelse:\n    print("small") — remember the 4 spaces.',
      reading_code: 'Here is a small example to trace in your head:\nx = 2\ny = x + 3\nx = 1\nprint(x, y) — y remembered 5 from the first x, so this prints 1 5.',
      debugging: 'Here is a small example of reading a bug:\nname = "Yuta"\nprint("Hi " + name) — check the spelling of every name, then the quotes and brackets on the line the error points to.',
      program_flow: 'Here is a small example of program order:\nprint("One")\nprint("Two") — Python runs each line from top to bottom unless a loop or function changes the order.',
      syntax: 'Here is a small example of syntax:\nprint("Hello") — text needs quotes and the bracket must close on the same call.',
      robot_maze: 'Here is a small example of repeating moves:\nfor _ in range(3):\n    move() — that walks forward three tiles. Indent the repeated line with 4 spaces.',
      farm_bot: 'Here is a small example of tending three tiles:\nfor _ in range(3):\n    move()\n    plant()\n    water()\n    harvest() — 4-space indentation keeps all four commands inside the loop.',
      functions: 'Here is a small example of a function with a parameter and a return value:\ndef double(n):\n    return n * 2\n\nprint(double(4)) — double takes 4, returns 8, and print shows 8. Call double(5) to reuse it.',
      strings: 'Here is a small example of checking a string:\npw = "Abc123"\nprint(len(pw) >= 6) — len(pw) is 6, so this prints True. String methods like pw.isupper() or c.isdigit() check single characters.',
    }
    return { from: 'yuta', mood: 'teaching', text: examples[context.concept] || examples.print_sequence }
  }

  return {
    from: 'yuta',
    mood: 'thinking',
    text: "I'm not completely sure which part you mean. Could you point to the line or paste the error you're seeing? I'm an AI, so if I misunderstand, please tap Report.",
  }
}
