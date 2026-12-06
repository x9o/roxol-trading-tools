#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")/.."

# Use the installed Python 3 on Linux, macOS, or Git Bash on Windows.
python_command=python3
if ! "$python_command" -c 'import sys' >/dev/null 2>&1; then
    python_command=python
fi

"$python_command" - <<'PY'
from html import unescape
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit


SKILLS = Path("skills")
ANALYSIS = "roxol-trade-analysis"
OUTBOUND = "roxol-outbound-trading"
SHARED = ("connector.md", "comparables.md", "directives.md", "item-assessment.md", "math.md")
DESTINATION = r'<([^>\n]+)>|((?:\\.|[^\s()<>\\]|\([^()\n]*\))+)'
INLINE = re.compile(r"\]\(\s*(?:" + DESTINATION + r")")
REFERENCE = re.compile(r"(?m)^[ ]{0,3}\[[^]\n]+\]:[ \t]*(?:" + DESTINATION + r")")
HTML_LINK = re.compile(r"""<(?:a|img)\b[^>]*\b(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))""", re.I)
ANCHOR_HEADING = re.compile(r"(?m)^#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$")
errors = []


def check_frontmatter(path):
    if not path.is_file():
        errors.append(f"{path}: missing SKILL.md")
        return
    lines = path.read_text(encoding="utf-8").splitlines()
    if not lines or lines[0] != "---" or "---" not in lines[1:]:
        errors.append(f"{path}: missing delimited YAML frontmatter")
        return
    fields = {}
    for line in lines[1:lines.index("---", 1)]:
        match = re.fullmatch(r"(name|description):[ \t]+(\S.*)", line)
        if not match or match[1] in fields:
            errors.append(f"{path}: expected only unique name and description fields")
            return
        value = match[2].strip()
        # The shipped format uses plain, single-line YAML string scalars.
        if value[0] in "!&*{}[]|>@\x60\"'%#?:,-" or re.search(r":(?:\s|$)|\s#", value):
            errors.append(f"{path}: expected a plain YAML string for {match[1]}")
            return
        if match[1] == "description" and (
            re.fullmatch(r"(?i:true|false|yes|no|on|off|null|~)", value) or not re.search(r"[A-Za-z]", value)
        ):
            errors.append(f"{path}: description must state what the skill does and when to use it")
            return
        fields[match[1]] = value
    name = fields.get("name", "")
    if name != path.parent.name or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name):
        errors.append(f"{path}: name must be kebab-case and match the folder")
    if not 0 < len(fields.get("description", "")) < 1024:
        errors.append(f"{path}: description must contain 1–1023 characters")


def markdown_body(path):
    body = path.read_text(encoding="utf-8")
    if body.startswith("---\n") and "\n---\n" in body[4:]:
        body = body[4:].split("\n---\n", 1)[1]
    body = re.sub(r"(?ms)^ {0,3}(\x60{3,}|~{3,})[^\n]*\n.*?^ {0,3}\1[ \t]*$", "", body)
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
    return re.sub(r"(\x60+)[^\n]*?\1", "", body)


def check_links(skill, path):
    body = markdown_body(path)
    for pattern in (INLINE, REFERENCE, HTML_LINK):
        for match in pattern.finditer(body):
            destination = unescape(next(group for group in match.groups() if group is not None))
            destination = re.sub(r"\\([() ])", r"\1", destination)
            try:
                link = urlsplit(destination)
            except ValueError:
                errors.append(f"{path}: invalid link {destination}")
                continue
            if link.scheme in {"https", "http", "mailto"}:
                continue
            relative = unquote(link.path)
            if link.scheme or link.netloc or relative.startswith(("/", "\\")) or "\\" in relative:
                errors.append(f"{path}: link must be relative to the skill: {destination}")
                continue
            target = (path.parent / relative).resolve() if relative else path.resolve()
            if not target.is_relative_to(skill.resolve()) or not target.exists():
                errors.append(f"{path}: link does not resolve inside the skill: {destination}")
                continue
            if link.fragment and target.suffix.lower() == ".md":
                slugs = set()
                for heading in ANCHOR_HEADING.findall(markdown_body(target)):
                    slug = re.sub(r"[^\w -]", "", heading.lower()).replace(" ", "-")
                    unique = slug
                    index = 1
                    while unique in slugs:
                        unique = f"{slug}-{index}"
                        index += 1
                    slugs.add(unique)
                if unquote(link.fragment) not in slugs:
                    errors.append(f"{path}: heading does not resolve: {destination}")


for name in (ANALYSIS, OUTBOUND):
    folder = SKILLS / name
    before = len(errors)
    check_frontmatter(folder / "SKILL.md")
    for path in sorted(folder.rglob("*.md")):
        check_links(folder, path)
    if len(errors) == before:
        print(f"OK {name}: frontmatter and local links")

before = len(errors)
for file in SHARED:
    source = Path(ANALYSIS) / "references" / file
    copy = SKILLS / OUTBOUND / "references" / file
    if not (SKILLS / source).is_file() or not copy.is_file():
        errors.append(f"Missing shared reference: {file}")
        continue
    # Compare the on-disk copies byte for byte, including the line endings.
    content = copy.read_bytes()
    newline = b"\r\n" if content.split(b"\n", 1)[0].endswith(b"\r") else b"\n"
    header = f"<!-- Canonical source: {source.as_posix()}. Edit there, then run scripts/sync-shared-refs.sh. -->"
    if content != header.encode() + newline + (SKILLS / source).read_bytes():
        errors.append(f"{copy}: drift from canonical; run scripts/sync-shared-refs.sh")
if len(errors) == before:
    print(f"OK {OUTBOUND}: {len(SHARED)} shared references match canonical")
if errors:
    print("\n".join(errors), file=sys.stderr)
    sys.exit(1)
PY
