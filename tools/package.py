"""Create a reviewable beta ZIP without Git metadata, profiles or test artifacts."""
import argparse
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("destination", type=Path)
args = parser.parse_args()
files = subprocess.check_output(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=ROOT)
args.destination.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(args.destination, "w", zipfile.ZIP_DEFLATED) as archive:
    for relative in files.decode().split("\0"):
        if relative and (ROOT / relative).is_file():
            archive.write(ROOT / relative, relative)
print(str(args.destination))
