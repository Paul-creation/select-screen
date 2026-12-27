// 디스코드 요청 서명(Ed25519) 확인 — 원본 body 그대로 검증한다
import { createPublicKey, verify } from 'crypto';

export const MAX_AGE_SECONDS = 5 * 60;
const SPKI_PREFIX = '302a300506032b6570032100'; // 32바이트 Ed25519 공개 키를 DER로 감싸는 앞부분

export function verifyDiscordRequest(publicKeyHex: string, signatureHex: string | null, timestamp: string | null, rawBody: Buffer, now = Date.now()): boolean {
  if (!/^[0-9a-f]{64}$/i.test(publicKeyHex) || !/^[0-9a-f]{128}$/i.test(signatureHex ?? '') || !/^\d{1,12}$/.test(timestamp ?? '')) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false;
  try {
    const key = createPublicKey({ key: Buffer.from(SPKI_PREFIX + publicKeyHex, 'hex'), format: 'der', type: 'spki' });
    return verify(null, Buffer.concat([Buffer.from(timestamp!), rawBody]), key, Buffer.from(signatureHex!, 'hex'));
  } catch {
    return false;
  }
}
