# Living home pages

A small collection of interactive scenes drawn entirely with text characters. Every page is a live canvas: glyphs form the picture, the picture moves on its own, and it reacts to your cursor or touch.

No build step, no dependencies, no framework. Each page is a plain HTML file that loads vanilla JavaScript and locally hosted fonts.

## Pages

Open `index.html` to browse them all.

| Page | Description |
| --- | --- |
| `departures.html` | The octopus, starlings, and train together. A flock spells words in the sky while a train passes under the moon. |
| `shoal.html` | Thousands of fish swim as one octopus, scatter into a school, and find each other again. |
| `hill.html` | Sisyphus pushes his stone up the hill. The weather is different every time. |
| `river.html` | A paper boat travels down a river through the seasons of a life. |
| `plum.html` | A plum tree flowers in the snow; the wind carries the petals. |
| `train.html` | A menu shaped as a train line, with pages pulling in like stations. |
| `octopus.html` | An octopus reaches for the menu link you point at and changes its skin for each page. |
| `starlings.html` | A flock of starlings folds and turns over the wires, and pours into your name at dusk. |

`previous/` holds earlier snapshots of a few pages and their shared files.

## Running locally

You can preview most pages by opening `index.html` directly, but it is more reliable to serve the folder over HTTP so the local fonts load:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Project layout

```
index.html            Gallery page linking every scene
*.html                Individual scenes
previews/             Screenshot thumbnails for the gallery
previous/             Earlier versions of selected pages
shared/
  base.css            Reset, local @font-face rules, controls styling
  content.js          Site text and links (name, projects, writing, links)
  glyphs.js           GlyphGrid: paints a scene as text characters using WebGL
  lit.js              Helpers for drawing lit, shaded bodies of characters
  scene.js            Fixed-step animation loop, resizing, input, pausing
  site.js             Menu and page navigation shared by the prototypes
  fonts/              Locally hosted fonts and their licenses
```

## Editing

- To change the placeholder name, links, projects, or writing, edit `shared/content.js`.
- To add or adjust a scene, edit or copy one of the `*.html` files.
- The `Pause` button on each scene stops the animation. Scenes also respect `prefers-reduced-motion` unless `alwaysMove` is enabled in `shared/content.js`.

## Credits

Fonts (Overpass, Overpass Mono, Familjen Grotesk, Recursive, Bricolage Grotesque, Alegreya) are distributed under the SIL Open Font License; see the `LICENSE_*.txt` files in `shared/fonts/`.

## License

MIT — see [LICENSE](LICENSE).
