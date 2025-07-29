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
    
    console.log('=== VERIFY-PHONE-OTP START ===');
    console.log('phoneNumber:', phoneNumber);
    console.log('otp:', otp);
    console.log('userData provided:', !!userData);
    
    if (!phoneNumber || !otp) {
      console.log('ERROR: Missing phoneNumber or otp');
      return new Response(
        JSON.stringify({ error: 'Numéro de téléphone et code OTP requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check if this is for user creation (userData provided)
    if (userData) {
      console.log('=== USER CREATION MODE ===');
      
      // For user creation, we need to find a recently verified OTP
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      console.log('Looking for OTP verified after:', tenMinutesAgo);
      
      const { data: otpRecord, error: otpError } = await supabase
        .from('phone_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('otp_code', otp)
        .eq('verified', true)
        .gte('created_at', tenMinutesAgo)
        .order('created_at', { ascending: false })
        .limit(1);

      console.log('OTP query result:', { otpRecord, otpError });

      if (otpError) {
        console.log('ERROR: Database error:', otpError);
        return new Response(
          JSON.stringify({ error: 'Erreur de base de données' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!otpRecord || otpRecord.length === 0) {
        console.log('ERROR: No verified OTP found for user creation');
        return new Response(
          JSON.stringify({ error: 'Code OTP non trouvé ou expiré. Veuillez recommencer la vérification.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('Found verified OTP, proceeding with user creation');
      
      // Extract user data
      const { firstName, lastName, username, age, address, password } = userData;
      
      console.log('Creating user with data:', {
        phoneNumber,
        firstName,
        lastName,
        username,
        age,
        address
      });

      // Generate email from phone number for Supabase Auth
      const cleanPhone = phoneNumber.replace(/^\+?228/, '');
      const generatedEmail = `228${cleanPhone}@zemoz.app`;
      
      console.log('Creating user with generated email:', generatedEmail);
      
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
        console.error('AUTH ERROR:', authError);
        return new Response(
          JSON.stringify({ error: `Erreur lors de la création du compte: ${authError.message}` }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('User created successfully:', authData.user?.id);

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Compte créé avec succès',
          user: authData.user
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      console.log('=== OTP VERIFICATION MODE ===');
      
      // For OTP verification only
      const { data: otpRecord, error: otpError } = await supabase
        .from('phone_otps')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('otp_code', otp)
        .eq('verified', false)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1);

      console.log('OTP verification query result:', { otpRecord, otpError });

      if (otpError) {
        console.log('ERROR: Database error during verification:', otpError);
        return new Response(
          JSON.stringify({ error: 'Erreur de base de données' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!otpRecord || otpRecord.length === 0) {
        console.log('ERROR: No valid unverified OTP found');
        return new Response(
          JSON.stringify({ error: 'Code OTP invalide ou expiré' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const otp_data = otpRecord[0];
      
      // Check attempts limit
      if (otp_data.attempts >= 3) {
        console.log('ERROR: Too many attempts');
        return new Response(
          JSON.stringify({ error: 'Trop de tentatives. Demandez un nouveau code.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Mark OTP as verified
      const { error: updateError } = await supabase
        .from('phone_otps')
        .update({ verified: true })
        .eq('id', otp_data.id);

      if (updateError) {
        console.log('ERROR: Failed to update OTP:', updateError);
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('OTP verified successfully');
      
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