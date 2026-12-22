#!/bin/sh
# The men's things, made and written for the page. On six threads, so as not to crowd the machine. `run.sh look out.png` makes a picture of them.
cd "$(dirname "$0")" || exit 1
B="${BLENDER:-$HOME/.local/opt/blender-4.5.9/blender}"
case "$1" in
  look) exec nice "$B" -t 6 -b --factory-startup -P look.py -- "$2" ;;
  *) exec nice "$B" -t 6 -b --factory-startup -P export.py -- "$(pwd)/../../public/people" ;;
esac
