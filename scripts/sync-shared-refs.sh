#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")/../skills"

for file in connector.md comparables.md directives.md item-assessment.md math.md; do
    source_file="roxol-trade-analysis/references/$file"
    destination="roxol-outbound-trading/references/$file"
    test -f "$source_file"
    IFS= read -r first_line < "$source_file"
    newline=$'\n'
    if [[ "$first_line" == *$'\r' ]]; then
        newline=$'\r\n'
    fi
    {
        printf '<!-- Canonical source: %s. Edit there, then run scripts/sync-shared-refs.sh. -->%s' "$source_file" "$newline"
        cat -- "$source_file"
    } > "$destination"
    printf 'Synced %s\n' "$destination"
done
