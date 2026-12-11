# Supabase — salons-mockup-creator

## Appliquer le SQL (RLS)

1. Ouvre le projet Supabase → **SQL Editor**.
2. Exécute dans l’ordre :
   - `migrations/001_init.sql` (tables + bucket `stand-assets`)
   - `migrations/002_rls_restrictive.sql` (RLS : **authenticated** owner only, **pas d’anon ouvert**)
3. Vérifie **Authentication** : active un provider (e-mail / SSO) avant tout déploiement public.
4. Sans auth utilisateur : retire `VITE_SUPABASE_*` de `.env.local` → l’app reste en **IndexedDB seul**.

### CLI (optionnel)

```bash
supabase db push
# ou
psql "$DATABASE_URL" -f supabase/migrations/001_init.sql
psql "$DATABASE_URL" -f supabase/migrations/002_rls_restrictive.sql
```

## Règles

- Bucket `stand-assets` **privé** (50 Mo).
- Upload Storage : **une fois** par `asset.id` (pas à chaque autosave).
- **Pas de déploiement public** tant que l’auth n’est pas branchée : la clé anon ne lit/écrit plus les tables après `002_rls_restrictive.sql`.
