#!/usr/bin/env node
/**
 * One-time helper: mint a Spotify refresh token for the footer widget.
 *
 * Spotify never hands you a refresh token in the dashboard. You have to run
 * the authorization-code flow once: approve in a browser, catch the ?code=,
 * and exchange it. This script does all of that locally and prints the token.
 *
 * Usage:
 *   SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node scripts/spotify-auth.mjs
 *
 * The redirect URI below must match the one saved in the Spotify app settings
 * EXACTLY. Spotify rejects `localhost` but accepts `127.0.0.1`.
 */

import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { exec } from 'node:child_process';

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPE =
  'user-top-read user-read-currently-playing user-read-recently-played';

const { SPOTIFY_CLIENT_ID: ID, SPOTIFY_CLIENT_SECRET: SECRET } = process.env;

if (!ID || !SECRET) {
  console.error(
    'Missing credentials. Run with:\n' +
      '  SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node scripts/spotify-auth.mjs'
  );
  process.exit(1);
}

const state = randomBytes(8).toString('hex');

const authUrl =
  'https://accounts.spotify.com/authorize?' +
  new URLSearchParams({
    response_type: 'code',
    client_id: ID,
    scope: SCOPE,
    redirect_uri: REDIRECT_URI,
    state,
  });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname !== '/callback') {
    res.writeHead(404).end('not found');
    return;
  }

  const err = url.searchParams.get('error');
  if (err) {
    res.writeHead(400, { 'Content-Type': 'text/plain' }).end(`Denied: ${err}`);
    console.error(`\nAuthorization denied: ${err}`);
    server.close();
    process.exit(1);
  }

  if (url.searchParams.get('state') !== state) {
    res.writeHead(400, { 'Content-Type': 'text/plain' }).end('State mismatch.');
    console.error('\nState mismatch, aborting.');
    server.close();
    process.exit(1);
  }

  const code = url.searchParams.get('code');

  try {
    const basic = Buffer.from(`${ID}:${SECRET}`).toString('base64');
    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
      }),
    });

    const json = await tokenRes.json();

    if (!tokenRes.ok || !json.refresh_token) {
      throw new Error(JSON.stringify(json));
    }

    res
      .writeHead(200, { 'Content-Type': 'text/html' })
      .end(
        '<body style="font-family:system-ui;padding:3rem;max-width:40rem">' +
          '<h2>Done.</h2><p>Refresh token printed in your terminal. ' +
          'You can close this tab.</p></body>'
      );

    console.log('\n' + '='.repeat(64));
    console.log('SPOTIFY_REFRESH_TOKEN');
    console.log('='.repeat(64));
    console.log(json.refresh_token);
    console.log('='.repeat(64));
    console.log('\nAdd that as a repo secret named SPOTIFY_REFRESH_TOKEN.\n');

    server.close();
    process.exit(0);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end('Token exchange failed.');
    console.error(`\nToken exchange failed: ${e.message}`);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Listening on ${REDIRECT_URI}`);
  console.log('\nOpening the Spotify approval page. If it does not open, visit:\n');
  console.log(authUrl + '\n');
  const open =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'start ""'
        : 'xdg-open';
  exec(`${open} "${authUrl}"`);
});
