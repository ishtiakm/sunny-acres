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

## The versions

| | Play | Files | Fixed point |
| --- | --- | --- | --- |
| **Version 1**, about running around | https://ishtiakm.github.io/sunny-acres/ | the main folder | tag `v1.0`, branch `version-1` |
| **Version 2**, about running a business | https://ishtiakm.github.io/sunny-acres/v2/ | `v2/` | tags `v2.0`, `v2.1` and so on |
| **Version 3**, a story in short levels | https://ishtiakm.github.io/sunny-acres/v3/ | `v3/` | tags `v3.0`, `v3.1` and so on |
| **Version 4**, two levels: Rose's farm in Iowa, then Irrfan's pier in Florida with a restaurant and a festival | https://ishtiakm.github.io/sunny-acres/v4/ | `v4/` | tags `v4.0`, `v4.1` and so on |
| **Version 4.6**, the faster game from before 4.7, kept as it was | https://ishtiakm.github.io/sunny-acres/v4.6/ | `v4.6/` | tag `v4.6` |

They share no files and no saved games, so each one can be changed or deleted without touching the others. The first time version 4.7 or later opens, it copies the saved game of 4.6 into its own and never changes the original. What changed is listed in `v2/CHANGELOG.md`, `v3/CHANGELOG.md` and `v4/CHANGELOG.md`.

**Tag a version after merging it** (here 3.0; raise `VERSION` in `v3/js/rules.js` for the next one):

```
git checkout main && git pull
git tag v3.0 && git push origin v3.0
```

**Make version 2 or 3 the main game.** Copy it over the files in the main folder (use `v3` in place of `v2` for version 3). Version 1 stays safe in `v1.0`:

```
cp -R v2/index.html v2/style.css v2/build.mjs v2/js .
git add -A && git commit -m "Make version 2 the main game" && git push
```

**Go back to version 1.** This restores only version 1's files and leaves `v2/` and `v3/` alone:

```
git rm -rq js
git checkout v1.0 -- index.html style.css build.mjs js
git commit -m "Back to version 1" && git push
```

**Go back to an earlier 2.x or 3.x**, for example 2.0:

```
git checkout v2.0 -- v2
git commit -m "Back to version 2.0" && git push
```
