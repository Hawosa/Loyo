import { NextResponse, type NextRequest } from "next/server";
import { creerClientServeur } from "@/lib/supabase/serveur";

/** Pages autorisées après le lien reçu par e-mail (liste fermée : pas de redirection vers un autre site). */
const SUITES_AUTORISEES = ["/tableau-de-bord", "/nouveau-mot-de-passe"];

/**
 * Retour des liens envoyés par e-mail (confirmation d'inscription, mot de passe oublié) :
 * échange le code contre une session, puis ouvre la page demandée.
 */
export async function GET(requete: NextRequest) {
  const { searchParams, origin } = requete.nextUrl;
  const code = searchParams.get("code");
  const suivant = searchParams.get("suivant");
  const destination = suivant && SUITES_AUTORISEES.includes(suivant) ? suivant : "/tableau-de-bord";
  if (code) {
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${destination}`);
  }
  const echec = suivant === "/nouveau-mot-de-passe" ? "/mot-de-passe-oublie?lien=expire" : "/connexion";
  return NextResponse.redirect(`${origin}${echec}`);
}
