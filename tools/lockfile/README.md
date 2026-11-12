# Refresh the npm lockfile on Linux

Use this after adding or updating dependencies from Windows so the lockfile is
resolved with the same Linux/Alpine platform used by the Docker build.

From this directory, run:

```powershell
docker compose up --build
```

Or from the repository root:

```powershell
docker compose -f tools/lockfile/compose.yaml up --build
```

The one-shot container reads the npm version from `dtuno/package.json` and runs
`npm install --package-lock-only`, then checks clean installs for Alpine/Linux
and Windows x64. It updates the shared `dtuno/package-lock.json` without
installing Linux `node_modules` into the Windows checkout. After it finishes,
return to `dtuno` in Windows and run `npm ci` to install the Windows
dependencies from the refreshed lockfile.
