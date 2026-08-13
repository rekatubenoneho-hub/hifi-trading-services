-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ROLES ENUM
CREATE TYPE app_role AS ENUM (
  'MARKETING_EXECUTIVE',
  'MARKETING_MANAGER',
  'CEO',
  'TENDER_OFFICER',
  'SALES_MANAGER',
  'SENIOR_MANAGER',
  'SYSTEM_ADMIN'
);

CREATE TYPE user_status AS ENUM (
  'ACTIVE',
  'INACTIVE'
);

-- PROFILES
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  photo_url TEXT,
  role app_role NOT NULL DEFAULT 'MARKETING_EXECUTIVE',
  status user_status NOT NULL DEFAULT 'ACTIVE',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ORGANIZATIONS
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type_of_business TEXT,
  sector TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  address TEXT,
  country TEXT,
  city TEXT,
  district TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  relationship_status TEXT,
  lead_source TEXT,
  priority TEXT,
  assigned_to UUID REFERENCES profiles(id),
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- CONTACTS
CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position TEXT,
  department TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  is_decision_maker BOOLEAN DEFAULT false,
  relationship_strength TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- AUDIT LOGS
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  details TEXT,
  target_id TEXT,
  metadata JSONB,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- DAILY PLANS (Prep for Phase 2)
CREATE TABLE daily_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES profiles(id) NOT NULL,
  plan_date DATE NOT NULL,
  territory_id TEXT,
  status TEXT DEFAULT 'DRAFT',
  notes TEXT,
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- PLANNED VISITS (Prep for Phase 2)
CREATE TABLE planned_visits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  daily_plan_id UUID REFERENCES daily_plans(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES profiles(id) NOT NULL,
  organization_id UUID REFERENCES organizations(id) NOT NULL,
  planned_date DATE NOT NULL,
  planned_start_time TIME,
  estimated_duration INT,
  sequence INT,
  purpose TEXT,
  priority TEXT,
  assignment_type TEXT,
  assigned_by UUID REFERENCES profiles(id),
  status TEXT DEFAULT 'PLANNED',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- NOTIFICATIONS (Prep for Phase 2)
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) NOT NULL,
  type TEXT NOT NULL,
  title TEXT,
  message TEXT,
  read BOOLEAN DEFAULT false,
  related_entity_type TEXT,
  related_entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- AUTOMATIC UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp_profiles
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TRIGGER set_timestamp_organizations
BEFORE UPDATE ON organizations
FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TRIGGER set_timestamp_contacts
BEFORE UPDATE ON contacts
FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TRIGGER set_timestamp_daily_plans
BEFORE UPDATE ON daily_plans
FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TRIGGER set_timestamp_planned_visits
BEFORE UPDATE ON planned_visits
FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

-- SECURE FUNCTIONS FOR RLS & ROLE MANAGEMENT
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS app_role AS $$
  SELECT role FROM public.profiles WHERE id = user_id;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT public.get_user_role(auth.uid()) = 'SYSTEM_ADMIN'::app_role;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_manager_or_higher()
RETURNS BOOLEAN AS $$
  SELECT public.get_user_role(auth.uid()) IN ('SYSTEM_ADMIN'::app_role, 'CEO'::app_role, 'MARKETING_MANAGER'::app_role);
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_ceo()
RETURNS BOOLEAN AS $$
  SELECT public.get_user_role(auth.uid()) = 'CEO'::app_role;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- RPC FOR CHANGING ROLES (Bypasses RLS to allow Admins/CEOs to update roles)
CREATE OR REPLACE FUNCTION public.update_user_role(target_user_id UUID, new_role app_role)
RETURNS void AS $$
BEGIN
  IF NOT (public.is_admin() OR public.is_ceo()) THEN
    RAISE EXCEPTION 'Unauthorized role modification';
  END IF;

  UPDATE public.profiles
  SET role = new_role
  WHERE id = target_user_id;

  INSERT INTO public.audit_logs (user_id, action, details, target_id)
  VALUES (auth.uid(), 'ROLE_CHANGE', 'Changed role to ' || new_role::TEXT, target_user_id::TEXT);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC FOR CHANGING STATUS
CREATE OR REPLACE FUNCTION public.update_user_status(target_user_id UUID, new_status user_status)
RETURNS void AS $$
BEGIN
  IF NOT (public.is_admin() OR public.is_ceo()) THEN
    RAISE EXCEPTION 'Unauthorized status modification';
  END IF;

  UPDATE public.profiles
  SET status = new_status
  WHERE id = target_user_id;

  INSERT INTO public.audit_logs (user_id, action, details, target_id)
  VALUES (auth.uid(), 'STATUS_CHANGE', 'Changed status to ' || new_status::TEXT, target_user_id::TEXT);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC FOR LOGGING LOGIN
CREATE OR REPLACE FUNCTION public.log_user_login()
RETURNS void AS $$
BEGIN
  UPDATE public.profiles
  SET last_login_at = now()
  WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- PROFILE AUTO-CREATION ON SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, photo_url, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Unknown User'),
    new.email,
    new.raw_user_meta_data->>'avatar_url',
    -- Bootstrapping: Explicitly check for the admin email to assign SYSTEM_ADMIN
    CASE 
      WHEN new.email = 'educkit2025@gmail.com' THEN 'SYSTEM_ADMIN'::app_role
      ELSE 'MARKETING_EXECUTIVE'::app_role
    END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- PREVENT UNAUTHORIZED ROLE/STATUS ESCALATION
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger AS $$
BEGIN
  -- If role or status changed, ensure the current user is authorized.
  -- Notice: we bypass this if the change is executed by our SECURITY DEFINER RPCs (which run as postgres)
  -- To be safe against direct client updates, we simply revert changes made to protected fields
  -- if the calling user is not an admin/ceo.
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.status IS DISTINCT FROM OLD.status) THEN
    IF NOT (public.is_admin() OR public.is_ceo()) THEN
      NEW.role = OLD.role;
      NEW.status = OLD.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER protect_profile_escalation
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE PROCEDURE public.prevent_role_escalation();

-- ROW LEVEL SECURITY (RLS) ENABLE
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE planned_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- POLICIES: profiles
CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Users can update own non-sensitive profile fields" ON profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- POLICIES: organizations
CREATE POLICY "Organizations are viewable by everyone" ON organizations FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Organizations can be created by authenticated users" ON organizations FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Organizations can be updated by creators, managers, or admins" ON organizations FOR UPDATE USING (
  auth.uid() = created_by OR public.is_manager_or_higher()
);

-- POLICIES: contacts
CREATE POLICY "Contacts are viewable by everyone" ON contacts FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Contacts can be created by authenticated users" ON contacts FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Contacts can be updated by creators, managers, or admins" ON contacts FOR UPDATE USING (
  auth.uid() = created_by OR public.is_manager_or_higher()
);

-- POLICIES: audit_logs (Append only)
CREATE POLICY "Audit logs are viewable by managers and admins" ON audit_logs FOR SELECT USING (public.is_manager_or_higher());
CREATE POLICY "Audit logs can be created by authenticated users" ON audit_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
