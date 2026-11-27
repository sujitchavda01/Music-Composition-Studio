"""
Surli Studio - Single Command Launcher
Run both backend and frontend concurrently with a single command.
Usage:
    python run.py               (Starts both backend and frontend in dev mode)
    python run.py --prod        (Builds frontend and serves everything via FastAPI)
    python run.py --backend     (Starts backend only)
    python run.py --frontend    (Starts frontend only)
    python run.py --open        (Starts servers and opens the browser)
"""

import os
import sys

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

import time
import signal
import socket
import shutil
import argparse
import threading
import subprocess
import webbrowser

ROOT_DIR = os.path.abspath(os.path.dirname(__file__))
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
BACKEND_MAIN = os.path.join(ROOT_DIR, "backend", "main.py")

# ANSI terminal colors
GREEN = "\033[92m"
CYAN = "\033[96m"
YELLOW = "\033[93m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"

processes = []
shutting_down = False


def is_port_in_use(port: int, host: str = "127.0.0.1") -> bool:
    """Check if a local TCP port is already in use."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex((host, port)) == 0


def kill_proc_tree(proc: subprocess.Popen):
    """Cleanly terminate a process and all its children."""
    if proc.poll() is not None:
        return
    try:
        if sys.platform == "win32":
            # taskkill /F /T terminates process and all child processes
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False
            )
        else:
            proc.terminate()
            proc.wait(timeout=2)
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def stream_logs(pipe, prefix: str, color: str):
    """Stream stdout/stderr with a colored prefix tag."""
    try:
        for line in iter(pipe.readline, ""):
            if shutting_down:
                break
            stripped = line.rstrip("\r\n")
            if stripped:
                print(f"{color}{prefix}{RESET} {stripped}", flush=True)
    except Exception:
        pass
    finally:
        try:
            pipe.close()
        except Exception:
            pass


def start_process(cmd, cwd, prefix, color) -> subprocess.Popen:
    """Start a subprocess and stream its output."""
    shell = sys.platform == "win32" and (isinstance(cmd, str) or (isinstance(cmd, list) and cmd[0].endswith(".cmd")))
    proc = subprocess.Popen(
        cmd,
        cwd=cwd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
        shell=shell
    )
    t = threading.Thread(target=stream_logs, args=(proc.stdout, prefix, color), daemon=True)
    t.start()
    return proc


def shutdown(*args):
    """Graceful shutdown handler for Ctrl+C."""
    global shutting_down
    if shutting_down:
        return
    shutting_down = True
    print(f"\n{YELLOW}[Surli] Shutting down servers...{RESET}")
    for p in processes:
        kill_proc_tree(p)
    print(f"{GREEN}[Surli] All servers stopped cleanly. Goodbye! 🎵{RESET}")
    sys.exit(0)


def find_npm() -> str:
    """Locate npm executable."""
    npm_path = shutil.which("npm.cmd") if sys.platform == "win32" else shutil.which("npm")
    if not npm_path:
        npm_path = shutil.which("npm")
    if not npm_path:
        raise RuntimeError("npm is not found in PATH. Please install Node.js.")
    return npm_path


def build_frontend():
    """Build production assets in frontend/dist."""
    npm = find_npm()
    print(f"{CYAN}[Surli] Building production frontend...{RESET}")
    result = subprocess.run([npm, "run", "build"], cwd=FRONTEND_DIR)
    if result.returncode != 0:
        print(f"{RED}[Surli] Frontend build failed!{RESET}")
        sys.exit(result.returncode)
    print(f"{GREEN}[Surli] Frontend build completed successfully.{RESET}\n")


def main():
    parser = argparse.ArgumentParser(description="Surli AI Studio Launcher")
    parser.add_argument("--prod", action="store_true", help="Build and serve single production bundle on port 8000")
    parser.add_argument("--backend", action="store_true", help="Launch FastAPI backend only")
    parser.add_argument("--frontend", action="store_true", help="Launch Vite frontend only")
    parser.add_argument("--open", action="store_true", help="Automatically open browser when ready")
    args = parser.parse_args()

    # Register termination signals
    signal.signal(signal.SIGINT, shutdown)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, shutdown)

    print(f"{BOLD}{CYAN}============================================================{RESET}")
    print(f"{BOLD}{GREEN}  🎵 SURLI - AI Music Composition Studio Launcher{RESET}")
    print(f"{BOLD}{CYAN}============================================================{RESET}")

    if args.prod:
        build_frontend()
        print(f"{GREEN}  Mode:     Production (Single Port){RESET}")
        print(f"{GREEN}  URL:      http://localhost:8000{RESET}")
        print(f"{CYAN}  API Docs: http://localhost:8000/docs{RESET}")
        print(f"{BOLD}{CYAN}============================================================{RESET}")
        print(f"Press {YELLOW}Ctrl+C{RESET} to stop server.\n")

        if args.open:
            threading.Timer(1.5, lambda: webbrowser.open("http://localhost:8000")).start()

        backend_proc = start_process([sys.executable, BACKEND_MAIN], ROOT_DIR, "[BACKEND]", CYAN)
        processes.append(backend_proc)
        backend_proc.wait()
        return

    # Check port conflicts
    if not args.frontend and is_port_in_use(8000):
        print(f"{YELLOW}[WARNING] Port 8000 is already in use. Backend may fail to bind.{RESET}")
    if not args.backend and is_port_in_use(5173):
        print(f"{YELLOW}[WARNING] Port 5173 is already in use. Vite might select an alternative port.{RESET}")

    # Launch requested services
    if not args.frontend:
        backend_cmd = [sys.executable, BACKEND_MAIN]
        backend_proc = start_process(backend_cmd, ROOT_DIR, "[BACKEND]", CYAN)
        processes.append(backend_proc)

    if not args.backend:
        npm = find_npm()
        frontend_cmd = [npm, "run", "dev"]
        frontend_proc = start_process(frontend_cmd, FRONTEND_DIR, "[FRONTEND]", GREEN)
        processes.append(frontend_proc)

    print(f"{GREEN}  Backend:   http://localhost:8000{RESET}")
    print(f"{GREEN}  Frontend:  http://localhost:5173 (Vite Hot-Reload){RESET}")
    print(f"{CYAN}  API Docs:  http://localhost:8000/docs{RESET}")
    print(f"{BOLD}{CYAN}============================================================{RESET}")
    print(f"Press {YELLOW}Ctrl+C{RESET} to stop all servers.\n")

    if args.open and not args.backend:
        threading.Timer(2.0, lambda: webbrowser.open("http://localhost:5173")).start()

    # Keep main thread alive and monitor processes
    try:
        while True:
            time.sleep(0.5)
            for p in processes:
                if p.poll() is not None:
                    print(f"{RED}[Surli] A process exited unexpectedly (code {p.returncode}).{RESET}")
                    shutdown()
    except KeyboardInterrupt:
        shutdown()


if __name__ == "__main__":
    main()
