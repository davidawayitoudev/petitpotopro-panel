import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
  Section,
  Button,
} from 'npm:@react-email/components@0.0.22'
import * as React from 'npm:react@18.3.1'

interface ConfirmationEmailProps {
  supabase_url: string
  email_action_type: string
  redirect_to: string
  token_hash: string
  token: string
  user_email: string
}

export const ConfirmationEmail = ({
  token_hash,
  supabase_url,
  email_action_type,
  redirect_to,
  user_email,
}: ConfirmationEmailProps) => (
  <Html>
    <Head />
    <Preview>Confirmez votre inscription au tournoi Zemoz</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Heading style={h1}>🏆 Bienvenue sur Zemoz!</Heading>
        </Section>
        
        <Section style={content}>
          <Text style={text}>
            Félicitations! Vous venez de vous inscrire au tournoi de paris sportifs le plus excitant du Togo.
          </Text>
          
          <Text style={text}>
            <strong>Zemoz</strong> est votre plateforme de paris sportifs où vous pouvez:
          </Text>
          
          <ul style={list}>
            <li style={listItem}>🎯 Parier sur vos équipes favorites</li>
            <li style={listItem}>💰 Gagner des prix incroyables</li>
            <li style={listItem}>🏆 Participer à des tournois exclusifs</li>
            <li style={listItem}>📱 Profiter d'une expérience mobile optimisée</li>
          </ul>
          
          <Text style={text}>
            Pour activer votre compte et commencer à parier, veuillez cliquer sur le bouton ci-dessous:
          </Text>
          
          <Section style={buttonContainer}>
            <Button
              href={`${supabase_url}/auth/v1/verify?token=${token_hash}&type=${email_action_type}&redirect_to=${encodeURIComponent('https://petitpoto.pro/auth')}`}
              style={button}
            >
              Confirmer mon inscription
            </Button>
          </Section>
          
          <Text style={smallText}>
            Ou copiez et collez ce lien dans votre navigateur:
          </Text>
          <Text style={linkText}>
            {`${supabase_url}/auth/v1/verify?token=${token_hash}&type=${email_action_type}&redirect_to=${encodeURIComponent('https://petitpoto.pro/auth')}`}
          </Text>
          
          <Text style={warningText}>
            ⚠️ Si vous n'avez pas créé de compte sur Zemoz, vous pouvez ignorer cet email en toute sécurité.
          </Text>
        </Section>
        
        <Section style={footer}>
          <Text style={footerText}>
            Cet email a été envoyé à <strong>{user_email}</strong>
          </Text>
          <Text style={footerText}>
            Zemoz - La plateforme de paris sportifs du Togo 🇹🇬
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default ConfirmationEmail

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
}

const container = {
  backgroundColor: '#ffffff',
  border: '1px solid #f0f0f0',
  borderRadius: '8px',
  margin: '40px auto',
  padding: '20px',
  width: '465px',
}

const header = {
  textAlign: 'center' as const,
  marginBottom: '32px',
}

const h1 = {
  color: '#1a1a1a',
  fontSize: '28px',
  fontWeight: 'bold',
  textAlign: 'center' as const,
  margin: '0 0 16px',
}

const content = {
  margin: '0 0 32px',
}

const text = {
  color: '#1a1a1a',
  fontSize: '16px',
  lineHeight: '24px',
  margin: '16px 0',
}

const list = {
  color: '#1a1a1a',
  fontSize: '16px',
  lineHeight: '24px',
  margin: '16px 0',
  paddingLeft: '20px',
}

const listItem = {
  margin: '8px 0',
}

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '32px 0',
}

const button = {
  backgroundColor: '#007ee6',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '12px 24px',
}

const smallText = {
  color: '#666',
  fontSize: '14px',
  lineHeight: '20px',
  margin: '16px 0 8px',
}

const linkText = {
  color: '#007ee6',
  fontSize: '12px',
  lineHeight: '16px',
  wordBreak: 'break-all' as const,
  margin: '0 0 16px',
}

const warningText = {
  color: '#666',
  fontSize: '14px',
  lineHeight: '20px',
  margin: '24px 0 16px',
  padding: '12px',
  backgroundColor: '#f8f9fa',
  borderRadius: '4px',
}

const footer = {
  borderTop: '1px solid #f0f0f0',
  paddingTop: '16px',
  textAlign: 'center' as const,
}

const footerText = {
  color: '#666',
  fontSize: '12px',
  lineHeight: '16px',
  margin: '4px 0',
}