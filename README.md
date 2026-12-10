# Personal website

Hugo site for [shauncassini.com](https://shauncassini.com/), using a vendored copy of the Terminal theme.

## Editing in the browser

Visit `/admin/` and choose **Open editor** to use [Pages CMS](https://app.pagescms.org/github/shauncassini/shauncassini.github.io). Sign in with GitHub and install the Pages CMS app, restricted to this repository. The hosted editor is free for these features; no password, token or OAuth secret belongs in this repository.

The editor reads `.pages.yml` from the selected branch:

- **CV & homepage:** name, bio, experience, education, publications, links and writing. Drag homepage sections to reorder them, or turn off their visibility switches. List entries are also reorderable.
- **Posts:** Markdown source editing preserves the existing maths, HTML and Hugo shortcodes. New posts start as drafts.
- **Personal → Words (unpublished):** the preserved word collection. These files are outside Hugo's published directories. The repository and its history are public, so “unpublished” does not mean private.

Saving on `main` commits the change and triggers deployment. For a preview/review, choose a working branch and open a pull request. Until this PR is merged, select `codex/refresh-personal-site` in the editor; the existing main branch has no CMS configuration yet.

The `/admin/` page is only an entry point. Authentication and repository write permission are enforced by GitHub and Pages CMS, not by hiding a page or a browser-only password.

## Editing locally

- CV content and section order: `data/profile.json`
- Public homepage: `layouts/index.html` and `layouts/partials/cv/`
- Older writing: `content/posts/`
- Unpublished collection and historical CV/Words source: `personal/`
- Site metadata: `config.toml`; public header/description also use profile data
- Style overrides: `static/style.css`

Use **Hugo 0.125.7**, the version tested with this theme and pinned in CI.

```sh
hugo server --disableFastRender
```

For a production build (clean the destination to remove previously published files):

```sh
hugo --minify --cleanDestinationDir --destination _site
```

Pull requests build the site and attach a `website` artifact for review. Changes to `main` publish the generated site to `gh-pages`. The historical `public/` directory is not used as build input or as the deployment destination. Do not deploy the repository itself; only the Hugo output should be published.

The custom domain is `shauncassini.com`. Keep `static/CNAME` in the published output so deployments retain the domain binding. GoDaddy DNS must point the apex A records at GitHub Pages and `www` at `shauncassini.github.io`; GitHub Pages handles the domain and HTTPS certificate.
