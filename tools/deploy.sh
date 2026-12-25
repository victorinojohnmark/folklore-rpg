#!/bin/sh
# Tests and builds the game, then publishes it: the gh-pages branch holds only the built files.
set -e
cd "$(dirname "$0")/.."
test -z "$(git status --porcelain)" || { echo "Commit your changes first."; exit 1; }
npm test
npm run build
touch dist/.nojekyll
SOURCE=$(git rev-parse --short HEAD)
PARENT=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
if [ -n "$PARENT" ]; then git fetch -q origin gh-pages; fi
export GIT_DIR="$PWD/.git" GIT_INDEX_FILE="$PWD/.git/pages-index"
rm -f "$GIT_INDEX_FILE"
cd dist
GIT_WORK_TREE=. git add -A
COMMIT=$(git commit-tree "$(git write-tree)" ${PARENT:+-p "$PARENT"} -m "Publish $SOURCE")
rm -f "$GIT_INDEX_FILE"
git push -q origin "$COMMIT:refs/heads/gh-pages"
echo "Published $SOURCE"
