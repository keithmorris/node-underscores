const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const AdmZip = require('adm-zip');
const { collectOptions, slugify } = require('../lib/prompt-user');
const { createFormData, validateArchive, downloadTheme } = require('../lib/theme');

const options = {
  name: 'Test Theme', slug: 'test-theme', description: 'A test', author: 'Jane',
  url: 'https://example.com', sass: false, woocommerce: true, keep: true
};

test('CLI options and form fields match the generator', async () => {
  assert.equal(slugify('Café Theme!'), 'cafe-theme');
  const parsed = await collectOptions([
    '-n', options.name, '-g', options.slug, '--no-sass', '--woocommerce', '-k'
  ]);
  assert.equal(parsed.slug, options.slug);
  assert.equal(parsed.sass, false);
  assert.equal(parsed.woocommerce, true);
  assert.equal(parsed.keep, true);
  const form = createFormData(options);
  assert.equal(form.get('underscoresme_name'), options.name);
  assert.equal(form.get('underscoresme_woocommerce'), '1');
  assert.equal(form.has('underscoresme_sass'), false);
  await assert.rejects(collectOptions(['--name', 'x', '--slug', '../escape']), /slug must/);
});

test('downloads and extracts a theme without replacing an existing directory', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'underscores-test-'));
  try {
    const zip = new AdmZip();
    zip.addFile('test-theme/style.css', Buffer.from('/* Theme Name: Test Theme */'));
    const payload = zip.toBuffer();
    const mockFetch = async (_url, request) => {
      assert.equal(request.method, 'POST');
      assert.equal(request.body.get('underscoresme_slug'), 'test-theme');
      return new Response(payload, { headers: { 'content-type': 'application/zip' } });
    };
    const target = await downloadTheme(options, directory, mockFetch);
    assert.equal(await fs.readFile(path.join(target, 'style.css'), 'utf8'), '/* Theme Name: Test Theme */');
    assert.deepEqual(await fs.readFile(path.join(directory, 'test-theme.zip')), payload);
    await assert.rejects(downloadTheme(options, directory, mockFetch), /already exists/);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('rejects unexpected ZIP entries', () => {
  const good = { entryName: 'test-theme/style.css', isDirectory: false, header: { attr: 0, size: 10 } };
  const archive = entries => ({ getEntries: () => entries });
  assert.throws(() => validateArchive(archive([good, { ...good, entryName: '../escape' }]), options.slug), /Unsafe ZIP entry/);
  assert.throws(() => validateArchive(archive([good, good]), options.slug), /Duplicate ZIP entry/);
  assert.throws(() => validateArchive(archive([{ ...good, header: { attr: 0o120000 << 16, size: 10 } }]), options.slug), /Unsupported ZIP entry/);
  assert.throws(() => validateArchive(archive([{ ...good, entryName: 'test-theme/readme.txt' }]), options.slug), /did not return/);
});
