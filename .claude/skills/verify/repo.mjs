// What /verify runs in this repo. The runner is verify.mjs.
// This repo is exported from the private hub, so fix problems there and export again.
export default {
  setup: [],
  checks: [
    { name: 'every script parses', run: 'for f in app/*.js; do node --input-type=module --check < "$f" || { echo "Error: $f"; exit 1; }; done' },
    { name: 'every data file parses', run: 'for f in app/data/*.json; do python3 -m json.tool "$f" > /dev/null || { echo "Error: $f"; exit 1; }; done' },
    { name: 'no private files or labels', run: `if git ls-files -co --exclude-standard | grep -iE '[.](pdf|epub)$'; then exit 1; fi; ! grep -rhoE '"sourceId": *"private-[a-z0-9-]+"' app/data` },
  ],
  app: {
    env: { PYTHONDONTWRITEBYTECODE: '1' },
    run: `python3 -c "import sys; sys.path.insert(0, 'scripts'); import server; server.ThreadingHTTPServer(('127.0.0.1', {port}), server.Handler).serve_forever()"`,
    pages: ['/#start', '/#overview', '/#theory', '/#applied', '/#review', '/#library', '/#progress', '/#saved', '/#joints/shoulder', '/#anatomy/shoulder', '/#delivery', '/#swing', '/#search/elbow'],
    shows: 'main h1',
    settle: 500,
    broken: /could not load|not in this edition/i,
    ignore: [/api\/progress/],
  },
};
