# lehproductions.com

The whole website, as plain files. No Squarespace, no database, nothing to pay for.

- `content.json`: every page's text, links, images and layout. Edit this to change the site.
- `src/`: the design (`style.css`), the menu and video player (`site.js`), and the footer icons.
- `src/home.html`, `src/home.css`, `src/home.js`: the homepage, which has its own design. Its project list is `films` in `content.json`, and its videos, pictures and fonts are in `docs/assets/home/`.
- `build.mjs`: turns the two above into finished pages. Run `node build.mjs`.
- `docs/`: the finished site. This is the folder to host.

`node build.mjs --preview` makes a copy with relative links, for viewing at a temporary address.

## Fonts and libraries
Headings use Cormorant Garamond and body text uses Mukta (both SIL Open Font License). The homepage uses the Light and Regular weights of the same two fonts (`docs/assets/home/font.woff2` and `body.woff2`). Mukta replaces Adelle Sans, which is an Adobe font licensed through Squarespace. Videos use hls.js (Apache 2.0) in browsers without built-in streaming support.

## Adding a video
Put `1080.mp4` through ffmpeg to make a streaming folder in `docs/assets/video/<name>/`:

    ffmpeg -i 1080.mp4 -c copy -f hls -hls_time 6 -hls_playlist_type vod -hls_segment_filename '1080-%03d.ts' 1080.m3u8
