
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PhoneUpdateRequest {
  userEmail: string;
  userName: string;
  newPhoneNumber: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userEmail, userName, newPhoneNumber }: PhoneUpdateRequest = await req.json();

    const emailResponse = await resend.emails.send({
      from: "Zemoz <noreply@petitpoto.pro>",
      to: [userEmail],
      subject: "📱 Confirmation de mise à jour du numéro de téléphone",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #333; text-align: center;">🏆 Zemoz</h1>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h2 style="color: #28a745; margin-top: 0;">✅ Numéro de téléphone mis à jour avec succès !</h2>
            
            <p>Bonjour <strong>${userName}</strong>,</p>
            
            <p>Votre numéro de téléphone a été mis à jour avec succès dans votre compte Zemoz.</p>
            
            <div style="background-color: #e9ecef; padding: 15px; border-radius: 5px; margin: 15px 0;">
              <p style="margin: 0;"><strong>Nouveau numéro :</strong> ${newPhoneNumber}</p>
            </div>
            
            <p>Si vous n'avez pas effectué cette modification, veuillez nous contacter immédiatement.</p>
            
            <p style="margin-top: 30px;">
              Bonne chance dans vos paris ! 🎯<br>
              <strong>L'équipe Zemoz</strong>
            </p>
          </div>
          
          <div style="text-align: center; color: #666; font-size: 12px; margin-top: 30px;">
            <p>Zemoz - La plateforme de paris sportifs du Togo 🇹🇬</p>
          </div>
        </div>
      `,
    });

    console.log("Phone update confirmation email sent:", emailResponse);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending phone update confirmation:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
