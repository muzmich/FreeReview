# usage: bash tools/bump.sh [patch|minor]  — bumps the version in the manifest
set -e
cd "$(dirname "$0")/.."
M=ext/manifest.json; [ -f $M ] || M=extension/manifest.json
node -e "const f='$M',fs=require('fs'),m=JSON.parse(fs.readFileSync(f));let [a,b,c]=m.version.split('.').map(Number);if('${1:-patch}'==='minor'){b++;c=0}else c++;m.version=[a,b,c].join('.');fs.writeFileSync(f,JSON.stringify(m,null,2));console.log(m.version)"
