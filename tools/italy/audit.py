"""Read the calls of each train out of the official timetable PDFs, to check the map against them.

audit.py FOLDER OUTPUT

FOLDER holds the text of each edition, made with: pdftotext -layout -enc UTF-8 EDITION.pdf EDITION.pdf.txt
The result stays in downloads. It is compared with the map and is never copied into it.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

TIME = re.compile(r"(?<![\d.])([0-2]?\d)\.([0-5]\d)(?![\d.])")
NUMBER = re.compile(r"(?<!\S)(?:[A-Z]{1,3}\d{2,5}[A-Z]?|\d{2,5}A|\d{3,5})(?:/\d+)?(?!\S)")
DAYS = re.compile(r"1?2?3?4?5?6?7?")  # "1345" means Monday, Wednesday, Thursday and Friday
BUS = re.compile(r"^[A-Z]{1,3}\d|^\d+A$")  # replacement buses: PG103, 2157A
TABLE = re.compile(r"(?:^\s*|\s)(M?\d{1,3})\s*\+|\+\s*(M?\d{1,3})\s*$|(M?\d{1,3}) \+\s*$")
ROW = re.compile(r"^(.*?)(?:(?<=\s)|^)(?:(\d{1,3}|-)\s+)?([A-ZÈÀ][^\d·|]*?(?: \d(?=\s|$))?)\s*(?:[\d,\-M]*)?\s*([ap]?)\s*$")


def rows(page):
    """(first column, name, [(column, minutes)]) for each printed row with a station name."""
    for line in page.split("\n"):
        first = re.search(r"[·|]|(?<![\d.])[0-2]?\d\.[0-5]\d(?![\d.])", line)
        if not first:
            continue
        name = re.sub(r"\s+", " ", line[:first.start()]).strip()
        yield name, line


def clean(name):
    name = re.sub(r"[\x00-\x1f\ue000-\uf8ff]", " ", name)
    # A note printed on the left can share the line, so keep the text after the last kilometre mark.
    found = re.search(r"(?:^|\s)(?:\d{1,3}|-)\s+([^\d]*[^\d\s:][^\d]*)(?:\s[\d,\-M ]+)?\s*$", name)
    text = found.group(1) if found else name
    text = re.sub(r"\s(?:M?\d+(?:[-,]\s?M?\d+)*)(?=\s|$)", " ", text)
    text = re.sub(r"[:;!\"t}7¢]\s*$|\s+[ap]\s*$|\s+[ap]\s+\S\s*$|\s+[A-Z]\s*$", "", text.strip())
    text = re.sub(r"\s+a[A-Z]?\s*[:;]?$|\s+[A-Z:;]$", "", text.strip())
    return re.sub(r"\s+", " ", text).strip(" .:;-")


def numbers(line):
    """The train numbers of a header line: [(middle, number)]. The numbers of one table can stand on several lines."""
    if TIME.search(line):
        return []
    found = [m for m in NUMBER.finditer(line) if not DAYS.fullmatch(m.group())]
    if not found or len(found) < 3 and re.search(r"[A-Za-zÀ-ÿ]{4}", line[:found[0].start()]):
        return []
    # Notes on the right of the page hold numbers too. They follow words.
    ends = re.search(r"[A-Za-zÀ-ÿ]{3}", line[found[0].end():])
    return [((m.start() + m.end()) / 2, m.group()) for m in found if not ends or m.start() < found[0].end() + ends.start()]


def trains(page):
    """(number, calls, is a bus) for each column. A page can hold several tables below each other."""
    head, calls, lettered = [], defaultdict(list), defaultdict(int)

    def columns():
        # Stations of the table itself have a kilometre. The rows without one are connections with other trains.
        own = sum(own for found in calls.values() for *_, own in found) * 4 > sum(map(len, calls.values()))
        for i, found in calls.items():
            found = [(name, minute) for name, minute, mine in found if mine or not own]
            if found:
                yield head[i][1], found, bool(BUS.match(head[i][1])) or lettered[i] * 2 > len(found)

    for line in page.split("\n"):
        found = numbers(line)
        if found:
            if calls:
                yield from columns()
                head, calls, lettered = [], defaultdict(list), defaultdict(int)
            head += [one for one in found if all(abs(one[0] - other[0]) > 3 for other in head)]
            continue
        for name, _ in rows(line):
            station, mine = clean(name), bool(re.search(r"(?:^|\s)(?:\d{1,3}|-)\s+[A-ZÀ-Ý]", name))
            for m in TIME.finditer(line):
                if int(m.group(1)) > 24 or not head or not station:
                    continue
                middle = (m.start() + m.end()) / 2
                best = min(range(len(head)), key=lambda i: abs(head[i][0] - middle))
                if abs(head[best][0] - middle) <= 6:
                    # A bus calls at a kerb that a letter before the time explains.
                    lettered[best] += bool(re.search(r"(?:^|\s)[A-X] $", line[:m.start()]))
                    calls[best].append((station, int(m.group(1)) * 60 + int(m.group(2)), mine))
    yield from columns()


def main(folder, output):
    editions = {}
    for path in sorted(Path(folder).glob("*.pdf.txt")):
        if not path.name.startswith(("Regionale_", "In_Treno", "frecce")):
            continue
        found = []
        for n, page in enumerate(path.read_text("utf8", "replace").split("\f"), 1):
            title = " ".join(page.split("\n")[:3])
            table = re.search(r"(M?\d{1,3}) \+\s*$|^\s*(M?\d{1,3}) \+", title, re.M) or re.search(r"(M?\d{1,3}) \+", title)
            for number, calls, bus in trains(page):
                found.append(dict(page=n, table=table and (table.group(1) or (table.lastindex or 0) > 1 and table.group(2)),
                                  number=number, bus=bus, calls=calls))
        editions[path.name.split(".")[0]] = found
        print(path.name, len(found), "columns", sum(len(t["calls"]) for t in found), "calls")
    Path(output).write_text(json.dumps(editions, ensure_ascii=False), "utf8")


if __name__ == "__main__":
    main(*sys.argv[1:3])
