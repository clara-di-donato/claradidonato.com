# claradidonato.com

Clara's website in plain HTML/CSS, ready for GitHub Pages (it started as a copy of the old Squarespace site).
No build step, no framework: open a file, change the text, push.

```
index.html            Home
progetti/index.html   Progetti   (portfolio: one <article class="project"> per project)
chisono/index.html    Chi sono   (www.claradidonato.com/chisono)
servizi/index.html    Servizi
contatti/index.html   Contatti   (contact form)
404.html              "Page not found"
assets/css/style.css  All styling (colours, fonts, spacing at the top)
assets/js/main.js     Mobile menu, header on scroll, before/after slider and carousel, fade-ins,
                      home photo zoom, servizi opening, the walk in the home's house sketch
assets/img/           Photos (the old site's ones were filled in automatically, see step 3)
assets/img/progetti/  Project pictures (resized, no metadata, neutral names)
s/                    CV PDF   (filled in automatically, see step 3)
scripts/              Photo download list + script
.github/workflows/    Publishes the site on every push
```

## Going live

Do these **while the Squarespace site is still online** — the photos are copied from it.

1. **Push this folder to a new GitHub repo** (e.g. in Claude Code: "push this folder to a new GitHub repo called claradidonato.com").
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Go to the **Actions** tab and run **Deploy site** (or push any change). The first run downloads all photos
   and the CV from Squarespace, saves them into the repo, and publishes the site at
   `https://<your-username>.github.io/<repo-name>/`. Check that every page looks right there.
4. **Connect the domain** (GitHub recommends this order):
   1. Verify the domain: your GitHub profile → **Settings → Pages → Add a domain** → `claradidonato.com`, and add the TXT record it shows.
   2. Repo **Settings → Pages → Custom domain**: `www.claradidonato.com` → Save.
   3. Where the domain is managed (probably Squarespace → Domains → DNS settings), remove the old Squarespace records for `www` and `@`, then add:

      | Type  | Host | Value |
      |-------|------|-------|
      | CNAME | www  | `<your-username>.github.io` |
      | A     | @    | 185.199.108.153 |
      | A     | @    | 185.199.109.153 |
      | A     | @    | 185.199.110.153 |
      | A     | @    | 185.199.111.153 |

   4. Once GitHub shows the domain as working (can take up to a day), tick **Enforce HTTPS**.
5. Only when www.claradidonato.com shows the new site: cancel the Squarespace **website** plan.
   Keep the **domain** (or transfer it elsewhere first) — it's billed separately and the site needs it.

## Contact form

The form sends messages to `claradidonato.arch@gmail.com` through [FormSubmit](https://formsubmit.co) (free, no account).
The very first message sent from the live site triggers an **activation email to that Gmail** — Clara has to click
"Activate" once, then messages arrive normally. To use another address, change the `action="…"` line in `contatti/index.html`.

## Editing

- **Text**: edit the HTML file of the page. Each block has a comment saying what it is.
- **CV**: replace `s/arch-clara-di-donato-CV.pdf` and raise the `?v=` number of its link in `chisono/index.html`.
  Before publishing a new CV, check it hides what you want hidden: white marks drawn on a PDF only cover the text,
  they don't delete it (`_strumenti/pulisci-cv.py` deletes what lies under them).
- **New service**: copy one `<details>…</details>` block in `servizi/index.html`.
- **New project**: copy one `<article class="project">…</article>` block in `progetti/index.html`, give it a new `id`
  and number, add it to the list at the top of the page, and put its pictures (max ~2000 px wide) in `assets/img/progetti/`.
- **Virtual home staging photos**: put the image in `assets/img/` and add a `<li><img …></li>` line in the carousel in `progetti/index.html`.
- **Before/after slider**: a `<div class="compare">` with two pictures of the same view and size ratio (see the home page).
  If the "before" photo was taken at a slant, straighten it first so the two line up: `_strumenti/raddrizza.py`
  (outside the site folder) does it for the Casa E. wall, from landmarks measured with `_strumenti/lente.py`;
  `_strumenti/affina.py` then fine-tunes it by matching the edges of the two pictures.
- **Changed a picture?** Save it under a new file name, or add/raise a number at the end of its address in the
  page (`parete-fotomontaggio.jpg?v=2` → `?v=3`); otherwise browsers that visited the site before may keep
  showing the old one.
- **Opening drawing (home)**: the house sketch is cut into layers in `assets/img/casetta/` (scene, smoke, door,
  man, dog) by `_strumenti/casetta-livelli.py`, kept outside the site folder. `main.js` makes the man and the dog walk
  out once and flies the birds (timings, speed and the birds' shapes are at the top of its "house sketch" block);
  `style.css` sways the smoke and the tree crown.
  At rest the layers give back exactly `casetta.png`, which is still the tab icon.
- **Header & footer** are repeated in the five pages — change all five.
- **Colours, spacing, fonts**: variables at the top of `assets/css/style.css`.
- **After changing `style.css` or `main.js`**: raise the number in `style.css?v=9` / `main.js?v=9` in every page
  (e.g. to `?v=10`), otherwise browsers may keep using the old file together with the new pages.
- **Drawings from PDFs** (like the plan of Casa S.) are vector SVGs, not pictures, so lines stay sharp at
  any size. They are made with `_strumenti/pianta-svg.py` (kept outside the site folder), which also removes
  the title block and private labels from the file itself, not just from view.
- **Fonts**: the titles use IBM Plex Mono (same as before). The body text used Adelle Sans, an Adobe font that came with Squarespace,
  so it's replaced by the free look-alike Fira Sans. Both are stored in `assets/fonts/` (no Google Fonts calls).

Preview locally: run `python3 -m http.server` in this folder and open http://localhost:8000.
