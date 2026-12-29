# Digital Present

Live site: https://my-digital-present.netlify.app

- Edit the page: `src/live.html`
- Add or change ideas (riddles, quotes, memes, stickers...): `src/make_library.py`, then run it to write `src/library.json`
- Build: `python3 src/build_live.py`
- Test first: from `live/`, run `netlify deploy --no-build --alias preview`
- Deploy: from `live/`, run `netlify deploy --prod --no-build`
- Boards are saved by `live/netlify/functions/boards.mjs` in Netlify Blobs (store name: `boards`)
- Meme pictures: `photos-memes/` (original animal photos) and `photos-art/` (public-domain paintings)
