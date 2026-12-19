# Orchard

A vocabulary app that makes you learn a word again after a period of time, using an apple tree as the metaphor.

1. **Plant a word.** Type your own word and definition, look the definition up, or pick a topic and get a random word.
2. **Leaf.** Each word grows as a leaf. After a delay it falls and turns brown. Pick it up to see the word again.
3. **Blossom.** The leaf's spot becomes a blossom. It falls, turns brown, and shows the word when picked up.
4. **Apple.** The blossom's spot becomes a green apple. It falls, turns red, and shows the word when picked up.
5. **Learned.** Finished words are kept in a list of the 50 most recent.

## Run it

No build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

Progress is saved in your browser's localStorage. Definition lookup uses [dictionaryapi.dev](https://dictionaryapi.dev); random words work offline.

## Timing

Choose a preset in the app: Demo (15s, 30s, 45s), Daily (1, 3, 7 days) or Relaxed (2, 5, 14 days). Edit `PRESETS` in `app.js` to change them.

## Publish on GitHub Pages

Repo Settings → Pages → Deploy from branch → `main` / root.
