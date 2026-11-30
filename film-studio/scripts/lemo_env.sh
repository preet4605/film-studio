# Source me: exports the environment Lemo needs on this phone.
#   . "$(dirname "$0")/lemo_env.sh"
# Works from any directory. If BASH_SOURCE is unavailable (plain sh), set
# FILM_STUDIO_DIR to the skill folder before sourcing.

if [ -n "${FILM_STUDIO_DIR:-}" ]; then
  SKILL_DIR="$FILM_STUDIO_DIR"
else
  _lemo_src="${BASH_SOURCE[0]:-$0}"
  SKILL_DIR="$(cd "$(dirname "$_lemo_src")/.." && pwd)"
  unset _lemo_src
fi
export SKILL_DIR

export LEMO_DIR="${LEMO_DIR:-$HOME/lemo-opuscar}"
# Default (phone): CPU compositing for 2D pages. Back-to-back screenshots fail through SwiftShader here,
# and A-native styles are 2D canvas anyway. LEMO_GPU=1 uses the SwiftShader wrapper instead
# (only useful where WebGL actually works; see doctor.sh).
if [ "${LEMO_GPU:-0}" = "1" ]; then
  export PLAYWRIGHT_CHROME="$SKILL_DIR/scripts/chrome.sh"
  export LEMO_ANGLE=swiftshader
else
  export PLAYWRIGHT_CHROME="$SKILL_DIR/scripts/chrome2d.sh"
  export LEMO_ANGLE=default
fi
