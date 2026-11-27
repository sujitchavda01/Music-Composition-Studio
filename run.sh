#!/usr/bin/env bash
# Surli Studio Bash Launcher
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
cd "$SCRIPT_DIR"

python run.py "$@"
