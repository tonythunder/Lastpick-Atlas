"""Convert a coaching sheet into an importable series. Python 3.10+, Node 20+."""
import argparse
import csv
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
COLUMNS = ['name', 'roles', 'team_a', 'team_b']


def read_pool(path):
    pool = []
    with path.open(encoding='utf-8-sig', newline='') as sheet:
        rows = csv.DictReader(sheet, strict=True)
        if rows.fieldnames != COLUMNS:
            raise ValueError("Expected headers " + ",".join(COLUMNS))
        for row in rows:
            if None in row or None in row.values():
                raise ValueError(f"Row {rows.line_num} must contain four fields")
            flags = [row['team_a'], row['team_b']]
            if any(v not in ('0', '1') for v in flags):
                raise ValueError(f"Row {rows.line_num} needs 0 or 1 in each team column")
            pool.append(dict(name=row['name'], roles=row['roles'].split('|'), comfort=[v == '1' for v in flags]))
    return pool


def compile_board(csv_path, plan):
    if not isinstance(plan, dict) or set(plan) != {'source', 'teams', 'games'}:
        raise ValueError('Plan requires exactly source, teams and games')
    state = dict(version=1, pool=read_pool(csv_path), **plan)
    payload = json.dumps(state, ensure_ascii=False, indent=2, allow_nan=False)
    result = subprocess.run(['node', str(ROOT / 'cli.js'), '-', '--json'], input=payload, encoding='utf-8',
                            capture_output=True, timeout=20)
    if result.returncode:
        raise ValueError(result.stderr.strip())
    return payload + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pool', type=Path, help='CSV sheet, see data/pool.csv')
    parser.add_argument('plan', type=Path, help='Series metadata and actions as JSON')
    parser.add_argument('output', type=Path, help='New JSON file')
    parser.add_argument('--embed', type=Path, help='Also create a new classic script for offline use')
    args = parser.parse_args()
    try:
        plan = json.loads(args.plan.read_text(encoding='utf-8-sig'))
        payload = compile_board(args.pool, plan)
        if args.embed and (args.embed.exists() or args.embed.resolve() == args.output.resolve()):
            raise ValueError("Choose a new, distinct embed path")
        with args.output.open('x', encoding='utf-8', newline='\n') as dest:
            dest.write(payload)
        if args.embed:
            with args.embed.open('x', encoding='utf-8', newline='\n') as dest:
                dest.write('globalThis.Example = ' + payload.rstrip() + ';\n')
    except (ValueError, OSError, csv.Error, subprocess.SubprocessError) as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
