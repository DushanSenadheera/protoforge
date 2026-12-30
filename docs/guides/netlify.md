# Host the editor on Netlify

Netlify can serve the editor and simulator as a static site. Compiling stays on your own computer.

| Works                                       | Does not work                        |
| ------------------------------------------- | ------------------------------------ |
| Wiring, simulation and compiled examples    | Compiling sketches                   |
| Loading HEX files, export and import        | Running a changed sketch without HEX |
| HTTPS webhooks that allow the site's origin | The local test webhook               |

## Before you publish

The site includes example firmware built with the Arduino core (LGPL). Review the [license boundaries](../architecture.md#evidence-and-adoption-gates) first.

## Deploy

1. Push the repository to GitHub.
2. In Netlify, import the repository and choose the branch to publish.
3. Leave the build settings as they are. [netlify.toml](../../netlify.toml) sets the command, folder and headers, and `.nvmrc` sets the Node version. No environment variables are needed.
4. Deploy. The build downloads the Arduino toolchain to compile the examples.
5. Open the site and run the blink and **RGB mixer** examples.

Projects are saved in each visitor's browser, separately for each site address. Export a project to move it.

## Check the build locally

```sh
npm run build:hosted
node --test tests/e2e/hosted.test.ts
```

The files are in `dist/hosted`.
