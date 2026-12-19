"""Backup and restore of the Space's PostgreSQL database to a private Hugging Face dataset.

A Space's disk is wiped on every restart, so the database is dumped to a private dataset repository
(BACKUP_REPO, e.g. "user/polyglot-elite-data") with the token in the HF_TOKEN Space secret.

  backup.py restore   download polyglot.sql.gz, if there is one, and load it into the empty database
  backup.py backup    dump the database and upload it, only if it changed since the last upload

The dump is plain SQL without timestamps. pg_dump also writes a random key on its \\restrict and
\\unrestrict lines, so the hash leaves those out: an unchanged database gives no new upload.
"""
import gzip
import hashlib
import os
import subprocess
import sys

from huggingface_hub import HfApi, hf_hub_download
from huggingface_hub.errors import EntryNotFoundError

REPO = os.environ.get("BACKUP_REPO", "")
TOKEN = os.environ.get("HF_TOKEN", "")
FILE = "polyglot.sql.gz"
DB = os.environ["DATABASE_URL"]
STATE = os.path.expanduser("~/.backup-hash")


def content_hash(sql: bytes) -> str:
    lines = [line for line in sql.splitlines() if not line.startswith((b"\\restrict ", b"\\unrestrict "))]
    return hashlib.sha256(b"\n".join(lines)).hexdigest()


def enabled() -> bool:
    return bool(REPO and TOKEN)


def restore() -> None:
    api = HfApi(token=TOKEN)
    api.create_repo(REPO, repo_type="dataset", private=True, exist_ok=True)
    try:
        path = hf_hub_download(REPO, FILE, repo_type="dataset", token=TOKEN)
    except EntryNotFoundError:
        print("backup: no backup yet, starting from an empty database")
        return
    with gzip.open(path, "rb") as f:
        sql = f.read()
    subprocess.run(["psql", "-q", "-v", "ON_ERROR_STOP=1", DB], input=sql, check=True, stdout=subprocess.DEVNULL)
    with open(STATE, "w") as f:
        f.write(content_hash(sql))
    print(f"backup: restored {len(sql)} bytes from {REPO}")


def backup() -> None:
    sql = subprocess.run(["pg_dump", "--no-owner", "--no-privileges", DB], check=True, capture_output=True).stdout
    digest = content_hash(sql)
    if os.path.exists(STATE) and open(STATE).read() == digest:
        return
    tmp = os.path.expanduser("~/" + FILE)
    with open(tmp, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as f:
        f.write(sql)
    HfApi(token=TOKEN).upload_file(path_or_fileobj=tmp, path_in_repo=FILE, repo_id=REPO, repo_type="dataset", commit_message="Database backup")
    with open(STATE, "w") as f:
        f.write(digest)
    print(f"backup: uploaded {os.path.getsize(tmp)} bytes to {REPO}", flush=True)


if __name__ == "__main__":
    if not enabled():
        print("backup: BACKUP_REPO or HF_TOKEN not set, data will NOT survive a restart", file=sys.stderr)
        sys.exit(0)
    {"restore": restore, "backup": backup}[sys.argv[1]]()
