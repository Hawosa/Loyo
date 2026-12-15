// Généré depuis Supabase (projet loyo). Ne pas modifier à la main :
// régénérer après chaque migration.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      baux: {
        Row: {
          bien_id: string;
          cree_le: string;
          debut: string;
          fin: string | null;
          id: string;
          jour_echeance: number;
          locataire_id: string;
          loyer_mensuel: number;
          user_id: string;
        };
        Insert: {
          bien_id: string;
          cree_le?: string;
          debut: string;
          fin?: string | null;
          id?: string;
          jour_echeance?: number;
          locataire_id: string;
          loyer_mensuel: number;
          user_id?: string;
        };
        Update: {
          bien_id?: string;
          cree_le?: string;
          debut?: string;
          fin?: string | null;
          id?: string;
          jour_echeance?: number;
          locataire_id?: string;
          loyer_mensuel?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "baux_bien_id_user_id_fkey";
            columns: ["bien_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "biens";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "baux_locataire_id_user_id_fkey";
            columns: ["locataire_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "locataires";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      biens: {
        Row: {
          adresse: string | null;
          cree_le: string;
          id: string;
          nom: string;
          proprietaire_id: string;
          quartier: string | null;
          type: string;
          user_id: string;
          ville: string;
        };
        Insert: {
          adresse?: string | null;
          cree_le?: string;
          id?: string;
          nom: string;
          proprietaire_id: string;
          quartier?: string | null;
          type?: string;
          user_id?: string;
          ville?: string;
        };
        Update: {
          adresse?: string | null;
          cree_le?: string;
          id?: string;
          nom?: string;
          proprietaire_id?: string;
          quartier?: string | null;
          type?: string;
          user_id?: string;
          ville?: string;
        };
        Relationships: [
          {
            foreignKeyName: "biens_proprietaire_id_user_id_fkey";
            columns: ["proprietaire_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "proprietaires";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      echeances: {
        Row: {
          bail_id: string;
          cree_le: string;
          date_limite: string;
          id: string;
          mois: string;
          montant_du: number;
          user_id: string;
        };
        Insert: {
          bail_id: string;
          cree_le?: string;
          date_limite: string;
          id?: string;
          mois: string;
          montant_du: number;
          user_id?: string;
        };
        Update: {
          bail_id?: string;
          cree_le?: string;
          date_limite?: string;
          id?: string;
          mois?: string;
          montant_du?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "echeances_bail_id_user_id_fkey";
            columns: ["bail_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "baux";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      locataires: {
        Row: {
          cree_le: string;
          id: string;
          nom_complet: string;
          telephone: string;
          user_id: string;
        };
        Insert: {
          cree_le?: string;
          id?: string;
          nom_complet: string;
          telephone: string;
          user_id?: string;
        };
        Update: {
          cree_le?: string;
          id?: string;
          nom_complet?: string;
          telephone?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      paiements_loyer: {
        Row: {
          cree_le: string;
          echeance_id: string;
          id: string;
          montant: number;
          moyen: string;
          note: string | null;
          paye_le: string;
          user_id: string;
        };
        Insert: {
          cree_le?: string;
          echeance_id: string;
          id?: string;
          montant: number;
          moyen?: string;
          note?: string | null;
          paye_le?: string;
          user_id?: string;
        };
        Update: {
          cree_le?: string;
          echeance_id?: string;
          id?: string;
          montant?: number;
          moyen?: string;
          note?: string | null;
          paye_le?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "paiements_loyer_echeance_id_user_id_fkey";
            columns: ["echeance_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "echeances";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      photos_biens: {
        Row: {
          bien_id: string;
          chemin: string;
          cree_le: string;
          id: string;
          principale: boolean;
          user_id: string;
        };
        Insert: {
          bien_id: string;
          chemin: string;
          cree_le?: string;
          id?: string;
          principale?: boolean;
          user_id?: string;
        };
        Update: {
          bien_id?: string;
          chemin?: string;
          cree_le?: string;
          id?: string;
          principale?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "photos_biens_bien_id_user_id_fkey";
            columns: ["bien_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "biens";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      profils: {
        Row: {
          cree_le: string;
          nom_agence: string | null;
          plan: string;
          user_id: string;
          whatsapp_agence: string | null;
        };
        Insert: {
          cree_le?: string;
          nom_agence?: string | null;
          plan?: string;
          user_id?: string;
          whatsapp_agence?: string | null;
        };
        Update: {
          cree_le?: string;
          nom_agence?: string | null;
          plan?: string;
          user_id?: string;
          whatsapp_agence?: string | null;
        };
        Relationships: [];
      };
      proprietaires: {
        Row: {
          cree_le: string;
          email: string | null;
          id: string;
          jeton_rapport: string;
          nom_complet: string;
          pays: string | null;
          telephone: string | null;
          user_id: string;
        };
        Insert: {
          cree_le?: string;
          email?: string | null;
          id?: string;
          jeton_rapport?: string;
          nom_complet: string;
          pays?: string | null;
          telephone?: string | null;
          user_id?: string;
        };
        Update: {
          cree_le?: string;
          email?: string | null;
          id?: string;
          jeton_rapport?: string;
          nom_complet?: string;
          pays?: string | null;
          telephone?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      vue_echeances: {
        Row: {
          bail_id: string | null;
          bien_id: string | null;
          bien_nom: string | null;
          bien_quartier: string | null;
          date_limite: string | null;
          id: string | null;
          locataire_id: string | null;
          locataire_nom: string | null;
          locataire_telephone: string | null;
          mois: string | null;
          montant_du: number | null;
          proprietaire_id: string | null;
          proprietaire_nom: string | null;
          reste_du: number | null;
          statut: string | null;
          total_paye: number | null;
          user_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      generer_echeances: { Args: { p_mois: string }; Returns: number };
      whatsapp_agence_rapport: {
        Args: { p_jeton: string };
        Returns: string | null;
      };
      rapport_proprietaire: {
        Args: { p_jeton: string; p_mois: string };
        Returns: {
          agence_nom: string;
          bien_nom: string;
          montant_du: number;
          proprietaire_nom: string;
          quartier: string;
          statut: string;
          total_paye: number;
        }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
