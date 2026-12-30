# underscores

A command line shortcut for the [Underscores theme generator](https://underscores.me/). It submits the same form as the website, downloads the resulting WordPress starter theme, and extracts it into the current directory.

## Requirements

Node.js 20 or newer and access to `https://underscores.me/`. The generated theme depends on that website remaining available.

## Install

```sh
npm install -g underscores
```

## Use

Run `underscores` in your `wp-content/themes` directory to answer interactive prompts. You can also provide options, which is useful in scripts:

```sh
underscores --name "My Great Theme" --slug my-great-theme \
  --description "A starter theme" --author "Jane Doe" \
  --url https://example.com --no-sass --woocommerce --keep
```

Only `--name` is required. If run in a terminal, missing options are prompted for. Without a terminal, the slug is derived from the name, Sass is enabled, WooCommerce boilerplate is disabled, and the ZIP is not saved. The generated theme is placed in a directory named after its slug. The command refuses to replace an existing theme directory or kept ZIP file.

| Option | Meaning |
| --- | --- |
| `-n, --name` | Theme name |
| `-g, --slug` | Theme slug and output directory name |
| `-d, --description` | Theme description |
| `-a, --author` | Author name |
| `-u, --url` | Author URL (`--author_uri` is also accepted) |
| `-s, --sass` | Include Sass files (the default) |
| `--no-sass` | Exclude Sass files |
| `--woocommerce` | Include WooCommerce boilerplate |
| `-k, --keep` | Keep the downloaded ZIP |
| `-h, --help` | Show help |

The command checks the response and ZIP contents before extraction. Network and generator errors cause a nonzero exit status.
