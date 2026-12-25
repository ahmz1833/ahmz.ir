#!/bin/sh
# Print site/cv to the PDF that the site links to.
set -e
cd "$(dirname "$0")/.."
python3 -m http.server 4199 --bind 127.0.0.1 --directory site >/dev/null 2>&1 &
trap "kill $!" EXIT
sleep 1
"${CHROME:-google-chrome}" --headless=new --no-pdf-header-footer --user-data-dir="$(mktemp -d)" \
  --print-to-pdf=site/amirhossein-mohammadzadeh-cv.pdf http://127.0.0.1:4199/cv/
