import React from 'npm:react@18.3.1'
import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0'
import { Resend } from 'npm:resend@4.0.0'
import { renderAsync } from 'npm:@react-email/components@0.0.22'
import { ConfirmationEmail } from './_templates/confirmation-email.tsx'

const resend = new Resend(Deno.env.get('RESEND_API_KEY') as string)
const hookSecret = Deno.env.get('SEND_EMAIL_HOOK_SECRET') as string

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const payload = await req.text()
    const headers = Object.fromEntries(req.headers)
    
    // If we have a webhook secret, verify the webhook
    if (hookSecret) {
      const wh = new Webhook(hookSecret)
      try {
        const {
          user,
          email_data: { token, token_hash, redirect_to, email_action_type },
        } = wh.verify(payload, headers) as {
          user: {
            email: string
          }
          email_data: {
            token: string
            token_hash: string
            redirect_to: string
            email_action_type: string
            site_url: string
          }
        }

        // Generate HTML using React Email template
        const html = await renderAsync(
          React.createElement(ConfirmationEmail, {
            supabase_url: Deno.env.get('SUPABASE_URL') ?? '',
            token,
            token_hash,
            redirect_to: 'https://petitpoto.pro/auth',
            email_action_type,
            user_email: user.email,
          })
        )

        // Send email via Resend
        const { error } = await resend.emails.send({
          from: 'Zemoz <getintouch@tensecursarl.com>',
          to: [user.email],
          subject: '🏆 Confirmez votre inscription au tournoi Zemoz',
          html,
        })

        if (error) {
          throw error
        }

        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (error) {
        console.error('Webhook verification failed:', error)
        return new Response(
          JSON.stringify({
            error: {
              message: 'Webhook verification failed',
              details: error.message,
            },
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      }
    } else {
      // If no webhook secret, handle direct calls (for testing)
      const body = JSON.parse(payload)
      const { user_email, token_hash, email_action_type } = body

      if (!user_email || !token_hash || !email_action_type) {
        return new Response(
          JSON.stringify({
            error: 'Missing required fields: user_email, token_hash, email_action_type',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      }

      // Generate HTML using React Email template
      const html = await renderAsync(
        React.createElement(ConfirmationEmail, {
          supabase_url: Deno.env.get('SUPABASE_URL') ?? '',
          token: '',
          token_hash,
          redirect_to: 'https://petitpoto.pro/auth',
          email_action_type,
          user_email,
        })
      )

      // Send email via Resend
      const { error } = await resend.emails.send({
        from: 'Zemoz <getintouch@tensecursarl.com>',
        to: [user_email],
        subject: '🏆 Confirmez votre inscription au tournoi Zemoz',
        html,
      })

      if (error) {
        throw error
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  } catch (error) {
    console.error('Error in send-confirmation-email function:', error)
    return new Response(
      JSON.stringify({
        error: {
          message: 'Internal server error',
          details: error.message,
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
})