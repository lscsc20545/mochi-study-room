import { useSyncExternalStore } from 'react';
import { init, isOhMyGameError, type OhMyGame } from '../ohmygame/client.js';
import { actions, getSaveFile, subscribeSave } from './store';
import type { SaveFile } from './types';

const SAVE_KEY = 'mochi-save-v1';

export interface CloudState {
  status: 'idle' | 'loading' | 'ready' | 'unavailable' | 'error';
  /** 게임 서비스에 저장이 닿는지 */
  cloud: boolean;
  /** 로그인을 제공하는지 */
  authAvailable: boolean;
  playerName?: string;
  lastSync?: number;
  message?: string;
  busy: boolean;
}

let sdk: OhMyGame | null = null;
let initPromise: Promise<OhMyGame | null> | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let version = 0;
const listeners = new Set<() => void>();

let state: CloudState = {
  status: 'idle',
  cloud: false,
  authAvailable: false,
  busy: false,
};

function setState(patch: Partial<CloudState>) {
  state = { ...state, ...patch };
  version += 1;
  for (const listener of listeners) listener();
}

export function useCloud(): CloudState {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
    () => version,
  );
  return state;
}

function friendlyError(error: unknown): string {
  if (isOhMyGameError(error)) {
    switch (error.code) {
      case 'offline':
        return '인터넷이 연결되어 있지 않아요. 연결되면 자동으로 다시 보내요.';
      case 'quota_exceeded':
        return '저장 공간이 부족해요. 사진을 뺀 기록만 동기화돼요.';
      case 'rate_limited':
        return '잠시 뒤에 다시 시도해 주세요.';
      case 'not_configured':
        return '이 환경에서는 클라우드 동기화를 쓸 수 없어요.';
      case 'cancelled':
        return '로그인 창을 닫았어요.';
      default:
        return error.message;
    }
  }
  return error instanceof Error ? error.message : '알 수 없는 오류가 났어요.';
}

/** 사진(dataURL)은 용량이 커서 클라우드 사본에서 뺍니다. */
function stripForCloud(save: SaveFile): SaveFile {
  return {
    ...save,
    profiles: save.profiles.map((profile) => ({
      ...profile,
      decks: profile.decks.map((deck) => ({ ...deck, photo: undefined })),
    })),
  };
}

async function shouldInit(): Promise<{ ok: boolean; message?: string }> {
  try {
    const response = await fetch(new URL('manifest.json', document.baseURI).href, { cache: 'no-store' });
    if (!response.ok) return { ok: false };
    const manifest = (await response.json()) as { cloud?: { serverUrl?: string } };
    const serverUrl = manifest.cloud?.serverUrl;
    if (!serverUrl) return { ok: false };
    const isLoopback = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
    const serviceHost = new URL(serverUrl).hostname;
    const pageHost = window.location.hostname;
    // 로컬 서비스를 가리키는 매니페스트를 외부 주소에서 쓰면 연결할 수 없습니다.
    if (isLoopback(serviceHost) && !isLoopback(pageHost)) {
      return {
        ok: false,
        message: '이 주소에서는 계정 동기화를 쓸 수 없어요. OhMyGame에서 발행하면 로그인과 동기화가 켜집니다.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function initCloud(): Promise<CloudState> {
  if (initPromise) {
    await initPromise;
    return state;
  }
  setState({ status: 'loading' });
  initPromise = (async () => {
    const check = await shouldInit();
    if (!check.ok) {
      setState({ status: 'unavailable', message: check.message });
      return null;
    }
    const isLoopback = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    try {
      const game = await init(isLoopback(window.location.hostname) ? { allowLocalhost: true } : {});
      sdk = game;
      setState({
        status: 'ready',
        cloud: game.storage.cloud,
        authAvailable: game.auth.available,
        playerName: game.auth.player?.name,
      });
      game.auth.onAuthChange((player) => {
        setState({ playerName: player?.name });
        if (player) void pullThenPush();
      });
      subscribeSave(schedulePush);
      if (game.auth.player) void pullThenPush();
      return game;
    } catch (error) {
      setState({ status: 'unavailable', message: friendlyError(error) });
      return null;
    }
  })();
  await initPromise;
  return state;
}

async function push(): Promise<void> {
  if (!sdk || !sdk.auth.player) return;
  const file = getSaveFile();
  const payload = { savedAt: file.savedAt ?? Date.now(), save: stripForCloud(file) };
  try {
    await sdk.storage.set(SAVE_KEY, payload);
    setState({ lastSync: Date.now(), message: undefined });
  } catch (error) {
    setState({ message: friendlyError(error) });
  }
}

function schedulePush() {
  if (!sdk || !sdk.auth.player) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void push();
  }, 6000);
}

async function pull(): Promise<boolean> {
  if (!sdk || !sdk.auth.player) return false;
  try {
    const remote = await sdk.storage.get<{ savedAt?: number; save?: SaveFile }>(SAVE_KEY);
    if (!remote?.save) return false;
    const localAt = getSaveFile().savedAt ?? 0;
    if ((remote.savedAt ?? 0) > localAt) {
      actions.replaceSave(remote.save);
      setState({ lastSync: Date.now(), message: '다른 기기의 기록을 불러왔어요' });
      return true;
    }
    return false;
  } catch (error) {
    setState({ message: friendlyError(error) });
    return false;
  }
}

async function pullThenPush() {
  await pull();
  await push();
  setState({ busy: false });
}

export async function signIn(): Promise<void> {
  if (!sdk) return;
  setState({ busy: true });
  try {
    await sdk.auth.signIn();
    setState({ playerName: sdk.auth.player?.name, busy: false });
    await pullThenPush();
  } catch (error) {
    setState({ busy: false, message: friendlyError(error) });
  }
}

export async function signOut(): Promise<void> {
  if (!sdk) return;
  setState({ busy: true });
  try {
    await sdk.auth.signOut();
    setState({ playerName: undefined, lastSync: undefined, message: undefined, busy: false });
  } catch (error) {
    setState({ busy: false, message: friendlyError(error) });
  }
}

export async function syncNow(): Promise<void> {
  if (!sdk) return;
  setState({ busy: true });
  await pullThenPush();
}
