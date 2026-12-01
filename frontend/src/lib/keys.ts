import nacl from "tweetnacl";

const te = new TextEncoder();
export const toB64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
export const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const slot = (wallet: string) => `pda-chat:key:${wallet}`;

async function wrapKey(passphrase: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", te.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export const hasStoredKey = (wallet: string) => !!localStorage.getItem(slot(wallet));
export const forgetKey = (wallet: string) => localStorage.removeItem(slot(wallet));

/** Generates an X25519 keypair and stores the secret half encrypted with the passphrase. */
export async function createKey(wallet: string, passphrase: string) {
  const kp = nacl.box.keyPair();
  const salt = nacl.randomBytes(16);
  const iv = nacl.randomBytes(12);
  const key = await wrapKey(passphrase, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, kp.secretKey));
  localStorage.setItem(slot(wallet), JSON.stringify({ salt: toB64(salt), iv: toB64(iv), ct: toB64(ct) }));
  return kp;
}

export async function unlockKey(wallet: string, passphrase: string) {
  const raw = JSON.parse(localStorage.getItem(slot(wallet)) ?? "null");
  if (!raw) throw new Error("No key stored for this wallet.");
  try {
    const key = await wrapKey(passphrase, fromB64(raw.salt));
    const sk = new Uint8Array(
      await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(raw.iv) }, key, fromB64(raw.ct)),
    );
    return nacl.box.keyPair.fromSecretKey(sk);
  } catch {
    throw new Error("Wrong passphrase.");
  }
}
