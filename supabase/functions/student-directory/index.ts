// Endpoint direktori publik dinonaktifkan.
// Login siswa kini memverifikasi NISN langsung di student-login.
Deno.serve((req: Request) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  return new Response(JSON.stringify({ error: 'Endpoint daftar siswa telah dinonaktifkan.' }), {
    status: 410, headers,
  });
});
