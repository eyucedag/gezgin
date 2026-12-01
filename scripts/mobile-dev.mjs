#!/usr/bin/env node
/**
 * `pnpm mobile`: starts Expo (Expo Go, tunnel) and keeps the local checkout in sync with GitHub,
 * so new commits reach the phone without a manual `git pull` (Metro fast-refreshes changed files).
 *
 * Safety: only fast-forwards `main`; never touches a checkout with local modifications.
 * Flags: --no-sync (just start Expo), --sync-once (one sync, then exit; used for testing).
 */
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const isWin = process.platform === 'win32';
const args = process.argv.slice(2);
const noSync = args.includes('--no-sync');
const syncOnce = args.includes('--sync-once');
const expoArgs = args.filter((a) => !a.startsWith('--no-sync') && !a.startsWith('--sync-once'));
const INTERVAL_MS = 30_000;

const log = (msg) => console.log(`\x1b[36m[gezgin]\x1b[0m ${msg}`);
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const lockId = () => {
  try {
    return git('rev-parse', 'HEAD:pnpm-lock.yaml');
  } catch {
    return '';
  }
};

let busy = false;
function sync() {
  if (busy) return;
  busy = true;
  try {
    if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main') return;
    if (git('status', '--porcelain', '--untracked-files=no')) {
      log('Yerel değişiklik var; otomatik güncelleme atlandı.');
      return;
    }
    git('fetch', '--quiet', 'origin', 'main');
    const behind = git('rev-list', '--count', 'HEAD..origin/main');
    if (behind === '0') return;
    const lockBefore = lockId();
    git('merge', '--ff-only', '--quiet', 'origin/main');
    log(`${behind} yeni değişiklik indirildi: ${git('log', '-1', '--format=%s')}`);
    if (lockId() !== lockBefore) {
      log('Paket listesi değişti, pnpm install çalışıyor…');
      execFileSync('pnpm', ['install'], { cwd: root, stdio: 'inherit', shell: isWin });
      log('Paketler kuruldu. Uygulama hata verirse: Ctrl + C, sonra tekrar "pnpm mobile".');
    }
  } catch (e) {
    log(`Otomatik güncelleme başarısız: ${String(e.message ?? e).split('\n')[0]}`);
  } finally {
    busy = false;
  }
}

if (!noSync) sync();
if (syncOnce) process.exit(0);

const expo = spawn('pnpm', ['--filter', '@gezgin/mobile', 'exec', 'expo', 'start', '--go', '--tunnel', ...expoArgs], {
  cwd: root,
  stdio: 'inherit',
  shell: isWin,
});
const timer = noSync ? null : setInterval(sync, INTERVAL_MS);
if (!noSync) log('GitHub her 30 saniyede kontrol ediliyor; yeni kod gelince telefona kendiliğinden yansır.');

process.on('SIGINT', () => {}); // Ctrl+C reaches Expo directly; exit when it does.
expo.on('exit', (code) => {
  if (timer) clearInterval(timer);
  process.exit(code ?? 0);
});
