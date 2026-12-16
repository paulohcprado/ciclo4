import ftplib
import os
import socket
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT / ".env"
OUT_DIR = ROOT / "out"


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()
    return env


def ensure_remote_dir(ftp: ftplib.FTP, remote_dir: str) -> None:
    parts = [p for p in remote_dir.split("/") if p]
    ftp.cwd("/")
    for part in parts:
        try:
            ftp.cwd(part)
        except ftplib.error_perm:
            ftp.mkd(part)
            ftp.cwd(part)


def upload_tree(ftp: ftplib.FTP, local_dir: Path, remote_dir: str) -> int:
    ensure_remote_dir(ftp, remote_dir)
    count = 0
    for root, dirs, files in os.walk(local_dir):
        rel = Path(root).relative_to(local_dir)
        target_dir = remote_dir if str(rel) == "." else f"{remote_dir}/{rel.as_posix()}"
        ensure_remote_dir(ftp, target_dir)

        for d in dirs:
            sub_dir = f"{target_dir}/{d}"
            ensure_remote_dir(ftp, sub_dir)

        ensure_remote_dir(ftp, target_dir)
        for fname in files:
            local_file = Path(root) / fname
            with open(local_file, "rb") as fp:
                ftp.storbinary(f"STOR {fname}", fp)
            count += 1
    return count


def main() -> None:
    env = load_env(ENV_FILE)
    host = env["FTP_HOST"]
    user = env["FTP_USER"]
    password = env["FTP_PASS"]
    remote_dir = env.get("FTP_REMOTE_DIR", "/public_html/ciclo4")

    ipv4 = socket.gethostbyname(host)
    print(f"Conectando em {host} ({ipv4})...")
    ftp = ftplib.FTP(ipv4, timeout=30)
    ftp.login(user, password)
    ftp.set_pasv(True)
    print(f"Conectado. Enviando {OUT_DIR} para {remote_dir}...")

    uploaded = upload_tree(ftp, OUT_DIR, remote_dir)
    ftp.quit()
    print(f"Upload concluído: {uploaded} arquivos enviados para {remote_dir}.")


if __name__ == "__main__":
    main()
