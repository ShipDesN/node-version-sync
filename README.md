# node-version-sync

Zero-dependency CLI that compares the Node.js **major** version declared in:

- `.nvmrc`
- `.node-version`
- `package.json` → `engines.node`
- `.github/workflows/*.yml` → `node-version:` (single scalar values only)

Exits 1 if the majors differ. Values like `lts/*` and matrices are ignored.

```
npx node-version-sync [dir]
```

Limitations: only major numbers are compared, and workflow files are matched by simple text search (no YAML parsing).

MIT license.
