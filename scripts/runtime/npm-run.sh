#!/bin/sh
# Keep Fleet's npm run entry points available in the preinstalled runtime image.
set -eu
if [ "$#" -lt 2 ] || [ "$1" != run ]; then
  echo 'The runtime image supports npm run <script> [-- <args>].' >&2
  exit 2
fi
script=$2
shift 2
if [ "${1:-}" = -- ]; then shift; fi
exec node --run "$script" -- "$@"
