import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import * as tar from 'tar';
import unbzip2 from 'unbzip2-stream';
import { CACHE_DIR, SOURCES } from './config';

export interface DownloadedSources {
  jpn: string;
  eng: string;
  links: string;
  transcriptions: string;
  kanjiData: string;
  jmdict: string;
  kanjidic: string;
  versions: Record<string, string>;
}

/**
 * Request headers for `url`. GitHub API calls carry GH_TOKEN (or GITHUB_TOKEN) when one is set,
 * which lifts the anonymous rate limit; no other host ever gets the token.
 */
export function requestHeaders(
  url: string,
  env: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const headers: Record<string, string> = { 'User-Agent': 'kanatrainer-generator', Accept: '*/*' };
  const token = env['GH_TOKEN'] || env['GITHUB_TOKEN'];
  if (token && new URL(url).hostname === 'api.github.com') {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: requestHeaders(url) });
  if (!res.ok || !res.body) throw new Error(`GET ${url} failed: ${res.status}`);
  return res;
}

const body = (res: Response): Readable => Readable.fromWeb(res.body as never);

/** Downloads to a temp name first so an interrupted run never leaves a half file in the cache. */
async function toFile(path: string, ...streams: NodeJS.ReadWriteStream[]): Promise<void> {
  const tmp = `${path}.part`;
  const [source, ...rest] = streams;
  await pipeline(source, ...rest, createWriteStream(tmp));
  renameSync(tmp, path);
}

async function downloadBz2(url: string, path: string): Promise<string> {
  const res = await get(url);
  await toFile(path, body(res) as unknown as NodeJS.ReadWriteStream, unbzip2());
  return res.headers.get('last-modified') ?? '';
}

async function downloadTgzJson(url: string, path: string): Promise<void> {
  const res = await get(url);
  const dir = resolve(`${path}.extract`);
  const archive = `${path}.tgz`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await toFile(archive, body(res) as unknown as NodeJS.ReadWriteStream);
  await tar.extract({ file: archive, cwd: dir });
  rmSync(archive, { force: true });
  const json = readdirSync(dir).find((f) => f.endsWith('.json'));
  if (!json) throw new Error(`no .json file inside ${url}`);
  renameSync(join(dir, json), path);
  rmSync(dir, { recursive: true, force: true });
}

interface Release {
  tag_name: string;
  assets: { name: string; browser_download_url: string }[];
}

/**
 * Downloads every source into the cache, replacing what is there, and records their versions in
 * versions.json. With `offline`, reuses the cache and its versions.json without any request.
 */
export async function downloadSources(opts: { offline: boolean }): Promise<DownloadedSources> {
  mkdirSync(CACHE_DIR, { recursive: true });
  const paths = {
    jpn: join(CACHE_DIR, 'jpn_sentences.tsv'),
    eng: join(CACHE_DIR, 'eng_sentences.tsv'),
    links: join(CACHE_DIR, 'jpn-eng_links.tsv'),
    transcriptions: join(CACHE_DIR, 'jpn_transcriptions.tsv'),
    kanjiData: join(CACHE_DIR, 'kanji.json'),
    jmdict: join(CACHE_DIR, 'jmdict-eng.json'),
    kanjidic: join(CACHE_DIR, 'kanjidic2-en.json'),
  };
  const versionsPath = join(CACHE_DIR, 'versions.json');

  if (opts.offline) {
    const missing = [...Object.values(paths), versionsPath].filter((p) => !existsSync(p));
    if (missing.length > 0) {
      throw new Error(`--offline: missing cached files: ${missing.join(', ')}`);
    }
    return { ...paths, versions: JSON.parse(readFileSync(versionsPath, 'utf8')) };
  }

  // versions.json describes the cached files, so it is dropped until they are all downloaded again:
  // an interrupted run then fails --offline instead of pairing new files with old versions
  rmSync(versionsPath, { force: true });
  const versions: Record<string, string> = {};
  const step = (label: string): void => console.log(`download ${label}`);

  step('tatoeba jpn');
  const stamps = [await downloadBz2(SOURCES.tatoebaJpn, paths.jpn)];
  step('tatoeba eng');
  stamps.push(await downloadBz2(SOURCES.tatoebaEng, paths.eng));
  step('tatoeba links');
  stamps.push(await downloadBz2(SOURCES.tatoebaLinks, paths.links));
  step('tatoeba transcriptions');
  stamps.push(await downloadBz2(SOURCES.tatoebaTranscriptions, paths.transcriptions));
  const stamp = stamps.find((s) => s);
  versions['tatoeba'] = stamp ? new Date(stamp).toISOString().slice(0, 10) : 'unknown';

  step('kanji-data');
  const res = await get(SOURCES.kanjiData);
  await toFile(paths.kanjiData, body(res) as unknown as NodeJS.ReadWriteStream);
  versions['kanji-data'] = /\/([0-9a-f]{40})\//.exec(SOURCES.kanjiData)?.[1] ?? 'unknown';

  const release = (await (await get(SOURCES.jmdictSimplifiedRelease)).json()) as Release;
  versions['jmdict-simplified'] = release.tag_name;
  const asset = (re: RegExp): string => {
    const found = release.assets.find((a) => re.test(a.name));
    if (!found) throw new Error(`release ${release.tag_name}: no asset matching ${re}`);
    return found.browser_download_url;
  };
  step('jmdict-eng');
  await downloadTgzJson(asset(/^jmdict-eng-[^-]+\.json\.tgz$/), paths.jmdict);
  step('kanjidic2-en');
  await downloadTgzJson(asset(/^kanjidic2-en-[^-]+\.json\.tgz$/), paths.kanjidic);

  writeFileSync(versionsPath, JSON.stringify(versions, null, 2) + '\n');
  return { ...paths, versions };
}
