// Types de la base. À regénérer après chaque migration (connecteur Supabase).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13.0.5" };
  public: {
    Tables: {
      agences: {
        Row: {user_id: string; nom: string; plan: string; cree_le: string; };
        Insert: {user_id?: string; nom: string; plan?: string; cree_le?: string; };
        Update: {user_id?: string; nom?: string; plan?: string; cree_le?: string; };
        Relationships: [];
      };
      proprietaires: {
        Row: {id: string; user_id: string; nom_complet: string; telephone: string | null; email: string | null; pays: string; jeton_rapport: string; cree_le: string; };
        Insert: {id?: string; user_id?: string; nom_complet: string; telephone?: string | null; email?: string | null; pays?: string; jeton_rapport?: string; cree_le?: string; };
        Update: {id?: string; user_id?: string; nom_complet?: string; telephone?: string | null; email?: string | null; pays?: string; jeton_rapport?: string; cree_le?: string; };
        Relationships: [];
      };
      biens: {
        Row: {id: string; user_id: string; proprietaire_id: string; nom: string; adresse: string | null; quartier: string; ville: string; type: string; cree_le: string; };
        Insert: {id?: string; user_id?: string; proprietaire_id: string; nom: string; adresse?: string | null; quartier: string; ville?: string; type: string; cree_le?: string; };
        Update: {id?: string; user_id?: string; proprietaire_id?: string; nom?: string; adresse?: string | null; quartier?: string; ville?: string; type?: string; cree_le?: string; };
        Relationships: [];
      };
      locataires: {
        Row: {id: string; user_id: string; nom_complet: string; telephone: string; cree_le: string; };
        Insert: {id?: string; user_id?: string; nom_complet: string; telephone: string; cree_le?: string; };
        Update: {id?: string; user_id?: string; nom_complet?: string; telephone?: string; cree_le?: string; };
        Relationships: [];
      };
      baux: {
        Row: {id: string; user_id: string; bien_id: string; locataire_id: string; loyer_mensuel: number; jour_echeance: number; debut: string; fin: string | null; cree_le: string; };
        Insert: {id?: string; user_id?: string; bien_id: string; locataire_id: string; loyer_mensuel: number; jour_echeance: number; debut: string; fin?: string | null; cree_le?: string; };
        Update: {id?: string; user_id?: string; bien_id?: string; locataire_id?: string; loyer_mensuel?: number; jour_echeance?: number; debut?: string; fin?: string | null; cree_le?: string; };
        Relationships: [];
      };
      echeances: {
        Row: {id: string; user_id: string; bail_id: string; mois: string; montant_du: number; date_limite: string; cree_le: string; };
        Insert: {id?: string; user_id?: string; bail_id: string; mois: string; montant_du: number; date_limite: string; cree_le?: string; };
        Update: {id?: string; user_id?: string; bail_id?: string; mois?: string; montant_du?: number; date_limite?: string; cree_le?: string; };
        Relationships: [];
      };
      paiements_loyer: {
        Row: {id: string; user_id: string; echeance_id: string; montant: number; paye_le: string; moyen: string; note: string | null; cree_le: string; };
        Insert: {id?: string; user_id?: string; echeance_id: string; montant: number; paye_le?: string; moyen: string; note?: string | null; cree_le?: string; };
        Update: {id?: string; user_id?: string; echeance_id?: string; montant?: number; paye_le?: string; moyen?: string; note?: string | null; cree_le?: string; };
        Relationships: [];
      };
    };
    Views: {
      vue_echeances: { Row: {id: string | null; user_id: string | null; bail_id: string | null; mois: string | null; montant_du: number | null; date_limite: string | null; bien_id: string | null; bien_nom: string | null; bien_quartier: string | null; locataire_id: string | null; locataire_nom: string | null; locataire_telephone: string | null; proprietaire_id: string | null; proprietaire_nom: string | null; total_paye: number | null; reste_du: number | null; statut: string | null; }; Relationships: [] };
    };
    Functions: {
      generer_echeances: { Args: { p_mois: string }; Returns: number };
      rapport_proprietaire: {
        Args: { p_jeton: string; p_mois: string };
        Returns: { proprietaire_nom: string; agence_nom: string | null; bien_nom: string | null; bien_quartier: string | null; montant_du: number | null; total_paye: number; statut: string | null }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type Public = Database["public"];
export type Ligne<T extends keyof Public["Tables"]> = Public["Tables"][T]["Row"];
export type LigneEcheance = Public["Views"]["vue_echeances"]["Row"];
