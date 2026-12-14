-- Remove a leitura pública irrestrita dos planos e identificadores de cobrança.
DROP POLICY IF EXISTS "Anyone can read tenant_plans" ON public.tenant_plans;
REVOKE ALL ON public.tenant_plans FROM anon, authenticated;
GRANT ALL ON public.tenant_plans TO service_role;

-- A vitrine consome o snapshot público; a tabela interna fica restrita aos admins.
DROP POLICY IF EXISTS "Anyone can view active pricing config" ON public.payment_pricing_config;
DROP POLICY IF EXISTS "Select pricing config by tenant" ON public.payment_pricing_config;
REVOKE ALL ON public.payment_pricing_config FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_pricing_config TO authenticated;
GRANT ALL ON public.payment_pricing_config TO service_role;

-- O assistente de configuração é uma área administrativa, não conteúdo público.
DROP POLICY IF EXISTS "Anyone can view setup" ON public.store_setup;
DROP POLICY IF EXISTS "Select store setup by tenant" ON public.store_setup;
REVOKE ALL ON public.store_setup FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_setup TO authenticated;
GRANT ALL ON public.store_setup TO service_role;

-- Fecha todas as políticas legadas que permitiam gravações anônimas/arbitrárias.
DROP POLICY IF EXISTS "Anyone can insert login attempts" ON public.login_attempts;
DROP POLICY IF EXISTS "login_attempts insert tenant_id required" ON public.login_attempts;
REVOKE ALL ON public.login_attempts FROM anon;
GRANT SELECT, INSERT ON public.login_attempts TO authenticated;
GRANT ALL ON public.login_attempts TO service_role;

-- Depois da validação do perfil administrativo, o usuário registra somente o próprio acesso.
CREATE POLICY "Admins can log own successful login"
  ON public.login_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (select public.is_admin())
    AND tenant_id = (select public.get_current_tenant_id())
    AND success = true
    AND email = lower((select auth.jwt() ->> 'email'))
    AND ip_hash IS NULL
    AND attempted_at >= now() - interval '5 minutes'
    AND attempted_at <= now() + interval '1 minute'
  );

-- Falha se qualquer uma das quatro regras permissivas continuar ativa.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        (tablename = 'tenant_plans' AND policyname = 'Anyone can read tenant_plans')
        OR (tablename = 'payment_pricing_config' AND policyname = 'Anyone can view active pricing config')
        OR (tablename = 'store_setup' AND policyname = 'Anyone can view setup')
        OR (tablename = 'login_attempts' AND policyname IN ('Anyone can insert login attempts', 'login_attempts insert tenant_id required'))
      )
  ) THEN
    RAISE EXCEPTION 'Uma ou mais políticas públicas legadas continuam ativas';
  END IF;
END $$;
