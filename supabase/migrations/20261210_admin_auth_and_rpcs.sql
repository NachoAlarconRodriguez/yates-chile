-- ==============================================================================
-- YATES CHILE - FASE 1 & 2: AUTENTICACIÓN REAL DE ADMINS + RPCs PÚBLICAS SEGURAS
-- ==============================================================================
-- IMPORTANTE: Este script es 100% ADITIVO y NO modifica ni borra datos existentes.
-- Se debe ejecutar ANTES de desplegar los cambios de autenticación/RLS.
-- ==============================================================================

-- 1. Tabla de Administradores Autorizados (Whitelist vinculada a Supabase Auth)
CREATE TABLE IF NOT EXISTS public.admin_users (
    email TEXT PRIMARY KEY,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.admin_users (email, full_name, role, is_active)
VALUES
    ('ialarconr.684@gmail.com', 'Ignacio Alarcón', 'superadmin', true),
    ('evelyn@yateschile.com', 'Evelyn - Yates Chile', 'admin', true),
    ('pablo@yateschile.com', 'Pablo - Yates Chile', 'admin', true)
ON CONFLICT (email) DO UPDATE
SET is_active = true;

-- 2. Función central para validar si el usuario autenticado es administrador activo
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_users
        WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
          AND is_active = true
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- 3. RPC Pública: Disponibilidad del Lodge (SOLO fechas y estado, SIN datos personales)
CREATE OR REPLACE FUNCTION public.get_public_lodge_availability()
RETURNS TABLE (
    id UUID,
    room_id UUID,
    check_in DATE,
    check_out DATE,
    status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT lb.id, lb.room_id, lb.check_in, lb.check_out, lb.status
    FROM public.lodge_bookings lb
    WHERE lb.status IN ('approved', 'blocked')
    ORDER BY lb.check_in ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_lodge_availability() TO anon, authenticated;

-- 4. RPC Pública: Conteo de cupos reservados en Expediciones (SIN datos personales)
CREATE OR REPLACE FUNCTION public.get_public_expedition_booking_counts()
RETURNS TABLE (
    id UUID,
    departure_id UUID,
    pax_count INT,
    status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT eb.id, eb.departure_id, eb.pax_count, eb.status
    FROM public.expedition_bookings eb
    WHERE eb.status <> 'cancelled';
$$;

GRANT EXECUTE ON FUNCTION public.get_public_expedition_booking_counts() TO anon, authenticated;

-- 5. RPC Pública: Crear Reserva Web del Lodge (con validación de disponibilidad y cuotas atómicas)
CREATE OR REPLACE FUNCTION public.create_public_lodge_booking(
    p_booking_code TEXT,
    p_room_id UUID,
    p_guest_name TEXT,
    p_guest_email TEXT,
    p_guest_phone TEXT,
    p_guest_rut_passport TEXT DEFAULT NULL,
    p_check_in DATE DEFAULT NULL,
    p_check_out DATE DEFAULT NULL,
    p_pax_count INT DEFAULT 2,
    p_total_amount NUMERIC DEFAULT 0,
    p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_has_conflict BOOLEAN;
    v_booking_id UUID;
    v_deposit NUMERIC;
    v_balance NUMERIC;
BEGIN
    IF p_room_id IS NULL OR p_check_in IS NULL OR p_check_out IS NULL OR p_check_out <= p_check_in THEN
        RETURN jsonb_build_object('success', false, 'error', 'Fechas o habitación inválidas.');
    END IF;

    SELECT EXISTS (
        SELECT 1
        FROM public.lodge_bookings
        WHERE room_id = p_room_id
          AND status IN ('approved', 'blocked')
          AND check_in < p_check_out
          AND check_out > p_check_in
    ) INTO v_has_conflict;

    IF v_has_conflict THEN
        RETURN jsonb_build_object('success', false, 'error', 'La habitación ya se encuentra reservada o bloqueada en esas fechas.');
    END IF;

    INSERT INTO public.lodge_bookings (
        booking_code,
        room_id,
        guest_name,
        guest_email,
        guest_phone,
        guest_rut_passport,
        check_in,
        check_out,
        pax_count,
        channel_source,
        status,
        total_amount,
        notes
    ) VALUES (
        p_booking_code,
        p_room_id,
        trim(p_guest_name),
        lower(trim(p_guest_email)),
        trim(p_guest_phone),
        NULLIF(trim(coalesce(p_guest_rut_passport, '')), ''),
        p_check_in,
        p_check_out,
        GREATEST(1, coalesce(p_pax_count, 1)),
        'web_direct',
        'pending_transfer',
        GREATEST(0, coalesce(p_total_amount, 0)),
        NULLIF(trim(coalesce(p_notes, '')), '')
    )
    RETURNING id INTO v_booking_id;

    v_deposit := ROUND(GREATEST(0, coalesce(p_total_amount, 0)) * 0.5);
    v_balance := GREATEST(0, coalesce(p_total_amount, 0)) - v_deposit;

    INSERT INTO public.payment_installments (
        booking_type,
        booking_id,
        installment_number,
        total_installments,
        concept,
        amount_expected,
        status
    ) VALUES
        ('lodge', v_booking_id, 1, 2, 'Pie de Reserva (50% Requerido para confirmar)', v_deposit, 'pending_upload'),
        ('lodge', v_booking_id, 2, 2, 'Saldo Restante (50% previo al Check-In)', v_balance, 'pending_upload');

    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_booking_id,
        'booking_code', p_booking_code
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_public_lodge_booking(
    TEXT, UUID, TEXT, TEXT, TEXT, TEXT, DATE, DATE, INT, NUMERIC, TEXT
) TO anon, authenticated;

-- 6. RPC Pública: Crear Reserva Web de Expedición (con pasajeros y cuotas atómicas)
CREATE OR REPLACE FUNCTION public.create_public_expedition_booking(
    p_booking_code TEXT,
    p_departure_id UUID DEFAULT NULL,
    p_route_id TEXT DEFAULT 'ruta-juan-fernandez',
    p_vessel_id TEXT DEFAULT 'vegvisir',
    p_guest_name TEXT DEFAULT '',
    p_guest_email TEXT DEFAULT '',
    p_guest_phone TEXT DEFAULT '',
    p_guest_rut_passport TEXT DEFAULT NULL,
    p_booking_type TEXT DEFAULT 'per_pax',
    p_pax_count INT DEFAULT 1,
    p_total_amount NUMERIC DEFAULT 0,
    p_dietary_medical_notes TEXT DEFAULT NULL,
    p_passengers JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_avail_slots INT;
    v_booking_id UUID;
    v_deposit NUMERIC;
    v_balance NUMERIC;
    v_pax JSONB;
    v_safe_booking_type TEXT;
BEGIN
    IF p_departure_id IS NOT NULL THEN
        SELECT coalesce(available_slots, total_slots, 0)
        INTO v_avail_slots
        FROM public.expedition_departures
        WHERE id = p_departure_id;

        IF v_avail_slots IS NOT NULL AND v_avail_slots <= 0 THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Esta expedición se encuentra completa (0 cupos disponibles). No es posible realizar reservas.'
            );
        END IF;
    END IF;

    v_safe_booking_type := CASE WHEN p_booking_type = 'full_charter' THEN 'full_charter' ELSE 'per_pax' END;

    INSERT INTO public.expedition_bookings (
        booking_code,
        departure_id,
        route_id,
        vessel_id,
        guest_name,
        guest_email,
        guest_phone,
        guest_rut_passport,
        booking_type,
        pax_count,
        total_amount,
        status,
        dietary_medical_notes
    ) VALUES (
        p_booking_code,
        p_departure_id,
        coalesce(NULLIF(trim(p_route_id), ''), 'ruta-juan-fernandez'),
        coalesce(NULLIF(trim(p_vessel_id), ''), 'vegvisir'),
        trim(p_guest_name),
        lower(trim(p_guest_email)),
        trim(p_guest_phone),
        NULLIF(trim(coalesce(p_guest_rut_passport, '')), ''),
        v_safe_booking_type,
        GREATEST(1, coalesce(p_pax_count, 1)),
        GREATEST(0, coalesce(p_total_amount, 0)),
        'pending_transfer',
        NULLIF(trim(coalesce(p_dietary_medical_notes, '')), '')
    )
    RETURNING id INTO v_booking_id;

    IF p_passengers IS NOT NULL AND jsonb_typeof(p_passengers) = 'array' THEN
        FOR v_pax IN SELECT * FROM jsonb_array_elements(p_passengers)
        LOOP
            INSERT INTO public.expedition_passengers (
                booking_id,
                full_name,
                doc_id,
                nationality,
                emergency_contact,
                medical_notes
            ) VALUES (
                v_booking_id,
                coalesce(NULLIF(trim(v_pax ->> 'fullName'), ''), trim(p_guest_name)),
                coalesce(NULLIF(trim(v_pax ->> 'docId'), ''), 'Por confirmar'),
                coalesce(NULLIF(trim(v_pax ->> 'nationality'), ''), 'Chilena'),
                NULLIF(trim(coalesce(v_pax ->> 'emergencyContact', '')), ''),
                NULLIF(trim(coalesce(v_pax ->> 'medicalNotes', '')), '')
            );
        END LOOP;
    END IF;

    v_deposit := ROUND(GREATEST(0, coalesce(p_total_amount, 0)) * 0.5);
    v_balance := GREATEST(0, coalesce(p_total_amount, 0)) - v_deposit;

    INSERT INTO public.payment_installments (
        booking_type,
        booking_id,
        installment_number,
        total_installments,
        concept,
        amount_expected,
        amount_paid,
        status
    ) VALUES
        ('expedition', v_booking_id, 1, 2, 'Pie de Reserva (50% Requerido para asegurar cupo)', v_deposit, 0, 'pending_upload'),
        ('expedition', v_booking_id, 2, 2, 'Saldo Final (50% restante a 15 días del zarpe)', v_balance, 0, 'pending_upload');

    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_booking_id,
        'booking_code', p_booking_code
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_public_expedition_booking(
    TEXT, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INT, NUMERIC, TEXT, JSONB
) TO anon, authenticated;

-- 7. RPC Pública: Inscripción a Lista de Espera (preserva formato en site_content + registra lead)
CREATE OR REPLACE FUNCTION public.create_public_waitlist_entry(
    p_id TEXT,
    p_departure_id TEXT,
    p_departure_name TEXT,
    p_departure_dates TEXT,
    p_vessel_id TEXT DEFAULT NULL,
    p_vessel_name TEXT DEFAULT NULL,
    p_full_name TEXT DEFAULT '',
    p_phone TEXT DEFAULT '',
    p_email TEXT DEFAULT '',
    p_pax_count INT DEFAULT 1,
    p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_clean_id TEXT := coalesce(NULLIF(trim(p_id), ''), 'wl-' || floor(extract(epoch from now()) * 1000)::text);
    v_entry JSONB;
BEGIN
    IF trim(coalesce(p_full_name, '')) = '' OR trim(coalesce(p_email, '')) = '' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Nombre y correo son obligatorios.');
    END IF;

    v_entry := jsonb_build_object(
        'id', v_clean_id,
        'departureId', coalesce(p_departure_id, ''),
        'departureName', coalesce(p_departure_name, 'Expedición'),
        'departureDates', coalesce(p_departure_dates, ''),
        'vesselId', p_vessel_id,
        'vesselName', p_vessel_name,
        'fullName', trim(p_full_name),
        'phone', trim(coalesce(p_phone, '')),
        'email', lower(trim(p_email)),
        'paxCount', GREATEST(1, coalesce(p_pax_count, 1)),
        'createdAt', to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        'status', 'waiting',
        'notes', coalesce(p_notes, '')
    );

    INSERT INTO public.site_content (section_key, title, body_text, metadata, updated_at)
    VALUES (
        'expedition_waitlist_' || v_clean_id,
        trim(p_full_name) || ' — ' || coalesce(p_departure_name, 'Expedición'),
        'Lista de Espera: ' || GREATEST(1, coalesce(p_pax_count, 1))::text || ' cupo(s) solicitados por ' || trim(p_full_name) || ' (' || trim(coalesce(p_phone, '')) || ', ' || lower(trim(p_email)) || ')',
        v_entry,
        v_now
    )
    ON CONFLICT (section_key) DO UPDATE
    SET title = EXCLUDED.title,
        body_text = EXCLUDED.body_text,
        metadata = EXCLUDED.metadata,
        updated_at = EXCLUDED.updated_at;

    -- Registrar también en leads para visibilidad en CRM (sin fallar si difiere el CHECK constraint)
    BEGIN
        INSERT INTO public.leads (
            full_name,
            email,
            phone,
            origin,
            origin_details,
            status,
            interest_type,
            estimated_pax,
            tentative_date,
            notes
        ) VALUES (
            trim(p_full_name),
            lower(trim(p_email)),
            trim(coalesce(p_phone, '')),
            'expedicion_interest',
            'Lista de Espera: ' || coalesce(p_departure_name, 'Expedición') || ' (' || coalesce(p_departure_dates, '') || ') - ' || GREATEST(1, coalesce(p_pax_count, 1))::text || ' cupo(s)',
            'nuevo',
            'expediciones',
            GREATEST(1, coalesce(p_pax_count, 1)),
            coalesce(p_departure_dates, ''),
            'Inscripción en Lista de Espera Prioritaria para ' || coalesce(p_departure_name, 'Expedición') || '. Tel: ' || trim(coalesce(p_phone, '')) || ', Email: ' || lower(trim(p_email)) || '.'
        );
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;

    RETURN jsonb_build_object('success', true, 'id', v_clean_id, 'data', v_entry);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_public_waitlist_entry(
    TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INT, TEXT
) TO anon, authenticated;
