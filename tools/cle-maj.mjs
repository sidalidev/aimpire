#!/usr/bin/env node
// Clé de signature des mises à jour (manifeste update.json, voir godot/update.gd et tools/publier-maj.mjs).
// RSA 3072, signature PKCS#1 v1.5 avec SHA-256 : c'est ce que Crypto.verify de Godot 4 sait vérifier (pas d'Ed25519).
// La clé privée reste hors ligne dans ~/.aimpire/update-key.pem (0600, dossier 0700), jamais sur le serveur ni dans le dépôt.
//   node tools/cle-maj.mjs             crée la clé si elle n'existe pas, puis affiche la clé publique (PEM)
//   node tools/cle-maj.mjs --godot     affiche la clé publique sous la forme de la constante CLE_PUBLIQUE de godot/update.gd
//   node tools/cle-maj.mjs --verifier  sort en erreur si la clé n'existe pas ou ne correspond pas à godot/update.gd
//                                      (tools/publier-maj.sh, avant de signer une version Mac)
// Variable : AIMPIRE_UPDATE_KEY (chemin de la clé privée, ~/.aimpire/update-key.pem par défaut).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateKeyPairSync, createPrivateKey, createPublicKey } from 'node:crypto';

const parDefaut = path.join(os.homedir(), '.aimpire', 'update-key.pem');
const fichier = process.env.AIMPIRE_UPDATE_KEY || parDefaut;
const verifier = process.argv.includes('--verifier');
if (!fs.existsSync(fichier)) {
  if (verifier) { console.error(`no update signing key at ${fichier}`); process.exit(1); }
  fs.mkdirSync(path.dirname(fichier), { recursive: true, mode: 0o700 });
  if (fichier === parDefaut) fs.chmodSync(path.dirname(fichier), 0o700);
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072, publicExponent: 0x10001 });
  fs.writeFileSync(fichier, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
  console.error(`created ${fichier} (RSA 3072, mode 0600): back it up offline, it signs every Mac update`);
}
fs.chmodSync(fichier, 0o600);
const publique = createPublicKey(createPrivateKey(fs.readFileSync(fichier, 'utf8'))).export({ type: 'spki', format: 'pem' }).trim();

if (verifier) {
  const gd = fs.readFileSync(new URL('../godot/update.gd', import.meta.url), 'utf8');
  const m = /const CLE_PUBLIQUE := """([^"]+)"""/.exec(gd);
  if (!m || m[1].trim() !== publique) {
    console.error(`the key ${fichier} does not match CLE_PUBLIQUE in godot/update.gd: the Mac app would refuse this update`);
    process.exit(1);
  }
  console.log('  update signing key matches godot/update.gd');
} else if (process.argv.includes('--godot')) {
  console.log(`const CLE_PUBLIQUE := """${publique}"""`);
} else {
  console.log(publique);
}
