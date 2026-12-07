#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INPUT="${INPUT:-$ROOT_DIR/public/logo_officiel.jpg}"
OUTPUT_DIR="${OUTPUT_DIR:-$ROOT_DIR/public}"
SHAPE="${SHAPE:-rounded}"
BORDER_COLOR="${BORDER_COLOR:-none}"
BORDER_WIDTH="${BORDER_WIDTH:-6}"

if ! command -v magick >/dev/null 2>&1; then
  echo "ImageMagick 7 is required (the 'magick' command was not found)." >&2
  exit 1
fi

if [[ ! -f "$INPUT" ]]; then
  echo "Input logo not found: $INPUT" >&2
  exit 1
fi

if [[ "$SHAPE" != "circle" && "$SHAPE" != "rounded" ]]; then
  echo "SHAPE must be 'circle' or 'rounded'." >&2
  exit 1
fi

if [[ ! "$BORDER_WIDTH" =~ ^[0-9]+$ ]] || ((BORDER_WIDTH > 50)); then
  echo "BORDER_WIDTH must be an integer percentage between 0 and 50." >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

render_icon() {
  local size="$1"
  local radius_percent="$2"
  local output="$3"
  local margin=$(((size * 6 + 50) / 100))
  local inner radius right shape_draw

  if ((margin < 1)); then margin=1; fi
  inner=$((size - 2 * margin))
  radius=$(((size * radius_percent + 50) / 100))
  right=$((size - margin - 1))

  if [[ "$SHAPE" == "circle" ]]; then
    local center=$((size / 2))
    shape_draw="circle $center,$center $center,$margin"
  else
    shape_draw="roundrectangle $margin,$margin $right,$right $radius,$radius"
  fi

  magick -size "${size}x${size}" xc:none \
    \( "$INPUT" -auto-orient \
      -gravity center -crop "$(magick "$INPUT" -format '%h' info:)x$(magick "$INPUT" -format '%h' info:)+0+0" +repage \
      -thumbnail "${inner}x${inner}" \) \
    -gravity center -compose over -composite \
    \( -size "${size}x${size}" xc:black -fill white -draw "$shape_draw" \) \
    -compose CopyOpacity -composite \
    -strip "PNG32:$output"

  if [[ "$BORDER_COLOR" != "none" ]] && ((BORDER_WIDTH > 0)); then
    local stroke=$(((size * BORDER_WIDTH + 50) / 100))
    local inset border_draw border_right border_radius
    if ((stroke < 1)); then stroke=1; fi
    inset=$(((stroke + 1) / 2))
    border_right=$((right - inset))

    if [[ "$SHAPE" == "circle" ]]; then
      local center=$((size / 2))
      border_radius=$((center - margin - inset))
      border_draw="circle $center,$center $center,$((center - border_radius))"
    else
      border_radius=$((radius - inset))
      if ((border_radius < 1)); then border_radius=1; fi
      border_draw="roundrectangle $((margin + inset)),$((margin + inset)) $border_right,$border_right $border_radius,$border_radius"
    fi

    magick "$output" \
      -stroke "$BORDER_COLOR" -strokewidth "$stroke" -fill none -draw "$border_draw" \
      \( -size "${size}x${size}" xc:black -fill white -draw "$shape_draw" \) \
      -compose CopyOpacity -composite \
      -strip "PNG32:$output"
  fi
}

render_icon 32 22 "$OUTPUT_DIR/favicon-32.png"
render_icon 16 22 "$OUTPUT_DIR/favicon-16.png"
render_icon 180 10 "$OUTPUT_DIR/apple-touch-icon.png"
render_icon 48 22 "$TMP_DIR/favicon-48.png"
magick "$OUTPUT_DIR/favicon-16.png" "$OUTPUT_DIR/favicon-32.png" \
  "$TMP_DIR/favicon-48.png" "$OUTPUT_DIR/favicon.ico"

echo "Favicons generated in $OUTPUT_DIR"
