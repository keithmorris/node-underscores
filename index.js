#!/usr/bin/env node
const { collectOptions, usage } = require('./lib/prompt-user');
const { downloadTheme } = require('./lib/theme');

async function main() {
  const options = await collectOptions();
  if (options.help) {
    console.log(usage);
    return;
  }

  console.log('Generating and downloading theme.');
  const directory = await downloadTheme(options, process.cwd());
  console.log(`Theme ready in ${directory}`);
}

main().catch(error => {
  console.error(`underscores: ${error.message}`);
  process.exitCode = 1;
});
