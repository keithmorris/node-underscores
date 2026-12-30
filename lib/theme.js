const fs = require('node:fs/promises');
const path = require('node:path');
const AdmZip = require('adm-zip');

const GENERATOR_URL = 'https://underscores.me/';
const MAX_ZIP_BYTES = 20 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024;

function createFormData(options) {
  const form = new URLSearchParams({
    underscoresme_generate: '1',
    underscoresme_name: options.name,
    underscoresme_slug: options.slug,
    underscoresme_author: options.author,
    underscoresme_author_uri: options.url,
    underscoresme_description: options.description,
    underscoresme_generate_submit: 'Generate'
  });
  if (options.sass) form.set('underscoresme_sass', '1');
  if (options.woocommerce) form.set('underscoresme_woocommerce', '1');
  return form;
}

function validateArchive(zip, slug) {
  const entries = zip.getEntries();
  if (entries.length === 0) throw new Error('The generator returned an empty ZIP file.');
  const seen = new Set();
  let size = 0;
  let hasStyle = false;

  for (const entry of entries) {
    const name = entry.entryName;
    const parts = name.split('/');
    if (name.includes(String.fromCharCode(92)) || name.includes(String.fromCharCode(0)) ||
        parts[0] !== slug ||
        parts.some(part => part === '.' || part === '..') ||
        (parts.length < 2 && !entry.isDirectory)) {
      throw new Error(`Unsafe ZIP entry: ${name}`);
    }
    if (seen.has(name)) throw new Error(`Duplicate ZIP entry: ${name}`);
    seen.add(name);

    const mode = (entry.header.attr >>> 16) & 0xffff;
    const fileType = mode & 0o170000;
    if (fileType && fileType !== 0o100000 && fileType !== 0o040000) {
      throw new Error(`Unsupported ZIP entry: ${name}`);
    }
    if (mode & 0o6000) throw new Error(`Unsafe ZIP permissions: ${name}`);

    size += entry.header.size;
    if (size > MAX_UNCOMPRESSED_BYTES) throw new Error('The generated theme is too large.');
    if (name === `${slug}/style.css`) hasStyle = true;
  }
  if (!hasStyle) throw new Error('The generator did not return a WordPress theme.');
}

async function downloadTheme(options, destination, fetchImpl = fetch) {
  const target = path.join(destination, options.slug);
  const zipPath = path.join(destination, `${options.slug}.zip`);
  if (await fs.stat(target).then(() => true, () => false)) {
    throw new Error(`Directory already exists: ${target}`);
  }
  if (options.keep && await fs.stat(zipPath).then(() => true, () => false)) {
    throw new Error(`ZIP file already exists: ${zipPath}`);
  }

  const response = await fetchImpl(GENERATOR_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: createFormData(options),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`Generator returned HTTP ${response.status}.`);
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/zip')) {
    throw new Error('Generator did not return a ZIP file.');
  }
  if (!response.body) throw new Error('Generator returned no data.');

  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > MAX_ZIP_BYTES) {
      throw new Error('The generated ZIP file is too large.');
    }
    chunks.push(Buffer.from(chunk));
  }
  const buffer = Buffer.concat(chunks, bytes);
  if (buffer.length < 4 || buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('Generator returned an invalid ZIP file.');
  }
  const zip = new AdmZip(buffer);
  validateArchive(zip, options.slug);

  const stage = await fs.mkdtemp(path.join(destination, '.underscores-'));
  try {
    zip.extractAllTo(stage, false);
    await fs.rename(path.join(stage, options.slug), target);
    if (options.keep) await fs.writeFile(zipPath, buffer, { flag: 'wx' });
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
  return target;
}

module.exports = { createFormData, validateArchive, downloadTheme };
