#!/bin/bash

source "$(dirname "$0")/common.sh"
setup_root

print_pretty "Project tree..." "info"
node context/context.js "$@"
