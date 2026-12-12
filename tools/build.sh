set -e
cd "$(dirname "$0")/.."
OUT=extension; [ -d ext ] && OUT=ext
npx esbuild src/content.js --bundle --format=iife --minify --loader:.json=json --outfile=$OUT/content.js
npx esbuild src/offscreen.js --bundle --format=esm --outfile=$OUT/offscreen.js
npx esbuild src/options.js --bundle --format=esm --outfile=$OUT/options.js
cp src/background.js $OUT/background.js
cp src/early.js $OUT/early.js
