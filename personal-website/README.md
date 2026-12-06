# Personal Website

The site includes the homepage, About page, Weblog, and Projects. The Weblog and Projects pages share a layout and are built from Markdown and images.

## Publish for the first time

1. Unzip the download. Open the `personal-website` folder and check that it contains `index.html`, `build.py`, and `content/`. The workflow is already included at `.github/workflows/pages.yml`. On macOS, press **Command + Shift + .** in Finder to see hidden folders.
2. Install [GitHub Desktop](https://desktop.github.com/) and sign in to GitHub. Open Terminal, type `cd ` with a space after it, drag the extracted `personal-website` folder into Terminal, then press Return. Initialize the repository with this command.

   ```sh
   git init -b main
   ```

3. In GitHub Desktop, choose **File → Add Local Repository** and select that folder. In **Changes**, make sure the workflow appears along with the site files. Enter `Initial website` as the summary and click **Commit to main**.
4. Click **Publish repository**. For a personal site at `https://YOUR-USERNAME.github.io/`, name the repository `YOUR-USERNAME.github.io`, using your actual GitHub username. If you already have a repository with that name, publish this one as `personal-website`. Its default address will be `https://YOUR-USERNAME.github.io/personal-website/`. Clear **Keep this code private** to use GitHub Pages on GitHub Free. This makes the source files and images public on GitHub.
5. Open the repository on GitHub. Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. The project already includes the workflow, so you can leave the suggested templates alone.
6. Go to **Actions → Publish website → Run workflow**, select **main**, and click **Run workflow**. The first automatic run may have reached deployment before you enabled Pages. Starting this run after step 5 gives you a fresh deployment.
7. Open the successful run and follow the URL under the **deploy** job, or get it from **Settings → Pages**. Check the home page and open one article from each listing.

[GitHub Desktop publishing guide](https://docs.github.com/en/desktop/adding-and-cloning-repositories/adding-an-existing-project-to-github-using-github-desktop) · [GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Running a workflow manually](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

## Publish an article

1. In Finder, drop an article folder into `content/blog/` for the Weblog or `content/projects/` for Projects.
2. Put one Markdown file and one cover image in the folder. Give both the same name before the extension, such as `a-weekend-with-ray-tracing.md` and `a-weekend-with-ray-tracing.png`. The builder turns the Markdown filename into the display title and article URL. Keep the filename unique within its section. Keep it when updating a published article so the URL stays the same.
3. For a project, add any extra images to that folder and reference them in Markdown, for example `![Hexagonal aperture render](hexagonal-aperture.png)`. A Weblog bundle uses one image.
4. In GitHub Desktop, review **Changes**, enter a short summary, click **Commit to main**, and click **Push origin**. Wait for **Actions → Publish website** to turn green. The article will appear on the corresponding listing automatically.

The existing bundles in `content/blog/notes-on-looking/` and `content/projects/aperture-study/` show both formats.

## What GitHub Actions runs

The included workflow runs when you push to `main` or run it manually from `main`. It installs Python and the Markdown library, then runs `python3 build.py`. The builder checks the bundles, regenerates the article pages and listings, and copies their cover images and linked files into `_site/`. GitHub Pages publishes that folder as a deployment artifact. For a failed run, open the failed step in **Actions**. Bundle errors include the folder and the missing or invalid file.

## Preview locally

Start the preview from the repository folder.

```sh
python3 build.py
python3 -m http.server 8000 --directory _site
```

Open [http://localhost:8000](http://localhost:8000). Run the build again after changing an article and refresh the browser. The preview needs Python 3.9 or later and the cmark-gfm or cmark shared library. On Debian or Ubuntu, install `libcmark-gfm-dev` if it is missing. Git ignores `_site/` because it is regenerated from the project sources.
