#!/bin/bash

source "$(dirname "$0")/common.sh"
setup_root

print_pretty "Run Tauri dev" "info"
# the dev identifier keeps the dev data dir apart from the release one
npm run tauri dev -- --config '{"identifier": "com.keygenqt.vibe-studio-dev"}'
