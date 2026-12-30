# underscores

Create a WordPress starter theme from the [Underscores generator](https://underscores.me/) without leaving your terminal. This CLI sends your theme details to the generator, downloads the ZIP, and extracts the theme into your current directory.

Requires Node.js 20 or newer and an internet connection. Theme generation depends on `underscores.me` being available.

## Install

```sh
npm install -g underscores
```

## Create a theme

From your WordPress installation's `wp-content/themes` directory, run:

```sh
underscores
```

The CLI prompts for a theme name and any other details you have not supplied. The generated theme appears in a directory named after its slug.

To provide options on the command line:

```sh
underscores --name "My Great Theme" --slug my-great-theme \
  --author "Jane Doe" --url https://example.com \
  --no-sass --woocommerce --keep
```

When running without an interactive terminal, `--name` is required. Omitted options use the defaults below, so `underscores --name "My Great Theme"` is enough for a script.

## Options

| Option | Description | Default when not prompted |
| --- | --- | --- |
| `-n, --name <name>` | Theme name | Required |
| `-g, --slug <slug>` | Theme slug and output directory | Derived from the name |
| `-d, --description <text>` | Theme description | Empty |
| `-a, --author <name>` | Author name | Empty |
| `-u, --url <url>` | Author URL | Empty |
| `-s, --sass` | Include Sass files | Enabled |
| `--no-sass` | Exclude Sass files | — |
| `--woocommerce` | Include WooCommerce boilerplate | Disabled |
| `-k, --keep` | Save `<slug>.zip` alongside the theme | Disabled |
| `-h, --help` | Show command help | — |

`--author_uri` is also accepted as an alias for `--url`. A slug must start and end with a lowercase letter or number; single hyphens or underscores can separate its parts.

The CLI does not overwrite an existing theme directory or a ZIP file saved with `--keep`. It checks the download before extraction and exits with an error if generation fails.
