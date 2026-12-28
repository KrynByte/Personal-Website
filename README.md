# Vibe Coding a Website

[Visit the website](https://krynbyte.github.io/Personal-Website/) · [Read the project post](https://krynbyte.github.io/Personal-Website/projects/001-2026-12-06.html)

I’d had a picture of this website in my head for about a year. I wanted a black-and-white pixelated wallpaper, somewhere to put my projects and a weblog. I had very little web development experience and a fair bit of scepticism about AI coding tools, so I tried an experiment. Could I get the site I wanted by describing it to Codex, without writing or reviewing the code myself?

The first prototype was fun. I could describe how a grid of 16 × 16 pixel tiles should use different patterns of white dots to create seven shades of grey, then see it moving on screen. Getting the spacing, typography and interactions right took a lot more back and forth. Codex kept making design decisions for me, and I leaned on what I already knew about programming to explain what I wanted changed.

I got a working site in about a day. Between waiting for changes and correcting them, I doubt I saved much time over an experienced web developer. What I did get was the chance to build something I’d been putting off for a year.

The site uses HTML, CSS and JavaScript. GitHub Actions runs a small Python build that turns Markdown into pages and compresses images for GitHub Pages.
