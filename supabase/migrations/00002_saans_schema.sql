-- =============================================================
-- Saans — Air Quality Assistant Schema Migration
-- Adds aq_* tables without modifying or dropping existing tables.
-- =============================================================

-- -------------------------------------------------------
-- 1. AQ HOUSEHOLDS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.aq_households (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id                  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  city_name                 text NOT NULL CHECK (char_length(city_name) BETWEEN 1 AND 120),
  country                   text CHECK (country IS NULL OR char_length(country) <= 100),
  latitude                  numeric(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude                 numeric(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  timezone                  text NOT NULL DEFAULT 'Asia/Kolkata' CHECK (char_length(timezone) BETWEEN 1 AND 80),
  has_children              boolean NOT NULL DEFAULT false,
  has_elderly               boolean NOT NULL DEFAULT false,
  has_breathing_sensitivity boolean NOT NULL DEFAULT false,
  commute_mode              text NOT NULL
    CHECK (commute_mode IN ('walk', 'cycle', 'public_transport', 'two_wheeler', 'car', 'work_from_home')),
  cooking_fuel              text NOT NULL
    CHECK (cooking_fuel IN ('lpg', 'png', 'induction', 'firewood_or_biomass', 'other')),
  heating_method            text NOT NULL DEFAULT 'none'
    CHECK (heating_method IN ('none', 'electric', 'gas', 'biomass_or_coal')),
  has_air_purifier          boolean NOT NULL DEFAULT false,
  home_type                 text NOT NULL DEFAULT 'apartment'
    CHECK (home_type IN ('apartment', 'independent_house', 'other')),
  preferred_language        text NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'hi', 'kn')),
  share_token               text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aq_households_owner_id ON public.aq_households(owner_id);
CREATE INDEX IF NOT EXISTS idx_aq_households_share_token ON public.aq_households(share_token);

-- -------------------------------------------------------
-- 2. AQ PLANS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.aq_plans (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id       uuid NOT NULL REFERENCES public.aq_households(id) ON DELETE CASCADE,
  plan_date          date NOT NULL,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'kn')),
  air_snapshot       jsonb NOT NULL,
  plan               jsonb NOT NULL,
  source             text NOT NULL CHECK (source IN ('gemini', 'fallback')),
  created_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, plan_date, preferred_language)
);

CREATE INDEX IF NOT EXISTS idx_aq_plans_household_id ON public.aq_plans(household_id);

-- -------------------------------------------------------
-- 3. AQ ACTIONS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.aq_actions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.aq_households(id) ON DELETE CASCADE,
  action_key   text NOT NULL CHECK (char_length(action_key) BETWEEN 1 AND 120),
  completed_on date NOT NULL DEFAULT CURRENT_DATE,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aq_actions_household_id ON public.aq_actions(household_id);

-- -------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- -------------------------------------------------------

-- Helper: check if the current user owns the household
CREATE OR REPLACE FUNCTION public.owns_aq_household(hh_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.aq_households
    WHERE id = hh_id AND owner_id = auth.uid()
  );
$$;

-- AQ HOUSEHOLDS
ALTER TABLE public.aq_households ENABLE ROW LEVEL SECURITY;

CREATE POLICY aq_households_select ON public.aq_households
  FOR SELECT USING (owner_id = auth.uid());

CREATE POLICY aq_households_insert ON public.aq_households
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY aq_households_update ON public.aq_households
  FOR UPDATE USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY aq_households_delete ON public.aq_households
  FOR DELETE USING (owner_id = auth.uid());

-- AQ PLANS
ALTER TABLE public.aq_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY aq_plans_select ON public.aq_plans
  FOR SELECT USING (public.owns_aq_household(household_id));

CREATE POLICY aq_plans_insert ON public.aq_plans
  FOR INSERT WITH CHECK (public.owns_aq_household(household_id));

CREATE POLICY aq_plans_update ON public.aq_plans
  FOR UPDATE USING (public.owns_aq_household(household_id))
  WITH CHECK (public.owns_aq_household(household_id));

CREATE POLICY aq_plans_delete ON public.aq_plans
  FOR DELETE USING (public.owns_aq_household(household_id));

-- AQ ACTIONS
ALTER TABLE public.aq_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY aq_actions_select ON public.aq_actions
  FOR SELECT USING (public.owns_aq_household(household_id));

CREATE POLICY aq_actions_insert ON public.aq_actions
  FOR INSERT WITH CHECK (public.owns_aq_household(household_id));

CREATE POLICY aq_actions_update ON public.aq_actions
  FOR UPDATE USING (public.owns_aq_household(household_id))
  WITH CHECK (public.owns_aq_household(household_id));

CREATE POLICY aq_actions_delete ON public.aq_actions
  FOR DELETE USING (public.owns_aq_household(household_id));

