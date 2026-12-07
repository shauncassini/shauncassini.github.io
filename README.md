# Personal website

Hugo site for [shauncassini.github.io](https://shauncassini.github.io/), using a vendored copy of the Terminal theme.

## Editing

- Homepage bio, contact links and publications: `content/_index.md`
- Navigation and site metadata: `config.toml`
- Older writing: `content/posts/` and `content/words.md`
- Small style overrides: `static/style.css`

Use **Hugo 0.125.7**, the version tested with this theme and pinned in CI.

```sh
hugo server --disableFastRender
```

For a production build:

```sh
hugo --minify --destination _site
```

Pull requests build the site and attach a `website` artifact for review. Changes to `main` publish the generated site to `gh-pages`. The historical `public/` directory is not used as build input or as the deployment destination.

The repository currently uses the GitHub Pages URL. When configuring a custom domain, add it to `static/CNAME`, update `baseURL` in `config.toml`, and configure the domain in GitHub Pages and DNS together.
