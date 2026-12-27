# Personal-Website
## Adding a post or project

1. In `content/blog/` or `content/projects/`, create a folder using the next number in that section, e.g. `002-new-entry/`. Higher numbers appear first. Unnumbered folders stay out of the build. Duplicate numbers within a section fail the build.
2. Add one Markdown file and a cover image with the same base name, e.g. `new-entry.md` and `new-entry.jpg`. The Markdown filename determines the article URL, so keep it stable. Posts and projects can include extra images.
3. Start the file with a heading such as `# My New Entry`. The first heading supplies the card, article and browser titles. Later headings stay in the article.
4. Run `python3 build.py` to rebuild `_site/`.
