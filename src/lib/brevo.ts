/**
 * Client API Brevo (ex-Sendinblue) pour les emails transactionnels.
 * Tolérant de l'absence de clé API : si BREVO_API_KEY n'est pas configuré,
 * les fonctions retournent un succès neutre sans planter.
 */

const BREVO_API = 'https://api.brevo.com/v3/smtp/email'

type BrevoConfig = {
  apiKey: string
  senderEmail: string
  senderName: string
}

function getBrevoConfig(): BrevoConfig | null {
  const apiKey = process.env.BREVO_API_KEY
  const senderEmail = process.env.BREVO_SENDER_EMAIL
  if (!apiKey || !senderEmail) return null
  return {
    apiKey,
    senderEmail,
    senderName: process.env.BREVO_SENDER_NAME || 'Mobilier Malin',
  }
}

export function isBrevoConfigured(): boolean {
  return getBrevoConfig() !== null
}

export type SendEmailInput = {
  to: { email: string; name?: string }
  subject: string
  htmlContent: string
  replyTo?: { email: string; name?: string }
  tags?: string[]
  /** Copie cachée, ex. la boîte admin pour garder une trace de l'envoi. */
  bcc?: Array<{ email: string; name?: string }>
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  const config = getBrevoConfig()
  if (!config) {
    // Avant, on renvoyait un succès : l'écran annonçait « envoyé » alors
    // que rien ne partait, et le client attendait un email qui
    // n'existait pas. Mieux vaut dire la vérité.
    console.error('[brevo] BREVO_API_KEY ou BREVO_SENDER_EMAIL manquant, aucun email envoyé')
    return {
      ok: false,
      error:
        "Brevo n'est pas configuré (BREVO_API_KEY ou BREVO_SENDER_EMAIL manquant dans Vercel). Aucun email n'est parti.",
    }
  }

  // Reply-to par défaut = boîte de réception réelle (mobiliermalin@gmail.com)
  // Comme ça les emails envoyés depuis contact@mobiliermalin.com (alias DKIM
  // sans boîte) ont leurs réponses routées vers une vraie boîte que l'admin lit.
  // L'appelant peut surcharger via input.replyTo (ex: pour le contact form où
  // on veut que l'admin puisse répondre directement au client).
  const defaultReplyTo = process.env.BREVO_REPLY_TO_EMAIL
    ? {
        email: process.env.BREVO_REPLY_TO_EMAIL,
        name: process.env.BREVO_REPLY_TO_NAME || 'Mobilier Malin',
      }
    : undefined
  const replyTo = input.replyTo || defaultReplyTo

  try {
    // Sans limite de temps, un Brevo lent bloque la route jusqu'à ce que
    // Vercel tue la fonction : le navigateur reçoit alors une réponse
    // vide, et l'admin ne sait même pas si son document a été créé.
    // Mieux vaut renoncer à l'envoi et le dire.
    const res = await fetch(BREVO_API, {
      method: 'POST',
      signal: AbortSignal.timeout(20_000),
      headers: {
        'api-key': config.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: config.senderName, email: config.senderEmail },
        to: [input.to],
        ...(input.bcc && input.bcc.length > 0 && { bcc: input.bcc }),
        subject: input.subject,
        htmlContent: input.htmlContent,
        replyTo,
        tags: input.tags,
      }),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      console.warn('[brevo] send failed', res.status, errText.slice(0, 300))
      return { ok: false, error: `Brevo API ${res.status}` }
    }
    return { ok: true }
  } catch (err) {
    console.warn('[brevo] send error', err)
    const timedOut = err instanceof Error && err.name === 'TimeoutError'
    return {
      ok: false,
      error: timedOut
        ? "Brevo n'a pas répondu en 20 secondes, l'email n'est pas parti. Le document est créé, renvoie-le depuis Studio."
        : 'Erreur réseau Brevo',
    }
  }
}

// ───────────────────────── Templates ─────────────────────────

/*
 * Les trois modèles d'email « retrait au showroom » (confirmation,
 * notification admin, annulation de créneau) ont été retirés le
 * 30/11/2026 : la vente se fait uniquement en livraison, plus personne
 * ne vient chercher sa commande, et plus aucun code ne les appelait.
 *
 * Les emails encore envoyés sont définis au plus près de leur usage :
 * devis et facture dans /api/devis/[uid]/envoyer, acceptation de devis
 * dans /api/stripe/webhook, refus dans lib/decline-templates.
 */
