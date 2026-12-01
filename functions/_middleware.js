// unboundswim.com serves the /unbound page; every other host is untouched.
export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  const host = url.hostname.toLowerCase();
  if (host === 'www.unboundswim.com') {
    url.hostname = 'unboundswim.com';
    return Response.redirect(url.toString(), 301);
  }
  if (host === 'unboundswim.com') {
    if (!url.pathname.startsWith('/unbound/')) {
      url.pathname = '/unbound' + (url.pathname === '/' ? '/' : url.pathname);
    }
    const res = await ctx.env.ASSETS.fetch(new Request(url.toString(), ctx.request));
    // never serve the rest of linsmeetsworld.com on this domain
    if (res.status === 404 || res.status >= 300 && res.status < 400) {
      return ctx.env.ASSETS.fetch(new Request(new URL('/unbound/', url).toString(), ctx.request));
    }
    return res;
  }
  const res = await ctx.next();
  if (url.pathname === '/unbound/' || url.pathname === '/unbound') {
    const r = new Response(res.body, res);
    r.headers.set('x-unbound', 'mw');
    return r;
  }
  return res;
}
