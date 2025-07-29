import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phoneNumber, otp, userData } = await req.json();
    
    console.log('=== VERIFY-PHONE-OTP DEBUG ===');
    console.log('phoneNumber:', phoneNumber);
    console.log('otp:', otp);
    console.log('userData provided:', !!userData);
    console.log('userData:', userData);
    
    if (!phoneNumber || !otp) {
      console.log('Missing phoneNumber or otp');
      return new Response(
        JSON.stringify({ error: 'Numéro de téléphone et code OTP requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // If userData is provided (account creation), check for already verified OTP
    if (userData) {
      console.log('=== ACCOUNT CREATION MODE ===');
      // For account creation, check if OTP was recently verified
      const { data: verifiedOtpData, error: verifiedOtpError } = await supabase
        .from('phone_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('otp_code', otp)
        .eq('verified', true)
        .gte('created_at', new Date(Date.now() - 10 * 60 * 1000).toISOString()) // Within last 10 minutes
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      console.log('verifiedOtpError:', verifiedOtpError);
      console.log('verifiedOtpData:', verifiedOtpData);

      if (verifiedOtpError) {
        console.log('Database error when checking verified OTP:', verifiedOtpError);
        return new Response(
          JSON.stringify({ error: 'Erreur de base de données lors de la vérification OTP' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!verifiedOtpData) {
        console.log('No verified OTP found for account creation');
        return new Response(
          JSON.stringify({ error: 'Code OTP non trouvé ou expiré pour la création de compte' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      // OTP was already verified, proceed with account creation
      console.log('Using already verified OTP for account creation');
    } else {
      // For OTP verification only, check for unverified OTP
      const { data: otpData, error: otpError } = await supabase
        .from('phone_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('otp_code', otp)
        .eq('verified', false)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (otpError) {
        console.log('Database error when checking unverified OTP:', otpError);
        return new Response(
          JSON.stringify({ error: 'Erreur de base de données lors de la vérification OTP' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!otpData) {
        console.log('OTP verification failed - no unverified OTP found');
        return new Response(
          JSON.stringify({ error: 'Code OTP invalide ou expiré' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check attempts limit
      if (otpData.attempts >= 3) {
        return new Response(
          JSON.stringify({ error: 'Trop de tentatives. Demandez un nouveau code.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Mark OTP as verified
      await supabase
        .from('phone_otps')
        .update({ verified: true })
        .eq('id', otpData.id);
    }

    // If userData is provided, create the user account
    if (userData) {
      const { firstName, lastName, username, age, address, password } = userData;

      console.log('Creating user with phone:', phoneNumber);
      console.log('User metadata:', { firstName, lastName, username, age, address });

      // Create user with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        phone: phoneNumber,
        password: password,
        user_metadata: {
          first_name: firstName,
          last_name: lastName,
          username: username,
          age: age,
          address: address,
          phone_number: phoneNumber
        },
        phone_confirm: true, // Phone is already verified
      });

      if (authError) {
        console.error('Auth error:', authError);
        return new Response(
          JSON.stringify({ error: `Erreur lors de la création du compte: ${authError.message}` }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`User created successfully with phone: ${phoneNumber}`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Compte créé avec succès',
          user: authData.user
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Just verify OTP without creating account
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Code OTP vérifié avec succès',
        verified: true 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in verify-phone-otp function:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur interne du serveur' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});