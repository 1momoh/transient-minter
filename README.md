# Transient Mint Watcher

This is a browser-side watcher for Transient mint pages such as:

- `https://transient.xyz/mint/symmetria`
- `https://transient.xyz/mint/forever-after`

It watches the page state/countdown, clicks the enabled `PURCHASE` button as soon as it appears, then clicks the modal `PURCHASE` button. Your browser wallet will still ask you to review and confirm the transaction.

## Important Safety Notes

- Never paste your seed phrase or private key into any script.
- This script does not bypass your wallet confirmation.
- Keep the mint tab open, connected, funded, and on the correct wallet before the countdown ends.
- Test first with `dryRun: true` if you want to see what it would click without actually clicking.

## How To Use

1. Open the Transient mint page in Chrome.
2. Connect your wallet and make sure the quantity is correct.
3. Open DevTools with `Command + Option + J`.
4. Open `transientMintWatcher.js`.
5. Copy the whole file into the DevTools Console and press Enter.
6. Leave the tab active. When the sale opens, the script will click through the site purchase flow.
7. Confirm the transaction in your wallet popup.

To stop it after pasting:

```js
transientMintWatcher.stop()
```

To change quantity before it clicks:

```js
transientMintWatcher.config.quantity = 1
```

To test without clicking:

```js
transientMintWatcher.config.dryRun = true
```

## What I Need For A Direct On-Chain Auto-Minter

The current script uses the website UI and your wallet. To build a direct transaction script that submits on-chain automatically, I would need:

- Contract address for the mint.
- Chain/network.
- Mint function name and ABI.
- Required arguments, if any.
- Sale price and fee rules.
- Proof/allowlist data if required.
- A funded wallet private key in a local `.env` file, if you explicitly want fully automatic signing.

For safety, the browser-wallet version is the recommended first version.
