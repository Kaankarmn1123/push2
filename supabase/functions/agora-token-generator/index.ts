// supabase/functions/agora-token-generator/index.ts
declare const Deno: any;

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { RtcTokenBuilder, RtcRole } from 'npm:agora-access-token';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseAdmin = createClient(
  (Deno as any).env.get('SUPABASE_URL') ?? '',
  (Deno as any).env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }
    const jwt = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(jwt);
    if (userError || !user) {
      throw userError || new Error('User not found from JWT');
    }
    const userIdFromJwt = user.id;

    const body = await req.json();
    const { action } = body;

    if (action === 'get_stats') {
      if (user.email !== 'kaankaramann55@gmail.com') {
        return new Response(JSON.stringify({ error: 'Permission denied.' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 403,
        });
      }

      const [
        { count: totalUsers, error: usersError },
        { count: onlineUsers, error: onlineError },
        { count: totalMessages, error: messagesError },
        { count: totalServers, error: serversError },
        { data: allUsersData, error: allUsersError },
      ] = await Promise.all([
        supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).eq('status', 'online'),
        supabaseAdmin.from('messages').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('servers').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('profiles').select('*').order('username', { ascending: true }),
      ]);

      const errors = { usersError, onlineError, messagesError, serversError, allUsersError };
      for (const key in errors) {
          const error = (errors as any)[key];
          if (error) throw new Error(`Error fetching ${key}: ${error.message}`);
      }

      const responsePayload = {
        stats: {
          totalUsers: totalUsers ?? 0,
          onlineUsers: onlineUsers ?? 0,
          totalMessages: totalMessages ?? 0,
          totalServers: totalServers ?? 0,
        },
        allUsers: allUsersData || [],
      };

      return new Response(JSON.stringify(responsePayload), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    } else {
      // Varsayılan eylem: Agora token isteğini işle
      const { channelName, uid: requestedUid } = body;

      if (!channelName) {
        return new Response(JSON.stringify({ error: 'channelName is a required parameter.' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        });
      }

      const appId = (Deno as any).env.get('AGORA_APP_ID');
      const appCertificate = (Deno as any).env.get('AGORA_APP_CERTIFICATE');

      if (!appId || !appCertificate) {
          console.error('Agora App ID or Certificate is not set in Supabase Function secrets.');
          return new Response(JSON.stringify({ error: 'Server configuration error: Agora secrets are missing.' }), {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              status: 500,
          });
      }
      
      const uidForToken = requestedUid || userIdFromJwt;
      const role = RtcRole.PUBLISHER;
      const expirationTimeInSeconds = 3600; // 1 saat
      const currentTimestamp = Math.floor(Date.now() / 1000);
      const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

      const token = RtcTokenBuilder.buildTokenWithUid(
        appId,
        appCertificate,
        channelName,
        uidForToken,
        role,
        privilegeExpiredTs
      );
      
      return new Response(JSON.stringify({ token }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

  } catch (error) {
    console.error('Error in function process:', error.message, error.stack);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});