import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const target = (url.searchParams.get('target') || '').trim().toLowerCase();
    if (!target) {
      return new Response(JSON.stringify({ error: 'Missing target' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Sanitize - extract bare domain
    let domain = target.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split('?')[0];
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
      return new Response(JSON.stringify({ error: 'Please enter a valid domain' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const api = `https://api.ahrefs.com/v3/public/domain-rating-free?target=${encodeURIComponent(domain)}&output=json`;
    const res = await fetch(api, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const text = await res.text();
    if (!res.ok) {
      return new Response(JSON.stringify({ error: 'Ahrefs API error', status: res.status, body: text }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    let data: any;
    try { data = JSON.parse(text); } catch { data = null; }
    const dr = data?.domain_rating?.domain_rating;
    if (typeof dr !== 'number') {
      return new Response(JSON.stringify({ error: 'No data found', domain }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ domain, domain_rating: dr }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.', detail: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
