# Personal website

## Adding a post or project

1. Create a folder such as `content/blog/002-2026-12-28/` or `content/projects/002-2026-12-28/`. Use the next number in that section followed by the publication date in `YYYY-MM-DD` format. Higher numbers appear first. Unnumbered folders stay out of the build. Duplicate numbers and invalid dates fail the build.
2. Add a Markdown file and a cover with matching base names, such as `002-2026-12-28.md` and `002-2026-12-28.jpg`. Reference additional figures in Markdown using relative paths.
3. Start with a heading such as `# My New Entry`. The first heading supplies the card, article and browser titles. The folder supplies the article URL and the date shown above the title. Changing the heading keeps the URL intact.
4. Run `python3 build.py` with libcmark-gfm or libcmark installed to preview the site in `_site/`.

## Published images

The GitHub Pages workflow runs on pushes to `main` and manual dispatches. It compresses the published copies of local content images, keeping the originals in Git.

| Image | Target size |
| --- | --- |
| Inline figure | 80–200 KB |
| Cover used on cards and article banners | 150–300 KB |

Images already under the upper limit pass through unchanged, even below the target range. Larger images become WebP. The encoder tries lower quality settings before reducing dimensions further. Oversized SVGs become static raster images and animated images use animated WebP.

To run the same build locally in a Python 3.12 virtual environment, use

```sh
python3 -m pip install "Pillow>=11.3,<13" "resvg-py==0.2.0"
python3 build.py --optimize-images
```
