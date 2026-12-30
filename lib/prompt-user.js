const { parseArgs } = require('node:util');
const readline = require('node:readline/promises');

const usage = `Usage: underscores [options]

Generate an Underscores WordPress starter theme in the current directory.
Missing options are prompted for when run in a terminal.

Options:
  -n, --name <name>          Theme name (required)
  -g, --slug <slug>          Theme slug and directory name
  -d, --description <text>   Theme description
  -a, --author <name>        Author name
  -u, --url <url>            Author URL
  -s, --sass                Include Sass files (default)
      --no-sass             Exclude Sass files
      --woocommerce         Include WooCommerce boilerplate
  -k, --keep                Keep the downloaded ZIP file
  -h, --help                Show this help
`;

function slugify(name) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function collectOptions(args = process.argv.slice(2)) {
  const { values } = parseArgs({
    args,
    strict: true,
    options: {
      name: { type: 'string', short: 'n' },
      slug: { type: 'string', short: 'g' },
      description: { type: 'string', short: 'd' },
      author: { type: 'string', short: 'a' },
      url: { type: 'string', short: 'u' },
      author_uri: { type: 'string' },
      sass: { type: 'boolean', short: 's' },
      'no-sass': { type: 'boolean' },
      woocommerce: { type: 'boolean' },
      keep: { type: 'boolean', short: 'k' },
      help: { type: 'boolean', short: 'h' }
    }
  });

  if (values.help) return { help: true };
  if (values.sass && values['no-sass']) throw new Error('Use either --sass or --no-sass.');

  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const rl = interactive ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
  const ask = async (label, fallback = '') => {
    if (!rl) return fallback;
    const answer = (await rl.question(`${label}${fallback ? ` (${fallback})` : ''}: `)).trim();
    return answer || fallback;
  };

  try {
    const name = (values.name || await ask('Theme name')).trim();
    if (!name) throw new Error('Theme name is required. Pass --name or run in a terminal.');

    const slug = (values.slug || await ask('Theme slug', slugify(name))).trim();
    if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(slug)) {
      throw new Error('Theme slug must contain lowercase letters, numbers, hyphens, or underscores.');
    }

    const description = values.description ?? await ask('Description');
    const author = values.author ?? await ask('Author');
    const url = values.url ?? values.author_uri ?? await ask('Author URL');
    const yesNo = async (label, defaultYes) => {
      if (!rl) return defaultYes;
      for (;;) {
        const answer = (await ask(`${label} [y/n]`, defaultYes ? 'y' : 'n')).toLowerCase();
        if (answer === 'y' || answer === 'yes') return true;
        if (answer === 'n' || answer === 'no') return false;
        console.error('Please enter y or n.');
      }
    };
    const sass = values.sass ? true : values['no-sass'] ? false : await yesNo('Include Sass files?', true);
    const woocommerce = values.woocommerce ? true : await yesNo('Include WooCommerce boilerplate?', false);
    const keep = values.keep ? true : await yesNo('Keep ZIP file?', false);

    return { name, slug, description, author, url, sass, woocommerce, keep };
  } finally {
    rl?.close();
  }
}

module.exports = { collectOptions, slugify, usage };
