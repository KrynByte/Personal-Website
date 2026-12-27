# Vibe Coding a Website

- No, an LLM did not write this, I really do just like using em dashes.

### The Motivation

I was and still am a staunch critic and sceptic of AI or more specifically LLM tools, they remain to be effectively humanities greatest plagiarism machine and every companies gateway to a human-pest free world. But this is far ahead in the future (I hope).

Despite my distain, gone are the days when AI was considered mediocre or "just an intern" at coding, it's the status quo in most major companies that LLM's have become the thinking factory and we, as humans, the conveyor belts of information. The paid versions are objectively very capabale right now, and nobody can deny they are incredibly tempting to speed up any form of work, just the thought of "I have better thinkgs to do" is enough to trigger a cascade of shortcuts and "10x-ing" one's workflow (in theory).

I have ben dreaming of building my personal website for a long while now - A pixelated wallpaper, projects page and personal blog (or weblog) - all in my head for a year. The problem? I have no money and no web-dev skills whatsoever. Perhaps this is my moment to try the drug everyone's been raving about, I already use it avidly for various projects and know it's limits, engineering and prompt behaviour quite well.

And so, I went all in, zero coding or reviewing whatsoever, full throttle on that tech-bro dream. Probably the best place to start given low-risk on a Github Pages hosted website.

### My experience

The first prompts were oddly magical, it had been a long while since I had felt that childlike feeling of just building. There was nothing in my way, no weird console bug messages or issues with my setup that takes hours to fix and has nothing to do with my actual code.

The best analogy I can think of is "world edit" a world building mod build for minecraft, where instead of placing blocks, you could now construct primitives, shape landscapes, mold buildings and copy and paste parts of the world. 

![Minecraft World Edit](<mcworldedit.jpeg>)

The big caveat was that it required a LOT of prompting, tiny issues, misunderstandings and forced styles on the part of codex. It always wanted to retreat to its cozy purple gradient slop website look when it didn't know what do to and would code elements ahead of me. On top of this I only obtained this end result having known a lot about programming principles, ideas and approaches. Clear text, layout, spacing and visual variation was not part of its vocabulary. I knew this from beforehand, almost in caution giving it as detailed of a prompt as possible from the start:

```
I have this target graphic ui element i want to draft as a possibility for a github pages hosted website, correct the following draft code and try to create a background effect of perlin noise gradients with the following dithering effect:

the graphic should contain much larger squares and each square should be a small 16x16 image of black and white pixels. to variate these squares in brightness we must create 7 variations of square with different patterns of white pixels. the way to achieve brightness is to populate every nth pixel of a brightness level with a white pixel where n is decreasing so for example brightness = 0 n=257 so the whole square is black, when brightness = 2, n =9 every 9th pixel is white in the square etc. the whole image in general will contain only black and white pixels but using the 7 levels of brightness (0= totally black, 6=totally white). recompile this ui prototype to implement this gradient feature and larger squares.
```

![Black-and-white dot matrix pattern](<Black and White Pattern.jpeg>)

The project did progress fast but it's important to keep in mind that this was an unbelievably simple task when compared to production usage. To go even further, with the amount of time I spent waiting and fixing issues, an exerienced web-developer with some familiarity with mathematics could have easily build this version, if not a better one in the same amount of time, about a day. It's a more critical reality than just "10x-ing" your workflow, it's still time consuming and no, the brain does not like context switching. If anything its fairly damaging to interrupt sessions of deep thought, waiting or scrolling is often the only option before the agent has done its thing.

After this little head-irst dive, I am convinved the next layer of abstraction from code is indeed vibe-coding for most higher level languages and purposes, it's just way faster to word it out and not spend a day working on things not relevant to you. As much as I would love for the world to come together and halt datacenter production, this is just the reality we must adjust to. Perhaps I'll write a more fiery perspective on my weblog page (yes, I'm not calling it a blog).

Till next post, enjoy playing with the page :)