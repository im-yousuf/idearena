/**
 * Shared Python execution harness for browser Pyodide and server-side verification.
 * Both run the exact same WASM Python in an isolated worker so feedback matches everywhere.
 */

export const HARNESS_PY = String.raw`
import builtins
import contextlib
import io
import json
import sys
import traceback

_BLOCKED = {"js", "pyodide_js", "micropip", "socket", "subprocess", "urllib", "requests", "http", "importlib", "ctypes", "sys", "inspect", "os", "pathlib", "shutil"}
_REAL_IMPORT = builtins.__import__

def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split(".")[0]
    if root in _BLOCKED:
        raise ImportError("Importing '" + root + "' is not allowed in IDEArena.")
    return _REAL_IMPORT(name, globals, locals, fromlist, level)

builtins.__import__ = _safe_import

def _run_user(code, stdin_text):
    lines = iter(str(stdin_text or "").splitlines())
    def _input(prompt=""):
        try:
            return next(lines)
        except StopIteration:
            raise EOFError("No more input. Add the values your program asks for in the Input box.")
    builtins.input = _input
    buf = io.StringIO()
    ns = {"__name__": "__main__"}
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        exec(compile(code, "submission.py", "exec"), ns)
    return buf.getvalue(), ns

_FRIENDLY = {
    "SyntaxError": "Python couldn't read a line of code — check quotes, brackets or punctuation.",
    "IndentationError": "Indentation doesn't line up — lines inside if, for or while need 4 extra spaces.",
    "NameError": "That name isn't defined yet — check its spelling or give it a value first.",
    "TypeError": "This operation doesn't work with those types — try int() or str().",
    "ValueError": "The value has the right type but can't be used here — check what you typed.",
    "EOFError": "Your program asked for more input than was provided — add values in the Input box.",
    "ZeroDivisionError": "You can't divide by zero — change the divisor.",
    "ImportError": "That module isn't available in the IDEArena sandbox.",
}

def _friendly(error_type, message):
    tip = _FRIENDLY.get(error_type, "Read the original error below and check the line it points to.")
    return {"type": error_type, "message": message, "tip": tip}

class _GameWin(BaseException):
    pass

class _GameFail(Exception):
    pass

_DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0)]
_DIR_NAMES = ["East", "South", "West", "North"]

def _run_maze(code, config):
    rows = config.get("rows", [])
    start = config.get("start", {"row": 0, "col": 0, "dir": 0})
    state = {"row": int(start["row"]), "col": int(start["col"]), "dir": int(start.get("dir", 0)), "steps": 0}
    gems = set()
    flag = None
    for r, line in enumerate(rows):
        for c, tile in enumerate(line):
            if tile == "G":
                gems.add((r, c))
            elif tile == "F":
                flag = (r, c)
    total_gems = len(gems)
    frames = []

    def _snapshot(lineno):
        return {
            "line": int(lineno),
            "row": state["row"],
            "col": state["col"],
            "dir": state["dir"],
            "gemsLeft": len(gems),
            "steps": state["steps"],
        }

    def _trace(frame, event, arg):
        if frame.f_code.co_filename == "submission.py" and event == "line":
            frames.append(_snapshot(frame.f_lineno))
        return _trace

    def move():
        state["steps"] += 1
        if state["steps"] > 150:
            raise _GameFail("Yuta ran out of energy! Check for an endless loop or extra moves.")
        dr, dc = _DIRS[state["dir"]]
        nr, nc = state["row"] + dr, state["col"] + dc
        if nr < 0 or nc < 0 or nr >= len(rows) or nc >= len(rows[nr]) or rows[nr][nc] == "#":
            raise _GameFail("Yuta bumped into a wall while facing " + _DIR_NAMES[state["dir"]] + ". Try turn_left() or turn_right().")
        state["row"], state["col"] = nr, nc
        gems.discard((nr, nc))
        if flag == (nr, nc) and not gems:
            raise _GameWin()

    def turn_left():
        state["steps"] += 1
        state["dir"] = (state["dir"] + 3) % 4

    def turn_right():
        state["steps"] += 1
        state["dir"] = (state["dir"] + 1) % 4

    ns = {"__name__": "__main__", "move": move, "turn_left": turn_left, "turn_right": turn_right}
    buf = io.StringIO()
    result = {"stdout": "", "error": None, "results": []}
    won = False
    reason = ""
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            sys.settrace(_trace)
            try:
                exec(compile(code, "submission.py", "exec"), ns)
            finally:
                sys.settrace(None)
        if flag == (state["row"], state["col"]) and not gems:
            won = True
        else:
            reason = "Yuta stopped before the finish. Collect every gem and reach the flag."
    except _GameWin:
        won = True
        sys.settrace(None)
    except _GameFail as exc:
        reason = str(exc)
        result["error"] = {"type": "MazeError", "message": reason, "tip": "Check where Yuta is facing and try a different turn or fewer steps.", "traceback": ""}
        sys.settrace(None)
    except Exception as exc:
        error_type = type(exc).__name__
        message = str(exc)
        result["error"] = _friendly(error_type, message)
        result["error"]["traceback"] = traceback.format_exc(limit=4)
        sys.settrace(None)
    finally:
        sys.settrace(None)

    result["stdout"] = buf.getvalue()
    result["results"] = [{"name": "Reach the flag with all gems", "passed": won, "message": reason}]
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": frames,
        "final": {
            "row": state["row"],
            "col": state["col"],
            "dir": state["dir"],
            "gemsLeft": len(gems),
            "totalGems": total_gems,
            "steps": state["steps"],
            "lines": len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")]),
        },
    }
    return result

def _run_farm(code, config):
    """Farm Bot (PRD §9.2): plant, water, harvest; goal when every tile matches targets."""
    rows = config.get("rows", [])
    targets = config.get("targets", [])
    start = config.get("start", {"row": 0, "col": 0, "dir": 0})
    state = {"row": int(start["row"]), "col": int(start["col"]), "dir": int(start.get("dir", 0)), "steps": 0}
    tiles = [list(r) for r in rows]
    frames = []

    def _snapshot(lineno):
        return {
            "line": int(lineno),
            "row": state["row"],
            "col": state["col"],
            "dir": state["dir"],
            "steps": state["steps"],
            "tiles": ["".join(row) for row in tiles],
        }

    def _trace(frame, event, arg):
        if frame.f_code.co_filename == "submission.py" and event == "line":
            frames.append(_snapshot(frame.f_lineno))
        return _trace

    def _goal_met():
        if len(targets) != len(tiles):
            return False
        for r, row in enumerate(tiles):
            if len(targets[r]) != len(row):
                return False
            for c, tile in enumerate(row):
                wanted = targets[r][c]
                if wanted == "S":
                    wanted = "."
                if tile != wanted and not (tile == "S" and wanted == "."):
                    return False
        return True

    def _tick():
        state["steps"] += 1
        if state["steps"] > 200:
            raise _GameFail("Farm Bot ran out of energy! Check for an endless loop or extra moves.")

    def move():
        _tick()
        dr, dc = _DIRS[state["dir"]]
        nr, nc = state["row"] + dr, state["col"] + dc
        if nr < 0 or nc < 0 or nr >= len(tiles) or nc >= len(tiles[nr]) or tiles[nr][nc] == "#":
            raise _GameFail("Farm Bot bumped into a fence while facing " + _DIR_NAMES[state["dir"]] + ". Try turn_left() or turn_right().")
        state["row"], state["col"] = nr, nc

    def turn_left():
        _tick()
        state["dir"] = (state["dir"] + 3) % 4

    def turn_right():
        _tick()
        state["dir"] = (state["dir"] + 1) % 4

    def _current():
        return tiles[state["row"]][state["col"]]

    def _check_win():
        if _goal_met():
            raise _GameWin()

    def plant():
        _tick()
        tile = _current()
        if tile == ".":
            tiles[state["row"]][state["col"]] = "s"
        elif tile == "S":
            tiles[state["row"]][state["col"]] = "s"
        else:
            raise _GameFail("This tile is not empty — you can only plant() on bare soil (.).")
        _check_win()

    def water():
        _tick()
        tile = _current()
        if tile == "s":
            tiles[state["row"]][state["col"]] = "w"
        else:
            raise _GameFail("Only dry planted tiles (s) need water(). Check with is_dry() first so you don't water a wet crop.")
        _check_win()

    def harvest():
        _tick()
        tile = _current()
        if tile == "w":
            tiles[state["row"]][state["col"]] = "h"
        else:
            raise _GameFail("Water the seed before you harvest() — a crop must be watered (w) first.")
        _check_win()

    def is_dry():
        return _current() == "s"

    ns = {
        "__name__": "__main__",
        "move": move,
        "turn_left": turn_left,
        "turn_right": turn_right,
        "plant": plant,
        "water": water,
        "harvest": harvest,
        "is_dry": is_dry,
    }
    buf = io.StringIO()
    result = {"stdout": "", "error": None, "results": []}
    won = False
    reason = ""
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            sys.settrace(_trace)
            try:
                exec(compile(code, "submission.py", "exec"), ns)
            finally:
                sys.settrace(None)
        if _goal_met():
            won = True
        else:
            reason = "The field does not match the target yet. Check which tiles still need planting, water or harvesting."
    except _GameWin:
        won = True
    except _GameFail as exc:
        reason = str(exc)
        result["error"] = {"type": "FarmError", "message": reason, "tip": "Follow the tile rules: plant on empty soil, water only dry seeds, harvest watered crops.", "traceback": ""}
    except Exception as exc:
        error_type = type(exc).__name__
        message = str(exc)
        result["error"] = _friendly(error_type, message)
        result["error"]["traceback"] = traceback.format_exc(limit=4)
    finally:
        sys.settrace(None)

    result["stdout"] = buf.getvalue()
    result["results"] = [{"name": "Every tile matches the target", "passed": won, "message": reason}]
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": frames,
        "final": {
            "row": state["row"],
            "col": state["col"],
            "dir": state["dir"],
            "steps": state["steps"],
            "lines": len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")]),
            "tiles": ["".join(row) for row in tiles],
        },
    }
    return result

def _run_jigsaw(config):
    """Code Jigsaw (PRD §9.12): compare the arranged lines with the expected program."""
    assembled = str(config.get("assembled") or "")
    expected = [str(line).rstrip() for line in (config.get("expected") or []) if str(line).strip()]
    actual = [line.rstrip() for line in assembled.splitlines() if line.strip()]
    won = bool(expected) and actual == expected
    reason = ""
    if not won:
        if not actual:
            reason = "Add lines from the shuffled pile to build your program."
        elif len(actual) > len(expected):
            reason = "Too many lines — some spare lines do not belong in the program."
        elif len(actual) < len(expected):
            reason = "Some lines are missing. Use every line the program needs."
        else:
            reason = "The lines are not in the right order or indentation yet."
    result = {"stdout": "", "error": None, "results": []}
    result["results"] = [{"name": "Lines in the right order", "passed": won, "message": reason}]
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {"row": 0, "col": 0, "dir": 0, "steps": len(actual), "lines": len(actual)},
    }
    return result

def _run_missing(config):
    """Missing Piece (PRD §9.13): check each filled blank against the accepted answers."""
    submitted = [str(v).strip() for v in (config.get("values") or [])]
    groups = config.get("accepted") or []
    wrong = []
    for i, options in enumerate(groups):
        value = submitted[i] if i < len(submitted) else ""
        allowed = [str(option).strip() for option in options]
        if value not in allowed:
            wrong.append(i + 1)
    won = len(wrong) == 0 and len(submitted) == len(groups)
    if won:
        reason = ""
    elif wrong:
        word = "needs" if len(wrong) == 1 else "need"
        reason = "Blank " + ", ".join(str(n) for n in wrong) + " " + word + " another look."
    else:
        reason = "Fill every blank, then check again."
    result = {"stdout": "", "error": None, "results": []}
    result["results"] = [{"name": "All blanks are correct", "passed": won, "message": reason}]
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": len(groups)},
    }
    return result

def _run_pixel(code, config):
    """Pixel Painter (PRD §9.10): paint pixels with paint(x, y) until the canvas matches."""
    width = int(config.get("width") or 6)
    height = int(config.get("height") or 6)
    free = bool(config.get("free"))
    min_pixels = int(config.get("minPixels") or 0)
    target = set()
    for r, line in enumerate(config.get("target") or []):
        for c, ch in enumerate(str(line)):
            if ch == "#":
                target.add((c, r))
    pixels = set()
    frames = []
    state = {"line": 0, "steps": 0}

    def _render():
        rows = []
        for r in range(height):
            rows.append("".join("#" if (c, r) in pixels else "." for c in range(width)))
        return rows

    def _snapshot():
        return {
            "line": int(state["line"]),
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": state["steps"],
            "tiles": _render(),
        }

    def _trace(frame, event, arg):
        if frame.f_code.co_filename == "submission.py" and event == "line":
            state["line"] = frame.f_lineno
        return _trace

    def paint(x, y):
        state["steps"] += 1
        if state["steps"] > 500:
            raise _GameFail("Your brush ran out of paint! Check for an endless loop.")
        if isinstance(x, bool) or isinstance(y, bool) or not isinstance(x, (int, float)) or not isinstance(y, (int, float)):
            raise _GameFail("paint(x, y) needs two numbers: the column x and the row y.")
        ix = int(x)
        iy = int(y)
        if ix != x or iy != y or ix < 0 or iy < 0 or ix >= width or iy >= height:
            raise _GameFail("paint(x, y) must stay on the canvas: x is 0 to " + str(width - 1) + " and y is 0 to " + str(height - 1) + ".")
        pixels.add((ix, iy))
        frames.append(_snapshot())

    ns = {"__name__": "__main__", "paint": paint}
    buf = io.StringIO()
    result = {"stdout": "", "error": None, "results": []}
    won = False
    reason = ""
    frames.append(_snapshot())
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            sys.settrace(_trace)
            try:
                exec(compile(code, "submission.py", "exec"), ns)
            finally:
                sys.settrace(None)
        if free:
            has_loop = ("for " in code) or ("while " in code)
            if len(pixels) < min_pixels:
                reason = "Your canvas needs at least " + str(min_pixels) + " painted pixels — it has " + str(len(pixels)) + "."
            elif not has_loop:
                reason = "Use a loop (for or while) to paint your picture."
            else:
                won = True
        else:
            missing = target - pixels
            extra = pixels - target
            if not pixels:
                reason = "The canvas is blank. Call paint(x, y) inside your loops."
            elif missing or extra:
                parts = []
                if missing:
                    parts.append(str(len(missing)) + " target pixel" + ("s" if len(missing) != 1 else "") + " still unpainted")
                if extra:
                    parts.append(str(len(extra)) + " extra pixel" + ("s" if len(extra) != 1 else "") + " not in the target")
                reason = "The picture does not match yet: " + " and ".join(parts) + "."
            else:
                won = True
    except _GameFail as exc:
        reason = str(exc)
        result["error"] = {"type": "PixelError", "message": reason, "tip": "paint(x, y) uses x for the column and y for the row, starting at 0.", "traceback": ""}
    except Exception as exc:
        error_type = type(exc).__name__
        message = str(exc)
        result["error"] = _friendly(error_type, message)
        result["error"]["traceback"] = traceback.format_exc(limit=4)
    finally:
        sys.settrace(None)

    result["stdout"] = buf.getvalue()
    result["results"] = [{"name": "Free art with loops" if free else "Picture matches the target", "passed": won, "message": reason}]
    paint_count = len(pixels)
    matched = len(pixels & target) if not free else paint_count
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": frames,
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": state["steps"],
            "lines": len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")]),
            "tiles": _render(),
            "painted": paint_count,
            "matched": matched,
            "missing": len(target - pixels) if not free else 0,
            "extra": len(pixels - target) if not free else 0,
        },
    }
    return result


def _run_snake(code, config):
    """Snake Coder (PRD §9.9): steer with while loops, eat all food and avoid walls/body."""
    grid = [list(str(r)) for r in (config.get("rows") or [])]
    start = config.get("start") or {"row": 0, "col": 0, "dir": 0}
    height = len(grid)
    width = len(grid[0]) if grid else 0
    start_row = int(start.get("row", 0))
    start_col = int(start.get("col", 0))
    dir0 = int(start.get("dir", 0)) % 4
    length = max(1, int(config.get("length") or 1))
    foods = set()
    for item in (config.get("foods") or []):
        if isinstance(item, (list, tuple)) and len(item) >= 2:
            foods.add((int(item[0]), int(item[1])))
    for r, line in enumerate(grid):
        for c, ch in enumerate(line):
            if ch == "F":
                foods.add((r, c))
                grid[r][c] = "."
            elif ch in ("S", "o"):
                grid[r][c] = "."
    dr0, dc0 = _DIRS[dir0]
    body = [(start_row - dr0 * i, start_col - dc0 * i) for i in range(length)]
    total_food = len(foods)
    state = {"dir": dir0, "steps": 0, "eaten": 0, "line": 0}
    frames = []

    def _cell(r, c):
        if r < 0 or c < 0 or r >= height or c >= width:
            return "#"
        return grid[r][c]

    def _blocked(r, c):
        if _cell(r, c) == "#":
            return True
        return (r, c) in body

    def _ahead(direction=None):
        d = state["dir"] if direction is None else direction
        dr, dc = _DIRS[d]
        return body[0][0] + dr, body[0][1] + dc

    def _render():
        rows = []
        body_tail = set(body[1:])
        food_set = set(foods)
        for r in range(height):
            out = []
            for c in range(width):
                if (r, c) == body[0]:
                    out.append("S")
                elif (r, c) in body_tail:
                    out.append("o")
                elif (r, c) in food_set:
                    out.append("F")
                else:
                    out.append(grid[r][c])
            rows.append("".join(out))
        return rows

    def _snapshot():
        return {
            "line": int(state["line"]),
            "row": body[0][0],
            "col": body[0][1],
            "dir": state["dir"],
            "steps": state["steps"],
            "eaten": state["eaten"],
            "tiles": _render(),
        }

    def _trace(frame, event, arg):
        if frame.f_code.co_filename == "submission.py" and event == "line":
            state["line"] = frame.f_lineno
        return _trace

    def _tick():
        state["steps"] += 1
        if state["steps"] > 160:
            raise _GameFail("The snake ran out of energy! Check for an endless loop.")

    def move():
        _tick()
        nr, nc = _ahead()
        if _cell(nr, nc) == "#":
            raise _GameFail("The snake bumped into a wall while facing " + _DIR_NAMES[state["dir"]] + ". Check wall_ahead() before moving.")
        if (nr, nc) in body:
            raise _GameFail("The snake bit its own tail! Plan turns so the head does not run into the body.")
        ate = (nr, nc) in foods
        foods.discard((nr, nc))
        body.insert(0, (nr, nc))
        if ate:
            state["eaten"] += 1
        else:
            body.pop()
        frames.append(_snapshot())
        if not foods:
            raise _GameWin()

    def turn_left():
        _tick()
        state["dir"] = (state["dir"] + 3) % 4
        frames.append(_snapshot())

    def turn_right():
        _tick()
        state["dir"] = (state["dir"] + 1) % 4
        frames.append(_snapshot())

    def food_ahead():
        nr, nc = _ahead()
        return (nr, nc) in foods

    def wall_ahead():
        nr, nc = _ahead()
        return _blocked(nr, nc)

    def food_left():
        nr, nc = _ahead((state["dir"] + 3) % 4)
        return (nr, nc) in foods

    def food_right():
        nr, nc = _ahead((state["dir"] + 1) % 4)
        return (nr, nc) in foods

    def wall_left():
        nr, nc = _ahead((state["dir"] + 3) % 4)
        return _blocked(nr, nc)

    def wall_right():
        nr, nc = _ahead((state["dir"] + 1) % 4)
        return _blocked(nr, nc)

    ns = {
        "__name__": "__main__",
        "move": move,
        "turn_left": turn_left,
        "turn_right": turn_right,
        "food_ahead": food_ahead,
        "wall_ahead": wall_ahead,
        "wall_left": wall_left,
        "wall_right": wall_right,
        "food_left": food_left,
        "food_right": food_right,
    }
    buf = io.StringIO()
    result = {"stdout": "", "error": None, "results": []}
    won = False
    reason = ""
    frames.append(_snapshot())
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            sys.settrace(_trace)
            try:
                exec(compile(code, "submission.py", "exec"), ns)
            finally:
                sys.settrace(None)
        if not foods:
            won = True
        else:
            reason = "The snake stopped with " + str(len(foods)) + " food left. Keep it moving inside a while loop."
    except _GameWin:
        won = True
    except _GameFail as exc:
        reason = str(exc)
        result["error"] = {"type": "SnakeError", "message": reason, "tip": "Check wall_ahead() before move() and turn away from walls.", "traceback": ""}
    except Exception as exc:
        error_type = type(exc).__name__
        message = str(exc)
        result["error"] = _friendly(error_type, message)
        result["error"]["traceback"] = traceback.format_exc(limit=4)
    finally:
        sys.settrace(None)

    result["stdout"] = buf.getvalue()
    result["results"] = [{"name": "Eat all the food without crashing", "passed": won, "message": reason}]
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": frames,
        "final": {
            "row": body[0][0],
            "col": body[0][1],
            "dir": state["dir"],
            "steps": state["steps"],
            "lines": len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")]),
            "tiles": _render(),
            "eaten": state["eaten"],
            "foodTotal": total_food,
        },
    }
    return result


def _run_treasure(code, config):
    """Treasure Hunter (PRD §9.8): run the same program on every map until all treasures are found."""
    maps = config.get("maps") or []
    all_frames = []
    results = []
    buf = io.StringIO()
    result = {"stdout": "", "error": None, "results": []}
    overall_won = bool(maps)
    reason = "" if maps else "No dungeon maps were provided."
    overall_error = None
    maps_solved = 0
    total_steps = 0
    last = {"row": 0, "col": 0, "dir": 0, "keys": 0, "mapIndex": 0, "tiles": []}

    for mi, map_cfg in enumerate(maps):
        grid = [list(str(r)) for r in (map_cfg.get("rows") or [])]
        start = map_cfg.get("start") or {"row": 0, "col": 0, "dir": 0}
        height = len(grid)
        width = len(grid[0]) if grid else 0
        state = {
            "row": int(start.get("row", 0)),
            "col": int(start.get("col", 0)),
            "dir": int(start.get("dir", 0)) % 4,
            "keys": 0,
            "steps": 0,
            "line": 0,
        }

        def _tile(r, c, grid=grid, height=height, width=width):
            if r < 0 or c < 0 or r >= height or c >= width:
                return "#"
            return grid[r][c]

        def _ahead(direction=None, state=state):
            d = state["dir"] if direction is None else direction
            dr, dc = _DIRS[d]
            return state["row"] + dr, state["col"] + dc

        def _render(grid=grid, height=height, width=width):
            rows = []
            for r in range(height):
                line = []
                for c in range(width):
                    ch = grid[r][c]
                    line.append("." if ch == "S" else ch)
                rows.append("".join(line))
            return rows

        def _snapshot(state=state, mi=mi):
            return {
                "line": int(state["line"]),
                "row": state["row"],
                "col": state["col"],
                "dir": state["dir"],
                "steps": total_steps + state["steps"],
                "keys": state["keys"],
                "mapIndex": mi,
                "tiles": _render(),
            }

        def _trace(frame, event, arg, state=state):
            if frame.f_code.co_filename == "submission.py" and event == "line":
                state["line"] = frame.f_lineno
            return _trace

        def _tick(state=state):
            state["steps"] += 1
            if state["steps"] > 260:
                raise _GameFail("The hunter ran out of energy! Check for an endless loop.")

        def move(state=state):
            _tick(state)
            nr, nc = _ahead()
            tile = _tile(nr, nc)
            if tile == "#":
                raise _GameFail("The hunter bumped into a wall while facing " + _DIR_NAMES[state["dir"]] + ". Try turn_left() or turn_right().")
            if tile == "K":
                raise _GameFail("A key is in the way. Use take_key() when key_ahead() is True before moving.")
            if tile == "D":
                raise _GameFail("A locked door blocks the way. Use open_door() when door_ahead() is True and you have a key.")
            state["row"], state["col"] = nr, nc
            all_frames.append(_snapshot())
            if tile == "T":
                raise _GameWin()

        def turn_left(state=state):
            _tick(state)
            state["dir"] = (state["dir"] + 3) % 4
            all_frames.append(_snapshot())

        def turn_right(state=state):
            _tick(state)
            state["dir"] = (state["dir"] + 1) % 4
            all_frames.append(_snapshot())

        def take_key(state=state):
            _tick(state)
            nr, nc = _ahead()
            if _tile(nr, nc) != "K":
                raise _GameFail("There is no key directly ahead. Move next to a key first.")
            grid[nr][nc] = "."
            state["keys"] += 1
            all_frames.append(_snapshot())

        def open_door(state=state):
            _tick(state)
            nr, nc = _ahead()
            if _tile(nr, nc) != "D":
                raise _GameFail("There is no door directly ahead to open.")
            if state["keys"] <= 0:
                raise _GameFail("You need a key before opening this door.")
            grid[nr][nc] = "."
            state["keys"] -= 1
            all_frames.append(_snapshot())

        def key_ahead():
            nr, nc = _ahead()
            return _tile(nr, nc) == "K"

        def door_ahead():
            nr, nc = _ahead()
            return _tile(nr, nc) == "D"

        def treasure_ahead():
            nr, nc = _ahead()
            return _tile(nr, nc) == "T"

        def wall_ahead():
            nr, nc = _ahead()
            return _tile(nr, nc) == "#"

        def wall_left(state=state):
            nr, nc = _ahead((state["dir"] + 3) % 4)
            return _tile(nr, nc) == "#"

        def wall_right(state=state):
            nr, nc = _ahead((state["dir"] + 1) % 4)
            return _tile(nr, nc) == "#"

        ns = {
            "__name__": "__main__",
            "move": move,
            "turn_left": turn_left,
            "turn_right": turn_right,
            "take_key": take_key,
            "open_door": open_door,
            "key_ahead": key_ahead,
            "door_ahead": door_ahead,
            "treasure_ahead": treasure_ahead,
            "wall_ahead": wall_ahead,
            "wall_left": wall_left,
            "wall_right": wall_right,
        }
        map_won = False
        map_reason = ""
        map_error = None
        all_frames.append(_snapshot())
        try:
            with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
                sys.settrace(_trace)
                try:
                    exec(compile(code, "submission.py", "exec"), ns)
                finally:
                    sys.settrace(None)
            map_reason = "The hunter stopped before reaching the treasure. Keep moving inside a loop until treasure_ahead() is True."
        except _GameWin:
            map_won = True
        except _GameFail as exc:
            map_reason = str(exc)
            map_error = {"type": "TreasureError", "message": map_reason, "tip": "Check the tile ahead: key_ahead(), door_ahead(), wall_ahead() and treasure_ahead().", "traceback": ""}
        except Exception as exc:
            error_type = type(exc).__name__
            message = str(exc)
            map_reason = str(exc)
            map_error = _friendly(error_type, message)
            map_error["traceback"] = traceback.format_exc(limit=4)
        finally:
            sys.settrace(None)

        total_steps += state["steps"]
        last = {
            "row": state["row"],
            "col": state["col"],
            "dir": state["dir"],
            "keys": state["keys"],
            "mapIndex": mi,
            "tiles": _render(),
        }
        if map_won:
            maps_solved += 1
            results.append({"name": "Map " + str(mi + 1) + ": Reach the treasure", "passed": True, "message": ""})
        else:
            overall_won = False
            prefix = "Map " + str(mi + 1) + ": "
            reason = prefix + map_reason
            if map_error:
                map_error["message"] = reason
                overall_error = map_error
            results.append({"name": "Map " + str(mi + 1) + ": Reach the treasure", "passed": False, "message": reason})
            break

    result["stdout"] = buf.getvalue()
    result["results"] = results
    if overall_error:
        result["error"] = overall_error
    result["game"] = {
        "won": overall_won,
        "reason": reason,
        "frames": all_frames,
        "final": {
            "row": last["row"],
            "col": last["col"],
            "dir": last["dir"],
            "keys": last["keys"],
            "mapIndex": last["mapIndex"],
            "mapCount": len(maps),
            "mapsSolved": maps_solved,
            "steps": total_steps,
            "lines": len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")]),
            "tiles": last["tiles"],
        },
    }
    return result


def _count_code_lines(code):
    return len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")])


def _run_gatekeeper(code, config):
    """Gatekeeper (PRD §9.3): call the student's gate() rule on every visitor."""
    visitors = config.get("visitors") or []
    result = {"stdout": "", "error": None, "results": []}
    ns = {"__name__": "__main__"}
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            exec(compile(code, "submission.py", "exec"), ns)
    except Exception as exc:
        error_type = type(exc).__name__
        message = _friendly(error_type, str(exc))
        message["traceback"] = traceback.format_exc(limit=4)
        result["error"] = message
        result["game"] = {
            "won": False,
            "reason": message["message"],
            "frames": [],
            "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": _count_code_lines(code)},
        }
        return result

    fn = ns.get("gate")
    if not callable(fn):
        reason = "Define a function called gate(age, ticket, vip, member, guard)."
        result["results"] = [{"name": "gate() function", "passed": False, "message": reason}]
        result["game"] = {
            "won": False,
            "reason": reason,
            "frames": [],
            "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": _count_code_lines(code)},
        }
        return result

    passed_count = 0
    first_fail = ""
    for idx, visitor in enumerate(visitors):
        name = str(visitor.get("name") or ("Visitor " + str(idx + 1)))
        expected = bool(visitor.get("expected"))
        verdict = "allowed" if expected else "stopped"
        kwargs = {
            "age": visitor.get("age", 0),
            "ticket": bool(visitor.get("ticket")),
            "vip": bool(visitor.get("vip")),
            "member": bool(visitor.get("member")),
            "guard": bool(visitor.get("guard")),
        }
        try:
            got = bool(fn(**kwargs))
        except Exception as exc:
            error_type = type(exc).__name__
            message = "gate() raised " + error_type + " for " + name + ": " + str(exc)
            result["results"].append({"name": name, "passed": False, "message": message})
            if not first_fail:
                first_fail = message
            continue
        ok = got == expected
        if ok:
            passed_count += 1
            result["results"].append({"name": name, "passed": True, "message": ""})
        else:
            message = name + " should be " + verdict + "."
            result["results"].append({"name": name, "passed": False, "message": message})
            if not first_fail:
                first_fail = message

    won = bool(visitors) and passed_count == len(visitors)
    reason = "" if won else (first_fail or "The gate did not sort every visitor yet.")
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": len(visitors),
            "lines": _count_code_lines(code),
            "passed": passed_count,
            "total": len(visitors),
        },
    }
    return result


def _run_oracle(config):
    """Output Oracle (PRD §9.4): run each snippet and compare with the predicted output."""
    rounds = config.get("rounds") or []
    values = [str(v) for v in (config.get("values") or [])]
    result = {"stdout": "", "error": None, "results": []}
    cursor = 0
    streak = 0
    best_streak = 0
    all_ok = bool(rounds)
    first_fail = ""
    for idx, item in enumerate(rounds):
        snippet = str(item.get("snippet") or "")
        count = int(item.get("outputs") or 1)
        submitted = []
        for _ in range(count):
            submitted.append(values[cursor].strip() if cursor < len(values) else "")
            cursor += 1
        try:
            out, ns = _run_user(snippet, "")
            raw_lines = out.splitlines()
            while raw_lines and raw_lines[-1].strip() == "":
                raw_lines.pop()
            actual = [ln.strip() for ln in raw_lines]
        except Exception as exc:
            error_type = type(exc).__name__
            message = _friendly(error_type, str(exc))
            message["traceback"] = traceback.format_exc(limit=4)
            result["error"] = message
            all_ok = False
            streak = 0
            round_message = "Round " + str(idx + 1) + " could not run."
            result["results"].append({"name": "Round " + str(idx + 1), "passed": False, "message": round_message})
            if not first_fail:
                first_fail = round_message
            continue
        ok = len(actual) == count and all(submitted[j] == actual[j] for j in range(count))
        if ok:
            streak += 1
            if streak > best_streak:
                best_streak = streak
            result["results"].append({"name": "Round " + str(idx + 1), "passed": True, "message": ""})
        else:
            all_ok = False
            streak = 0
            round_message = "Round " + str(idx + 1) + " does not match what Python prints yet."
            result["results"].append({"name": "Round " + str(idx + 1), "passed": False, "message": round_message})
            if not first_fail:
                first_fail = round_message

    won = all_ok
    reason = "" if won else (first_fail or "Predict every output, then check again.")
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": len(rounds),
            "lines": best_streak,
            "streak": best_streak,
            "rounds": len(rounds),
        },
    }
    return result


def _run_typer(config):
    """Type Sorter (PRD §9.14): compare each value's chosen bin with its type."""
    items = config.get("items") or []
    values = [str(v).strip().lower() for v in (config.get("values") or [])]
    result = {"stdout": "", "error": None, "results": []}
    wrong = 0
    for idx, item in enumerate(items):
        text = str(item.get("text") or "")
        expected = str(item.get("type") or "").lower()
        given = values[idx] if idx < len(values) else ""
        ok = given == expected
        if ok:
            result["results"].append({"name": text, "passed": True, "message": ""})
        else:
            wrong += 1
            result["results"].append({"name": text, "passed": False, "message": "Try another bin for " + text + "."})
    won = bool(items) and wrong == 0
    reason = ""
    if not won:
        reason = str(wrong) + " value" + ("s" if wrong != 1 else "") + " in the wrong bin. Check quotes, decimal points and conversions."
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": len(items),
            "lines": len(items) - wrong,
            "sorted": len(items) - wrong,
            "total": len(items),
        },
    }
    return result


def _same_vault_value(submitted, actual):
    s = str(submitted).strip()
    if s == "":
        return False
    if len(s) >= 2 and s[0] == s[-1] and s[0] in ("'", '"'):
        unquoted = s[1:-1]
    else:
        unquoted = s
    if isinstance(actual, bool):
        return s.lower() == ("true" if actual else "false")
    if isinstance(actual, (int, float)):
        try:
            return float(s) == float(actual)
        except (TypeError, ValueError):
            return False
    if isinstance(actual, str):
        return s == actual or unquoted == actual
    return s == str(actual)


def _run_vault(config):
    """Variable Vault (PRD §9.15): run the snippet and check the final variable values."""
    snippet = str(config.get("snippet") or "")
    targets = [str(t) for t in (config.get("variables") or [])]
    values = config.get("values") or []
    result = {"stdout": "", "error": None, "results": []}
    try:
        out, ns = _run_user(snippet, "")
    except Exception as exc:
        error_type = type(exc).__name__
        message = _friendly(error_type, str(exc))
        message["traceback"] = traceback.format_exc(limit=4)
        result["error"] = message
        result["game"] = {"won": False, "reason": message["message"], "frames": [], "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": 0}}
        return result

    wrong = 0
    for idx, name in enumerate(targets):
        actual = ns.get(name)
        given = values[idx] if idx < len(values) else ""
        ok = (name in ns) and _same_vault_value(given, actual)
        if ok:
            result["results"].append({"name": name, "passed": True, "message": ""})
        else:
            wrong += 1
            result["results"].append({"name": name, "passed": False, "message": "The final value of " + name + " is not in the safe yet."})
    won = bool(targets) and wrong == 0
    reason = ""
    if not won:
        reason = str(wrong) + " dial" + ("s" if wrong != 1 else "") + " still need the right final value."
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {"row": 0, "col": 0, "dir": 0, "steps": len(targets), "lines": len(targets)},
    }
    return result


def _run_bridge(code, config):
    """Bridge Builder (PRD §9.5): reuse a student's place_span function across gaps."""
    spans = config.get("spans") or []
    fn_name = str(config.get("functionName") or "place_span")
    require_total = bool(config.get("requireTotal"))
    target_total = sum(int(s.get("length") or 0) for s in spans)
    total_gaps = len(spans)
    state = {"gap": 0, "filled": [0] * total_gaps, "steps": 0}
    result = {"stdout": "", "error": None, "results": []}
    buf = io.StringIO()
    error_reason = ""

    def _caller_name():
        try:
            return sys._getframe(2).f_code.co_name
        except Exception:
            return ""

    def drop_plank(kind="wood"):
        state["steps"] += 1
        if state["steps"] > 200:
            raise _GameFail("Too many planks! Check for an endless loop inside " + fn_name + "().")
        if fn_name and _caller_name() != fn_name:
            raise _GameFail("Call your " + fn_name + "(...) function to place planks instead of calling drop_plank() directly.")
        if total_gaps == 0:
            raise _GameFail("There are no gaps to build here.")
        idx = state["gap"]
        if idx >= total_gaps:
            raise _GameFail("Every gap is already full — there are no more planks to place.")
        span = spans[idx]
        want_len = int(span.get("length") or 0)
        want_kind = str(span.get("kind") or "wood")
        if state["filled"][idx] >= want_len:
            raise _GameFail("Gap " + str(idx + 1) + " is already full (" + str(want_len) + " plank" + ("" if want_len == 1 else "s") + "). Move on with cross_island().")
        if str(kind) != want_kind:
            raise _GameFail("Gap " + str(idx + 1) + " needs " + want_kind + " planks, but drop_plank() was given '" + str(kind) + "'.")
        state["filled"][idx] += 1

    def cross_island():
        state["steps"] += 1
        idx = state["gap"]
        if idx >= total_gaps - 1:
            raise _GameFail("There is no island to cross after the last gap.")
        want_len = int(spans[idx].get("length") or 0)
        if state["filled"][idx] < want_len:
            raise _GameFail("Finish gap " + str(idx + 1) + " before crossing the island (" + str(state["filled"][idx]) + " of " + str(want_len) + " planks placed).")
        state["gap"] = idx + 1

    ns = {"__name__": "__main__", "drop_plank": drop_plank, "cross_island": cross_island}
    failed = False
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            exec(compile(code, "submission.py", "exec"), ns)
    except _GameFail as exc:
        failed = True
        error_reason = str(exc)
        result["error"] = {"type": "BridgeError", "message": error_reason, "tip": "Use " + fn_name + "() for each gap and cross_island() between gaps — check the plank length and material.", "traceback": ""}
    except Exception as exc:
        failed = True
        error_type = type(exc).__name__
        message = _friendly(error_type, str(exc))
        message["traceback"] = traceback.format_exc(limit=4)
        result["error"] = message
        error_reason = message["message"]

    if not failed and total_gaps and not callable(ns.get(fn_name)) and sum(state["filled"]) == 0:
        error_reason = "Define a function called " + fn_name + "(...) and call it to build each gap."

    stdout_text = buf.getvalue()
    printed_lines = [ln.strip() for ln in stdout_text.splitlines() if ln.strip()]
    total_ok = bool(printed_lines) and printed_lines[-1] == str(target_total)
    rows = []
    built = state["filled"]
    for i, span in enumerate(spans):
        want_len = int(span.get("length") or 0)
        want_kind = str(span.get("kind") or "wood")
        got = built[i]
        name = "Gap " + str(i + 1) + " · " + str(want_len) + " " + want_kind + (" plank" if want_len == 1 else " planks")
        if got >= want_len and got > 0:
            rows.append({"name": name, "passed": True, "message": ""})
            continue
        if error_reason and i == min(state["gap"], total_gaps - 1):
            msg = error_reason
        elif got > 0:
            msg = "Gap " + str(i + 1) + " has " + str(got) + " of " + str(want_len) + " planks."
        else:
            msg = "Gap " + str(i + 1) + " is not built yet — call " + fn_name + "(" + str(want_len) + ") to fill it."
        rows.append({"name": name, "passed": False, "message": msg})
    if require_total:
        rows.append({
            "name": "Total planks printed",
            "passed": total_ok,
            "message": "" if total_ok else ("Print the total number of planks (" + str(target_total) + ") after adding the returned values." if not error_reason else error_reason),
        })
    result["results"] = rows
    result["stdout"] = stdout_text
    passed_rows = sum(1 for row in rows if row["passed"])
    failed_rows = [row for row in rows if not row["passed"]]
    won = (not failed) and bool(spans) and all(built[i] >= int(spans[i].get("length") or 0) and built[i] > 0 for i in range(total_gaps)) and (not require_total or total_ok)
    reason = ""
    if not won:
        reason = error_reason or (failed_rows[0]["message"] if failed_rows else "The bridge is not finished yet.")
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": state["steps"],
            "lines": _count_code_lines(code),
            "built": built,
            "placedTotal": sum(built),
            "gapsDone": sum(1 for i in range(total_gaps) if built[i] >= int(spans[i].get("length") or 0) and built[i] > 0),
            "gaps": total_gaps,
            "targetTotal": target_total,
            "printed": stdout_text.strip(),
            "passed": passed_rows,
            "total": len(rows),
        },
    }
    return result


def _run_drone(code, config):
    """Drone Delivery (PRD §9.11): deliver every parcel within the battery budget."""
    fn_name = str(config.get("functionName") or "deliver")
    battery = int(config.get("battery") or 0)
    pads = config.get("pads") or []
    start = config.get("start") or {"name": "Launch Pad", "x": 0}
    start_x = int(start.get("x") or 0)
    pad_by_name = {}
    deliveries = []
    for pad in pads:
        pname = str(pad.get("name") or "")
        pad_by_name[pname] = pad
        for parcel in (pad.get("parcels") or []):
            deliveries.append((pname, str(parcel)))
    state = {"x": start_x, "batteryUsed": 0, "steps": 0, "at": None, "delivered": {}}
    result = {"stdout": "", "error": None, "results": []}
    buf = io.StringIO()
    error_reason = ""

    def _caller_name():
        try:
            return sys._getframe(2).f_code.co_name
        except Exception:
            return ""

    def fly_to(rooftop):
        state["steps"] += 1
        if state["steps"] > 120:
            raise _GameFail("The drone made too many trips! Check for an endless loop inside " + fn_name + "().")
        if fn_name and _caller_name() != fn_name:
            raise _GameFail("Call your " + fn_name + "(rooftop, parcel) function instead of calling fly_to() directly.")
        pad = pad_by_name.get(str(rooftop))
        if pad is None:
            raise _GameFail("Unknown rooftop '" + str(rooftop) + "'. Use one of the pad names in the skyline.")
        pad_x = int(pad.get("x") or 0)
        cost = abs(pad_x - state["x"])
        if state["batteryUsed"] + cost > battery:
            raise _GameFail("Battery ran out on the way to " + str(rooftop) + "! Plan a route that uses at most " + str(battery) + " battery.")
        state["batteryUsed"] += cost
        state["x"] = pad_x
        state["at"] = pad

    def drop_parcel(parcel):
        state["steps"] += 1
        if fn_name and _caller_name() != fn_name:
            raise _GameFail("Call your " + fn_name + "(rooftop, parcel) function instead of calling drop_parcel() directly.")
        pad = state.get("at")
        if pad is None:
            raise _GameFail("Fly to a rooftop with fly_to(rooftop) before calling drop_parcel(parcel).")
        pname = str(pad.get("name") or "")
        parcel_name = str(parcel)
        if parcel_name not in [str(x) for x in (pad.get("parcels") or [])]:
            raise _GameFail(parcel_name + " is not a parcel for " + pname + ".")
        if parcel_name in state["delivered"]:
            raise _GameFail(parcel_name + " has already been delivered.")
        state["delivered"][parcel_name] = pname

    ns = {"__name__": "__main__", "fly_to": fly_to, "drop_parcel": drop_parcel}
    failed = False
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            exec(compile(code, "submission.py", "exec"), ns)
    except _GameFail as exc:
        failed = True
        error_reason = str(exc)
        result["error"] = {"type": "DroneError", "message": error_reason, "tip": "Use deliver(rooftop, parcel) for each parcel and group drops on the same pad to save battery.", "traceback": ""}
    except Exception as exc:
        failed = True
        error_type = type(exc).__name__
        message = _friendly(error_type, str(exc))
        message["traceback"] = traceback.format_exc(limit=4)
        result["error"] = message
        error_reason = message["message"]

    if not failed and deliveries and not callable(ns.get(fn_name)) and not state["delivered"]:
        error_reason = "Define a function called " + fn_name + "(rooftop, parcel) and call it for each parcel."

    rows = []
    for pname, parcel in deliveries:
        ok = state["delivered"].get(parcel) == pname
        message = ""
        if not ok:
            if error_reason:
                message = error_reason
            else:
                message = "Deliver " + parcel + " to " + pname + "."
        rows.append({"name": pname + " · " + parcel, "passed": ok, "message": message})
    result["results"] = rows
    result["stdout"] = buf.getvalue()
    passed_rows = sum(1 for row in rows if row["passed"])
    failed_rows = [row for row in rows if not row["passed"]]
    won = (not failed) and bool(deliveries) and all(state["delivered"].get(parcel) == pname for pname, parcel in deliveries)
    reason = ""
    if not won:
        reason = error_reason or (failed_rows[0]["message"] if failed_rows else "Not every parcel has been delivered yet.")
    delivered_list = [parcel for parcel in state["delivered"].keys()]
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": state["steps"],
            "lines": _count_code_lines(code),
            "delivered": delivered_list,
            "deliveredTotal": len(delivered_list),
            "parcelsTotal": len(deliveries),
            "batteryUsed": state["batteryUsed"],
            "battery": battery,
            "passed": passed_rows,
            "total": len(rows),
        },
    }
    return result


def _run_password(code, config):
    """Password Forge (PRD §9.16): check the student's validator against made-up passwords."""
    fn_name = str(config.get("functionName") or "is_strong")
    rules = [str(r.get("label") if isinstance(r, dict) else r) for r in (config.get("rules") or [])]
    cases = config.get("cases") or []
    result = {"stdout": "", "error": None, "results": []}
    ns = {"__name__": "__main__"}
    buf = io.StringIO()
    lines = _count_code_lines(code)
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            exec(compile(code, "submission.py", "exec"), ns)
    except Exception as exc:
        error_type = type(exc).__name__
        message = _friendly(error_type, str(exc))
        message["traceback"] = traceback.format_exc(limit=4)
        result["error"] = message
        result["stdout"] = buf.getvalue()
        result["results"] = [{"name": str(case.get("password") or ""), "passed": False, "message": message["message"]} for case in cases]
        result["game"] = {
            "won": False,
            "reason": message["message"],
            "frames": [],
            "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": lines, "rulesMet": 0, "rulesTotal": len(rules), "passed": 0, "total": len(cases)},
        }
        return result

    fn = ns.get(fn_name)
    rows = []
    if not callable(fn):
        reason = "Define a function called " + fn_name + "(pw) that returns True or False."
        for case in cases:
            rows.append({"name": str(case.get("password") or ""), "passed": False, "message": reason})
        result["results"] = rows
        result["stdout"] = buf.getvalue()
        result["game"] = {
            "won": False,
            "reason": reason,
            "frames": [],
            "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": lines, "rulesMet": 0, "rulesTotal": len(rules), "passed": 0, "total": len(cases)},
        }
        return result

    passed_rows = 0
    first_fail = ""
    for idx, case in enumerate(cases):
        password_text = str(case.get("password") or "")
        expected = bool(case.get("expected"))
        rule_index = case.get("rule")
        try:
            got = bool(fn(password_text))
        except Exception as exc:
            message = fn_name + "() raised " + type(exc).__name__ + " for '" + password_text + "': " + str(exc)
            rows.append({"name": password_text, "passed": False, "message": message})
            if not first_fail:
                first_fail = message
            continue
        if got == expected:
            passed_rows += 1
            rows.append({"name": password_text, "passed": True, "message": ""})
            continue
        if expected:
            message = "'" + password_text + "' is a strong password, but " + fn_name + "() returned False."
        else:
            label = ""
            try:
                ri = int(rule_index)
                if 0 <= ri < len(rules):
                    label = " — it breaks the rule: " + rules[ri]
            except (TypeError, ValueError):
                label = ""
            message = "'" + password_text + "' should be rejected" + label + "."
        rows.append({"name": password_text, "passed": False, "message": message})
        if not first_fail:
            first_fail = message

    valid_ok = True
    for idx, case in enumerate(cases):
        try:
            ri = int(case.get("rule"))
        except (TypeError, ValueError):
            ri = -1
        if ri < 0 and not rows[idx]["passed"]:
            valid_ok = False
    rules_met = 0
    for ri in range(len(rules)):
        bad_indices = []
        for idx, case in enumerate(cases):
            try:
                cri = int(case.get("rule"))
            except (TypeError, ValueError):
                cri = -1
            if cri == ri:
                bad_indices.append(idx)
        if valid_ok and bad_indices and all(rows[idx]["passed"] for idx in bad_indices):
            rules_met += 1

    won = bool(cases) and passed_rows == len(cases)
    reason = "" if won else (first_fail or "Not every rule is checked yet.")
    result["results"] = rows
    result["stdout"] = buf.getvalue()
    result["game"] = {
        "won": won,
        "reason": reason,
        "frames": [],
        "final": {
            "row": 0,
            "col": 0,
            "dir": 0,
            "steps": len(cases),
            "lines": lines,
            "rulesMet": rules_met,
            "rulesTotal": len(rules),
            "passed": passed_rows,
            "total": len(cases),
        },
    }
    return result


def idearena_execute(request_json):
    req = json.loads(request_json)
    code = req.get("code", "")
    stdin_text = req.get("stdin", "")
    tests = req.get("tests", [])
    result = {"stdout": "", "error": None, "results": []}
    game_id = req.get("game")

    if game_id == "maze":
        return json.dumps(_run_maze(code, req.get("gameConfig") or {}))
    if game_id == "farm":
        return json.dumps(_run_farm(code, req.get("gameConfig") or {}))
    if game_id == "code-jigsaw":
        return json.dumps(_run_jigsaw(req.get("gameConfig") or {}))
    if game_id == "missing-piece":
        return json.dumps(_run_missing(req.get("gameConfig") or {}))
    if game_id == "pixel-painter":
        return json.dumps(_run_pixel(code, req.get("gameConfig") or {}))
    if game_id == "snake-coder":
        return json.dumps(_run_snake(code, req.get("gameConfig") or {}))
    if game_id == "treasure-hunter":
        return json.dumps(_run_treasure(code, req.get("gameConfig") or {}))
    if game_id == "gatekeeper":
        return json.dumps(_run_gatekeeper(code, req.get("gameConfig") or {}))
    if game_id == "output-oracle":
        return json.dumps(_run_oracle(req.get("gameConfig") or {}))
    if game_id == "type-sorter":
        return json.dumps(_run_typer(req.get("gameConfig") or {}))
    if game_id == "variable-vault":
        return json.dumps(_run_vault(req.get("gameConfig") or {}))
    if game_id == "bridge-builder":
        return json.dumps(_run_bridge(code, req.get("gameConfig") or {}))
    if game_id == "drone-delivery":
        return json.dumps(_run_drone(code, req.get("gameConfig") or {}))
    if game_id == "password-forge":
        return json.dumps(_run_password(code, req.get("gameConfig") or {}))

    if not tests:
        tests = [{"name": "Run", "code": "pass"}]

    for test in tests:
        test_stdin = test.get("stdin") if test.get("stdin") is not None else stdin_text
        try:
            out, ns = _run_user(code, test_stdin)
            result["stdout"] = out
        except Exception as exc:
            error_type = type(exc).__name__
            message = str(exc)
            result["error"] = _friendly(error_type, message)
            result["error"]["traceback"] = traceback.format_exc(limit=4)
            result["results"] = []
            return json.dumps(result)

        scope = {"out": out, "lines": out.strip().splitlines(), "code": code, "ns": ns, "run_user": _run_user}
        try:
            exec(compile(test.get("code", ""), "test.py", "exec"), scope)
            result["results"].append({"name": test.get("name", "Check"), "passed": True, "message": ""})
        except AssertionError as exc:
            result["results"].append({"name": test.get("name", "Check"), "passed": False, "message": str(exc) or "Output did not match what was expected."})
        except Exception as exc:
            result["results"].append({"name": test.get("name", "Check"), "passed": False, "message": type(exc).__name__ + ": " + str(exc)})

    if game_id:
        passed_all = bool(result["results"]) and all(item.get("passed") for item in result["results"])
        reason = ""
        if not passed_all:
            first_fail = next((item for item in result["results"] if not item.get("passed")), None)
            if first_fail:
                reason = first_fail.get("message") or ("Check '" + str(first_fail.get("name", "Check")) + "' did not pass yet.")
            else:
                reason = "Some checks are not passing yet."
        line_count = len([ln for ln in code.splitlines() if ln.strip() and not ln.strip().startswith("#")])
        result["game"] = {
            "won": passed_all,
            "reason": reason,
            "frames": [],
            "final": {"row": 0, "col": 0, "dir": 0, "steps": 0, "lines": line_count},
        }

    return json.dumps(result)
`

export const PY_TIMEOUT_MS = 4000

export function buildRequestPayload({ code, stdin = '', step, includeHidden = false }) {
  const tests = [...(step.tests || [])]
  if (includeHidden) tests.push(...(step.hiddenTests || []))
  return JSON.stringify({ code, stdin, tests })
}

export function friendlyTimeout() {
  return {
    stdout: '',
    error: {
      type: 'TimeoutError',
      message: 'Your program took too long and was stopped.',
      tip: 'Check for an endless loop — make sure each repeat moves closer to finishing.',
    },
    results: [],
  }
}
