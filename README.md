# Sunny Acres

A top-down farm and market game that runs in the browser. Harvest crops, stock the shelves, serve shoppers, hire workers, and grow one wheat patch into four farms.

## Controls

- **Move:** WASD, arrow keys, or drag
- **Upgrades:** U
- **Jump between farms:** 1 to 4
- **Mute:** M

Progress is saved in your browser. The round arrow button starts over.

## Run it yourself

Open `index.html`, or serve the folder with `python3 -m http.server`.

It is plain JavaScript and Canvas with no dependencies. After changing anything in `js/`, run `node build.mjs` to update the copy used when the page is opened straight from disk.

## Two versions

| | Play | Files | Fixed point |
| --- | --- | --- | --- |
| **Version 1**, about running around | https://ishtiakm.github.io/sunny-acres/ | the main folder | tag `v1.0`, branch `version-1` |
| **Version 2**, about running a business | https://ishtiakm.github.io/sunny-acres/v2/ | `v2/` | tags `v2.0`, `v2.1` and so on |

They share no files and no saved games, so either one can be changed or deleted without touching the other. What changed in version 2 is listed in `v2/CHANGELOG.md`.

**Tag a version after merging it** (here 2.0; raise `VERSION` in `v2/js/rules.js` for the next one):

```
git checkout main && git pull
git tag v2.0 && git push origin v2.0
```

**Make version 2 the main game.** Copy it over the files in the main folder. Version 1 stays safe in `v1.0`:

```
cp -R v2/index.html v2/style.css v2/build.mjs v2/js .
git add -A && git commit -m "Make version 2 the main game" && git push
```

**Go back to version 1.** This restores only version 1's files and leaves `v2/` alone:

```
git rm -rq js
git checkout v1.0 -- index.html style.css build.mjs js
git commit -m "Back to version 1" && git push
```

**Go back to an earlier 2.x**, for example 2.0:

```
git checkout v2.0 -- v2
git commit -m "Back to version 2.0" && git push
```
