-- ==============================================================================
-- YATES CHILE - FASE 3: POLÍTICAS RLS ESTRICTAS (BASE DE DATOS + STORAGE)
-- ==============================================================================
-- EJECUTAR ÚNICAMENTE DESPUÉS DE:
--   1. Haber ejecutado 20261210_admin_auth_and_rpcs.sql
--   2. Haber creado los usuarios reales en Supabase Authentication -> Users
--   3. Haber desplegado el frontend actualizado y verificado el login en /admin
--
-- IMPORTANTE: Este script NO borra ni modifica ningún dato existente.
-- ==============================================================================

-- Asegurar RLS habilitado en todas las tablas
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lodge_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lodge_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vessels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expedition_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expedition_departures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expedition_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expedition_passengers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_page_views ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- A. TABLAS DE CATÁLOGO PÚBLICO (Lectura pública, escritura SOLO admin)
-- ==============================================================================

-- 1. lodge_rooms
DROP POLICY IF EXISTS "Public select lodge_rooms" ON public.lodge_rooms;
DROP POLICY IF EXISTS "lodge_rooms_public_read" ON public.lodge_rooms;
DROP POLICY IF EXISTS "lodge_rooms_admin_all" ON public.lodge_rooms;
CREATE POLICY "lodge_rooms_public_read" ON public.lodge_rooms FOR SELECT USING (true);
CREATE POLICY "lodge_rooms_admin_all" ON public.lodge_rooms FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. vessels
DROP POLICY IF EXISTS "Public select vessels" ON public.vessels;
DROP POLICY IF EXISTS "vessels_public_read" ON public.vessels;
DROP POLICY IF EXISTS "vessels_admin_all" ON public.vessels;
CREATE POLICY "vessels_public_read" ON public.vessels FOR SELECT USING (true);
CREATE POLICY "vessels_admin_all" ON public.vessels FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. expedition_routes
DROP POLICY IF EXISTS "Public select expedition_routes" ON public.expedition_routes;
DROP POLICY IF EXISTS "expedition_routes_public_read" ON public.expedition_routes;
DROP POLICY IF EXISTS "expedition_routes_admin_all" ON public.expedition_routes;
CREATE POLICY "expedition_routes_public_read" ON public.expedition_routes FOR SELECT USING (true);
CREATE POLICY "expedition_routes_admin_all" ON public.expedition_routes FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. expedition_departures
DROP POLICY IF EXISTS "Public select expedition_departures" ON public.expedition_departures;
DROP POLICY IF EXISTS "expedition_departures_public_read" ON public.expedition_departures;
DROP POLICY IF EXISTS "expedition_departures_admin_all" ON public.expedition_departures;
CREATE POLICY "expedition_departures_public_read" ON public.expedition_departures FOR SELECT USING (true);
CREATE POLICY "expedition_departures_admin_all" ON public.expedition_departures FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. catalog_services
DROP POLICY IF EXISTS "Public select catalog_services" ON public.catalog_services;
DROP POLICY IF EXISTS "catalog_services_public_read" ON public.catalog_services;
DROP POLICY IF EXISTS "catalog_services_admin_all" ON public.catalog_services;
CREATE POLICY "catalog_services_public_read" ON public.catalog_services FOR SELECT USING (true);
CREATE POLICY "catalog_services_admin_all" ON public.catalog_services FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 6. site_content (Lectura pública de contenido CMS, EXCLUYENDO lista de espera con datos personales; escritura SOLO admin)
DROP POLICY IF EXISTS "Public select site_content" ON public.site_content;
DROP POLICY IF EXISTS "site_content_public_read" ON public.site_content;
DROP POLICY IF EXISTS "site_content_admin_all" ON public.site_content;
CREATE POLICY "site_content_public_read"
    ON public.site_content
    FOR SELECT
    USING (section_key NOT LIKE 'expedition_waitlist_%');
CREATE POLICY "site_content_admin_all"
    ON public.site_content
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ==============================================================================
-- B. TABLAS DE CAPTURA PÚBLICA (INSERT público controlado, lectura/edición SOLO admin)
-- ==============================================================================

-- 7. leads
DROP POLICY IF EXISTS "Allow all operations on leads" ON public.leads;
DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
DROP POLICY IF EXISTS "leads_admin_all" ON public.leads;
CREATE POLICY "leads_public_insert" ON public.leads FOR INSERT WITH CHECK (true);
CREATE POLICY "leads_admin_all" ON public.leads FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 8. admin_access_requests
DROP POLICY IF EXISTS "Allow all operations on admin_access_requests" ON public.admin_access_requests;
DROP POLICY IF EXISTS "admin_access_requests_public_insert" ON public.admin_access_requests;
DROP POLICY IF EXISTS "admin_access_requests_admin_all" ON public.admin_access_requests;
CREATE POLICY "admin_access_requests_public_insert" ON public.admin_access_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "admin_access_requests_admin_all" ON public.admin_access_requests FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 9. analytics_page_views
DROP POLICY IF EXISTS "Public can insert page views" ON public.analytics_page_views;
DROP POLICY IF EXISTS "Anyone can read analytics" ON public.analytics_page_views;
DROP POLICY IF EXISTS "analytics_public_insert" ON public.analytics_page_views;
DROP POLICY IF EXISTS "analytics_admin_all" ON public.analytics_page_views;
CREATE POLICY "analytics_public_insert" ON public.analytics_page_views FOR INSERT WITH CHECK (true);
CREATE POLICY "analytics_admin_all" ON public.analytics_page_views FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- C. TABLAS PRIVADAS / PII (SOLO admin; flujos públicos operan vía RPCs SECURITY DEFINER)
-- ==============================================================================

-- 10. lodge_bookings
DROP POLICY IF EXISTS "Public select lodge_bookings" ON public.lodge_bookings;
DROP POLICY IF EXISTS "lodge_bookings_admin_all" ON public.lodge_bookings;
CREATE POLICY "lodge_bookings_admin_all" ON public.lodge_bookings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 11. expedition_bookings
DROP POLICY IF EXISTS "Public select expedition_bookings" ON public.expedition_bookings;
DROP POLICY IF EXISTS "expedition_bookings_admin_all" ON public.expedition_bookings;
CREATE POLICY "expedition_bookings_admin_all" ON public.expedition_bookings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 12. expedition_passengers (RUT / Pasaportes / Notas médicas)
DROP POLICY IF EXISTS "Public select expedition_passengers" ON public.expedition_passengers;
DROP POLICY IF EXISTS "expedition_passengers_admin_all" ON public.expedition_passengers;
CREATE POLICY "expedition_passengers_admin_all" ON public.expedition_passengers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 13. payment_installments
DROP POLICY IF EXISTS "Public select payment_installments" ON public.payment_installments;
DROP POLICY IF EXISTS "payment_installments_admin_all" ON public.payment_installments;
CREATE POLICY "payment_installments_admin_all" ON public.payment_installments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 14. crm_clients
DROP POLICY IF EXISTS "Allow all operations on crm_clients" ON public.crm_clients;
DROP POLICY IF EXISTS "crm_clients_admin_all" ON public.crm_clients;
CREATE POLICY "crm_clients_admin_all" ON public.crm_clients FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 15. admin_users
DROP POLICY IF EXISTS "admin_users_admin_read" ON public.admin_users;
DROP POLICY IF EXISTS "admin_users_superadmin_all" ON public.admin_users;
CREATE POLICY "admin_users_admin_read" ON public.admin_users FOR SELECT USING (public.is_admin());
CREATE POLICY "admin_users_superadmin_all"
    ON public.admin_users
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.admin_users au
            WHERE lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
              AND au.role = 'superadmin'
              AND au.is_active = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.admin_users au
            WHERE lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
              AND au.role = 'superadmin'
              AND au.is_active = true
        )
    );

-- ==============================================================================
-- D. POLÍTICAS DE STORAGE (site-media lectura pública + escritura admin; receipts solo admin)
-- ==============================================================================
DO $$
BEGIN
    -- site-media: imágenes, videos y brochures públicos
    DROP POLICY IF EXISTS "site_media_public_read" ON storage.objects;
    CREATE POLICY "site_media_public_read"
        ON storage.objects FOR SELECT
        USING (bucket_id = 'site-media');

    DROP POLICY IF EXISTS "site_media_admin_write" ON storage.objects;
    CREATE POLICY "site_media_admin_write"
        ON storage.objects FOR INSERT
        WITH CHECK (bucket_id = 'site-media' AND public.is_admin());

    DROP POLICY IF EXISTS "site_media_admin_update" ON storage.objects;
    CREATE POLICY "site_media_admin_update"
        ON storage.objects FOR UPDATE
        USING (bucket_id = 'site-media' AND public.is_admin())
        WITH CHECK (bucket_id = 'site-media' AND public.is_admin());

    DROP POLICY IF EXISTS "site_media_admin_delete" ON storage.objects;
    CREATE POLICY "site_media_admin_delete"
        ON storage.objects FOR DELETE
        USING (bucket_id = 'site-media' AND public.is_admin());

    -- receipts: comprobantes de transferencia (solo admin)
    DROP POLICY IF EXISTS "receipts_admin_all" ON storage.objects;
    CREATE POLICY "receipts_admin_all"
        ON storage.objects FOR ALL
        USING (bucket_id = 'receipts' AND public.is_admin())
        WITH CHECK (bucket_id = 'receipts' AND public.is_admin());
EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'Políticas de storage.objects requieren ejecutarse desde Supabase Storage -> Policies si no se tiene rol owner.';
END $$;
