import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Secure CORS - restrict to known domains
const allowedOrigins = [
  'https://petitpoto.pro',
  'https://updates.petitpoto.pro',
  'https://ywbrliizqsmyribxtldb.lovableproject.com'
];

const getCorsHeaders = (origin: string | null) => {
  const isAllowed = origin && allowedOrigins.includes(origin);
  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
};

// Enhanced security: Hash OTP for storage
async function hashOtp(otp: string, phoneNumber: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(otp + phoneNumber);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const twilioAccountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
const twilioAuthToken = Deno.env.get('TWILIO_AUTH_TOKEN');
const twilioPhoneNumber = Deno.env.get('TWILIO_PHONE_NUMBER');

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phoneNumber, channel = 'sms' } = await req.json();
    
    // Secure logging - mask sensitive data
    const requestId = crypto.randomUUID().slice(0, 8);
    console.log(`[${requestId}] OTP request for phone: ${phoneNumber ? phoneNumber.slice(0, 4) + '****' + phoneNumber.slice(-2) : 'undefined'}, channel: ${channel}`);
    
    if (!phoneNumber) {
      console.log(`[${requestId}] ERROR: Missing phoneNumber`);
      return new Response(
        JSON.stringify({ error: 'Numéro de téléphone requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Enhanced security: Check rate limiting
    const rateLimitResult = await supabase.rpc('check_rate_limit', {
      p_identifier: phoneNumber,
      p_attempt_type: 'otp_request',
      p_max_attempts: 3,
      p_window_minutes: 15
    });
    
    if (rateLimitResult.error) {
      console.log(`[${requestId}] ERROR: Rate limit check failed:`, rateLimitResult.error);
      return new Response(
        JSON.stringify({ error: 'Erreur de vérification des limites' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    if (!rateLimitResult.data.allowed) {
      console.log(`[${requestId}] ERROR: Rate limit exceeded`);
      return new Response(
        JSON.stringify({ 
          error: rateLimitResult.data.message,
          blocked_until: rateLimitResult.data.blocked_until
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate 6-digit OTP with more entropy
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes (reduced for security)
    
    // Secure logging - never log actual OTP
    console.log(`[${requestId}] OTP generated and will expire at: ${expiresAt.toISOString()}`);

    // Hash the OTP before storing
    const otpHash = await hashOtp(otp, phoneNumber);

    // Store OTP hash in database instead of plain text
    const { error: dbError } = await supabase
      .from('phone_otps')
      .upsert({
        phone_number: phoneNumber,
        otp_code: otpHash, // Store hash instead of plain OTP
        expires_at: expiresAt.toISOString(),
        attempts: 0,
        verified: false,
        created_at: new Date().toISOString()
      });

    if (dbError) {
      console.error(`[${requestId}] Database error:`, dbError);
      return new Response(
        JSON.stringify({ error: 'Erreur lors de la sauvegarde de l\'OTP' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send OTP via Twilio
    const message = channel === 'whatsapp' 
      ? `Votre code de vérification est: ${otp}. Il expire dans 5 minutes.`
      : `Votre code de vérification est: ${otp}. Il expire dans 5 minutes.`;

    const toNumber = channel === 'whatsapp' ? `whatsapp:${phoneNumber}` : phoneNumber;
    const fromNumber = channel === 'whatsapp' ? `whatsapp:${twilioPhoneNumber}` : twilioPhoneNumber;

    const twilioResponse = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${twilioAccountSid}:${twilioAuthToken}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: toNumber,
          From: fromNumber,
          Body: message,
        }),
      }
    );

    if (!twilioResponse.ok) {
      const error = await twilioResponse.text();
      console.error(`[${requestId}] Twilio error:`, error);
      return new Response(
        JSON.stringify({ error: 'Erreur lors de l\'envoi du SMS' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[${requestId}] OTP sent successfully via ${channel}`);

    // Add random delay to prevent timing attacks
    const delay = Math.floor(Math.random() * 1000) + 500; // 500-1500ms
    await new Promise(resolve => setTimeout(resolve, delay));

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Code de vérification envoyé par ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`,
        attempts_remaining: rateLimitResult.data.attempts_remaining
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-phone-otp function:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur interne du serveur' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});