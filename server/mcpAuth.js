import { serverSecret } from './secret.js';
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { isIP } from 'node:net';
import { take } from './jobs.js';
import { createKey } from './agentKeys.js';
import { openLink } from './fetchLink.js';

/* Connecting an agent to Fil the standard MCP way (OAuth 2.1 with PKCE and
   dynamic client registration): the client is given only the URL, finds
   how to connect through the discovery documents, registers itself, and
   opens Fil in a browser, where the person approves it (the #connect
   screen, src/backend/ConnectAgent.jsx). The token it gets is an agent key
   named after the client (server/agentKeys.js), listed under Agents with
   its cap, activity and Revoke. Codes live in agent_grants for five
   minutes and work once.

   Client ids and approval requests are signed rather than stored: a
   client id carries its name and redirect URIs, and the request the
   approval screen shows carries what the client asked for. A client may
   instead use the address of its own metadata document as its id (OAuth
   Client ID Metadata Documents): Fil reads its name and redirect URIs from
   there. */

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
const mac = (v) =>
  createHmac('sha256', 'mcp-oauth:' + serverSecret())
    .update(v)
    .digest('base64url');
/** A value only this server can have made, readable by anyone. */
export function seal(value, seconds) {
  const body = b64({
    ...value,
    ...(seconds ? { exp: Date.now() + seconds * 1000 } : {}),
  });
  return body + '.' + mac(body);
}
export function unseal(token) {
  try {
    const [body, sig, ...rest] = String(token || '').split('.');
    const want = Buffer.from(mac(body));
    const got = Buffer.from(sig || '');
    if (
      rest.length ||
      got.length !== want.length ||
      !timingSafeEqual(got, want)
    )
      return null;
    const value = JSON.parse(Buffer.from(body, 'base64url').toString());
    return value.exp && value.exp < Date.now() ? null : value;
  } catch {
    return null;
  }
}
const sha256 = (v) => createHash('sha256').update(v).digest('hex');
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      // Browser-based clients (an MCP inspector) read these too; nothing
      // here relies on cookies.
      'Access-Control-Allow-Origin': '*',
      ...headers,
    },
  });
const oauthError = (error, description, status = 400) =>
  json({ error, error_description: description }, status);

/** The site's own address, as the client reached it: the issuer a client
    checks discovery against. */
export const originOf = (request) => new URL(request.url).origin;
export const resourceOf = (origin) => origin + '/mcp';
export const resourceMetadataUrl = (origin) =>
  origin + '/.well-known/oauth-protected-resource';

/** The discovery documents, or null for any other path. */
export function discovery(request) {
  const url = new URL(request.url);
  const origin = originOf(request);
  const path = url.pathname.replace(/\/+$/, '');
  if (/^\/\.well-known\/oauth-protected-resource(\/mcp)?$/.test(path))
    return json({
      resource: resourceOf(origin),
      authorization_servers: [origin],
      bearer_methods_supported: ['header'],
      scopes_supported: ['fil'],
      resource_name: 'Fil',
    });
  if (
    /^\/\.well-known\/(oauth-authorization-server|openid-configuration)(\/mcp)?$/.test(
      path,
    )
  )
    return json({
      issuer: origin,
      authorization_endpoint: origin + '/oauth/authorize',
      token_endpoint: origin + '/oauth/token',
      registration_endpoint: origin + '/oauth/register',
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      client_id_metadata_document_supported: process.env.FIL_OFFLINE !== '1',
      // Every answer the authorization endpoint sends back, errors too,
      // names this server as `iss` (RFC 9207).
      authorization_response_iss_parameter_supported: true,
      scopes_supported: ['fil'],
    });
  return null;
}

const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];
/** Whether a client may be sent back to `uri`: HTTPS, a loopback address
    (CLI clients listen there), or an app's own scheme (cursor://). */
export function redirectAllowed(uri) {
  if (typeof uri !== 'string' || uri.length > 500) return false;
  let url;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.hash || url.username || url.password) return false;
  if (url.protocol === 'https:') return true;
  if (url.protocol === 'http:') return LOOPBACK.includes(url.hostname);
  return (
    /^[a-z][a-z0-9+.-]*:$/.test(url.protocol) &&
    ![
      'javascript:',
      'data:',
      'file:',
      'blob:',
      'vbscript:',
      'about:',
      'ftp:',
      'ws:',
      'wss:',
    ].includes(url.protocol)
  );
}
/** Whether `asked` is one of a client's redirect URIs: exactly, or for a
    loopback address on any port (RFC 8252 §7.3). */
export function redirectMatches(registered, asked) {
  if (!redirectAllowed(asked)) return false;
  if (registered.includes(asked)) return true;
  const a = new URL(asked);
  if (a.protocol !== 'http:' || !LOOPBACK.includes(a.hostname)) return false;
  return registered.some((r) => {
    const u = new URL(r);
    return (
      u.protocol === 'http:' &&
      u.hostname === a.hostname &&
      u.pathname === a.pathname &&
      u.search === a.search
    );
  });
}
/** A client's own name, as it gave it, made safe to show. */
const nameOf = (v) =>
  String(v || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .replace(/\s+/g, ' ')
    // Clients often add the server's own name: “Claude Code (fil)”.
    .replace(/\s*\(fil\)$/i, '')
    .trim()
    .slice(0, 60) || 'An MCP client';

/** Dynamic client registration (RFC 7591): the client id is the client's
    name and redirect URIs, signed. */
export async function register(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return oauthError(
      'invalid_client_metadata',
      'The registration isn’t JSON.',
    );
  }
  const uris = body?.redirect_uris;
  if (!Array.isArray(uris) || !uris.length || uris.length > 10)
    return oauthError('invalid_redirect_uri', 'Give one to ten redirect URIs.');
  const bad = uris.find((u) => !redirectAllowed(u));
  if (bad)
    return oauthError(
      'invalid_redirect_uri',
      'Redirect URIs must be HTTPS, a loopback address or an app scheme.',
    );
  const name = nameOf(body.client_name);
  const issued = Math.floor(Date.now() / 1000);
  return json(
    {
      client_id: seal({ n: name, r: uris }),
      client_id_issued_at: issued,
      client_name: name,
      redirect_uris: uris,
      grant_types: ['authorization_code'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    },
    201,
  );
}
export const clientOf = (clientId) => {
  const c = unseal(clientId);
  return c && typeof c.n === 'string' && Array.isArray(c.r) ? c : null;
};

/** Whether a client id is the address of its metadata document: HTTPS,
    with a path, and nothing secret or ambiguous in it. */
export function isDocumentId(id) {
  if (typeof id !== 'string' || id.length > 500) return false;
  let url;
  try {
    url = new URL(id);
  } catch {
    return false;
  }
  return (
    url.protocol === 'https:' &&
    url.pathname.length > 1 &&
    !url.hash &&
    !url.username &&
    !url.password &&
    !isIP(url.hostname.replace(/^\[|\]$/g, ''))
  );
}
const DOCUMENT_MAX = 5 * 1024;
/** Reads a client's metadata document from a public address only, five
    seconds and 5 KB at most, never following a redirect. */
async function fetchDocument(id) {
  const res = await openLink(id, {
    signal: AbortSignal.timeout(5000),
    hops: 0,
  });
  const parts = [];
  let size = 0;
  try {
    if (res.statusCode !== 200)
      throw new Error(`The document answered ${res.statusCode}.`);
    for await (const part of res) {
      size += part.length;
      if (size > DOCUMENT_MAX) throw new Error('The document is too large.');
      parts.push(part);
    }
  } finally {
    res.destroy();
  }
  return JSON.parse(Buffer.concat(parts).toString());
}
// Documents read in the last five minutes, by address.
const documents = new Map();
const DOCUMENT_TTL = 5 * 60000;
/** The client a metadata document describes, as clientOf gives one, or
    null when it can't be read or doesn't name itself at that address. */
export async function documentClient(id) {
  if (!isDocumentId(id)) return null;
  const kept = documents.get(id);
  if (kept && Date.now() - kept.at < DOCUMENT_TTL) return kept.client;
  let doc;
  try {
    doc = await fetchDocument(id);
  } catch (e) {
    console.warn('Client metadata document unread', id, e?.message);
    return null;
  }
  const uris = doc?.redirect_uris;
  const ok =
    doc &&
    typeof doc === 'object' &&
    doc.client_id === id &&
    Array.isArray(uris) &&
    uris.length >= 1 &&
    uris.length <= 10 &&
    uris.every(redirectAllowed) &&
    [undefined, 'none', 'private_key_jwt'].includes(
      doc.token_endpoint_auth_method,
    );
  const client = ok ? { n: nameOf(doc.client_name), r: uris } : null;
  documents.set(id, { at: Date.now(), client });
  if (documents.size > 200) documents.delete(documents.keys().next().value);
  return client;
}

/** The authorization endpoint: checks the request and sends the browser to
    Fil's approval screen with it, signed for ten minutes. Errors the client
    can act on go back to it; ones about the client itself are shown. */
export async function authorize(request) {
  const url = new URL(request.url);
  const q = Object.fromEntries(url.searchParams);
  const origin = originOf(request);
  const page = (message) =>
    new Response(
      `<!doctype html><meta charset="utf-8"><title>Fil</title><body style="font:15px system-ui;padding:48px;max-width:560px;margin:auto;color:#222"><h1 style="font-size:20px">This connection can’t go ahead</h1><p>${message}</p><p><a href="${origin}/#agents">Agents in Fil</a></p>`,
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  const client = clientOf(q.client_id) || (await documentClient(q.client_id));
  if (!client)
    return page(
      isDocumentId(q.client_id)
        ? 'The app asking couldn’t be checked: its details didn’t load from its address. Try connecting again from it.'
        : 'The app asking isn’t registered with Fil. Try connecting again from it.',
    );
  if (!redirectMatches(client.r, q.redirect_uri))
    return page('The app asked to be sent back somewhere it didn’t register.');
  const back = (error, description) => {
    const to = new URL(q.redirect_uri);
    to.searchParams.set('error', error);
    if (description) to.searchParams.set('error_description', description);
    if (q.state) to.searchParams.set('state', q.state);
    to.searchParams.set('iss', origin);
    return Response.redirect(to.href, 302);
  };
  if (q.response_type !== 'code')
    return back('unsupported_response_type', 'Only code is supported.');
  if (
    q.code_challenge_method !== 'S256' ||
    !/^[A-Za-z0-9_-]{43}$/.test(q.code_challenge || '')
  )
    return back('invalid_request', 'PKCE with S256 is required.');
  if (q.state && q.state.length > 500)
    return back('invalid_request', 'The state is too long.');
  // A resource indicator (RFC 8707), when sent, must name this server.
  if (
    q.resource &&
    ![resourceOf(origin), origin].includes(q.resource.replace(/\/+$/, ''))
  )
    return back('invalid_target', `This server is ${resourceOf(origin)}.`);
  const ask = seal(
    {
      c: sha256(q.client_id),
      n: client.n,
      u: q.redirect_uri,
      ch: q.code_challenge,
      s: q.state || null,
    },
    600,
  );
  return Response.redirect(`${origin}/#connect/${ask}`, 302);
}

/** What the approval screen shows about a request, and where Cancel goes. */
export function describe(ask, origin) {
  const r = unseal(ask);
  if (!r?.u) return null;
  const to = new URL(r.u);
  to.searchParams.set('error', 'access_denied');
  if (r.s) to.searchParams.set('state', r.s);
  to.searchParams.set('iss', origin);
  // A loopback address is the app's own listener, on the computer the
  // browser runs on; an app running elsewhere (a cloud or remote session)
  // takes the address pasted back instead.
  const local = LOOPBACK.includes(new URL(r.u).hostname);
  return {
    client: r.n,
    local,
    returns: local
      ? 'this computer'
      : new URL(r.u).protocol === 'https:'
        ? new URL(r.u).host
        : new URL(r.u).protocol.replace(':', '') + ' app',
    deny: to.href,
  };
}

/** The person approved: a one-time code for the client, sent back to it. */
export async function approve(admin, user, { ask, dailyCredits }, origin) {
  const r = unseal(ask);
  if (!r?.u)
    throw Object.assign(
      new Error('This request expired. Connect again from the app.'),
      { safe: true },
    );
  if (
    dailyCredits != null &&
    !(
      Number.isInteger(dailyCredits) &&
      dailyCredits >= 1 &&
      dailyCredits <= 100000
    )
  )
    throw Object.assign(new Error('A daily limit is from $0.01 to $1,000.'), {
      safe: true,
    });
  const code = randomBytes(32).toString('base64url');
  take(
    await admin.from('agent_grants').insert({
      code_hash: sha256(code),
      user_id: user.id,
      client_name: r.n,
      client_hash: r.c,
      redirect_uri: r.u,
      code_challenge: r.ch,
      daily_credits: dailyCredits ?? null,
      expires_at: new Date(Date.now() + 5 * 60000).toISOString(),
    }),
  );
  const to = new URL(r.u);
  to.searchParams.set('code', code);
  if (r.s) to.searchParams.set('state', r.s);
  to.searchParams.set('iss', origin);
  return { redirect: to.href, client: r.n };
}

/** The token endpoint: a code (once, within five minutes, with its PKCE
    verifier) becomes the client's agent key. */
export async function token(request, admin) {
  let form;
  try {
    const type = request.headers.get('content-type') || '';
    form = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries(new URLSearchParams(await request.text()));
  } catch {
    return oauthError('invalid_request', 'The request couldn’t be read.');
  }
  if (form.grant_type !== 'authorization_code')
    return oauthError(
      'unsupported_grant_type',
      'Only authorization_code is supported.',
    );
  if (!form.code || !form.code_verifier || !form.client_id)
    return oauthError(
      'invalid_request',
      'code, code_verifier and client_id are required.',
    );
  const { data: grant, error } = await admin
    .from('agent_grants')
    .update({ used_at: new Date().toISOString() })
    .eq('code_hash', sha256(String(form.code)))
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .select()
    .maybeSingle();
  if (error) throw error;
  if (!grant)
    return oauthError(
      'invalid_grant',
      'This code was used, expired or never issued.',
    );
  const challenge = createHash('sha256')
    .update(String(form.code_verifier))
    .digest('base64url');
  if (
    grant.client_hash !== sha256(String(form.client_id)) ||
    (form.redirect_uri && form.redirect_uri !== grant.redirect_uri) ||
    challenge !== grant.code_challenge
  )
    return oauthError(
      'invalid_grant',
      'The code doesn’t match this client or verifier.',
    );
  try {
    const { key } = await createKey(admin, grant.user_id, {
      name: grant.client_name,
      dailyCredits: grant.daily_credits,
      source: 'connect',
    });
    return json({ access_token: key, token_type: 'Bearer', scope: 'fil' });
  } catch (e) {
    if (e.safe) return oauthError('invalid_grant', e.message);
    throw e;
  }
}
