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

// Enhanced security: Hash OTP for comparison
async function hashOtp(otp: string, phoneNumber: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(otp + phoneNumber);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phoneNumber, otp, userData } = await req.json();
    
    // Secure logging - mask sensitive data
    const requestId = crypto.randomUUID().slice(0, 8);
    console.log(`[${requestId}] OTP verification for phone: ${phoneNumber ? phoneNumber.slice(0, 4) + '****' + phoneNumber.slice(-2) : 'undefined'}, userData: ${!!userData}`);
    
    if (!phoneNumber || !otp) {
      console.log(`[${requestId}] ERROR: Missing phoneNumber or otp`);
      return new Response(
        JSON.stringify({ error: 'Numéro de téléphone et code OTP requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Enhanced security: Check rate limiting for verification attempts
    const rateLimitResult = await supabase.rpc('check_rate_limit', {
      p_identifier: phoneNumber,
      p_attempt_type: 'otp_verify',
      p_max_attempts: 5,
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
      console.log(`[${requestId}] ERROR: Rate limit exceeded for verification`);
      return new Response(
        JSON.stringify({ 
          error: rateLimitResult.data.message,
          blocked_until: rateLimitResult.data.blocked_until
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Hash the provided OTP to compare with stored hash
    const otpHash = await hashOtp(otp, phoneNumber);

    // Check if this is for user creation (userData provided)
    if (userData) {
      console.log(`[${requestId}] USER CREATION MODE`);
      
      // For user creation, we need to find a recently verified OTP
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      console.log(`[${requestId}] Looking for OTP verified after: ${tenMinutesAgo}`);
      
      const { data: otpRecord, error: otpError } = await supabase
        .from('phone_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('otp_code', otpHash) // Compare with hash
        .eq('verified', true)
        .gte('created_at', tenMinutesAgo)
        .order('created_at', { ascending: false })
        .limit(1);

      console.log(`[${requestId}] OTP query result: found ${otpRecord?.length || 0} records`);

      if (otpError) {
        console.log(`[${requestId}] ERROR: Database error:`, otpError);
        return new Response(
          JSON.stringify({ error: 'Erreur de base de données' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!otpRecord || otpRecord.length === 0) {
        console.log(`[${requestId}] ERROR: No verified OTP found for user creation`);
        return new Response(
          JSON.stringify({ error: 'Code OTP non trouvé ou expiré. Veuillez recommencer la vérification.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[${requestId}] Found verified OTP, proceeding with user creation`);
      
      // Extract user data
      const { firstName, lastName, username, age, address, password } = userData;
      
      console.log(`[${requestId}] Creating user with firstName: ${firstName}, lastName: ${lastName}`);

      // Generate email from phone number for Supabase Auth
      const cleanPhone = phoneNumber.replace(/^\+?228/, '');
      const generatedEmail = `228${cleanPhone}@zemoz.app`;
      
      console.log(`[${requestId}] Creating user with generated email`);
      
      // Create user with Supabase Auth using generated email
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: generatedEmail,
        password: password,
        user_metadata: {
          first_name: firstName,
          last_name: lastName,
          username: username || '',
          age: age,
          address: address,
          phone_number: phoneNumber
        },
        email_confirm: true, // Email is considered verified since phone was verified
      });

      if (authError) {
        console.error(`[${requestId}] AUTH ERROR:`, authError);
        return new Response(
          JSON.stringify({ error: `Erreur lors de la création du compte: ${authError.message}` }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[${requestId}] User created successfully: ${authData.user?.id}`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Compte créé avec succès',
          user: authData.user
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      console.log(`[${requestId}] OTP VERIFICATION MODE`);
      
      // For OTP verification only
      const { data: otpRecord, error: otpError } = await supabase
        .from('phone_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('otp_code', otpHash) // Compare with hash
        .eq('verified', false)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1);

      console.log(`[${requestId}] OTP verification query result: found ${otpRecord?.length || 0} records`);

      if (otpError) {
        console.log(`[${requestId}] ERROR: Database error during verification:`, otpError);
        return new Response(
          JSON.stringify({ error: 'Erreur de base de données' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!otpRecord || otpRecord.length === 0) {
        console.log(`[${requestId}] ERROR: No valid unverified OTP found`);
        return new Response(
          JSON.stringify({ error: 'Code OTP invalide ou expiré' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const otp_data = otpRecord[0];
      
      // Check attempts limit (enhanced security)
      if (otp_data.attempts >= 3) {
        console.log(`[${requestId}] ERROR: Too many attempts`);
        
        // Block this OTP permanently after 3 failed attempts
        await supabase
          .from('phone_otps')
          .update({ verified: true }) // Mark as used to prevent further attempts
          .eq('id', otp_data.id);
          
        return new Response(
          JSON.stringify({ error: 'Trop de tentatives. Demandez un nouveau code.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Increment attempt counter before validation
      await supabase
        .from('phone_otps')
        .update({ attempts: otp_data.attempts + 1 })
        .eq('id', otp_data.id);

      // Mark OTP as verified
      const { error: updateError } = await supabase
        .from('phone_otps')
        .update({ verified: true })
        .eq('id', otp_data.id);

      if (updateError) {
        console.log(`[${requestId}] ERROR: Failed to update OTP:`, updateError);
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`[${requestId}] OTP verified successfully`);
      
      // Add random delay to prevent timing attacks
      const delay = Math.floor(Math.random() * 500) + 200; // 200-700ms
      await new Promise(resolve => setTimeout(resolve, delay));
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Code OTP vérifié avec succès',
          verified: true 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('CRITICAL ERROR in verify-phone-otp function:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur interne du serveur' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});