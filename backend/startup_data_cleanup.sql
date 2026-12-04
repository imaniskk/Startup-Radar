-- PROPOSED DATA CORRECTIONS ONLY. NOT APPLIED TO SUPABASE.
-- Review with Vritti and obtain approval before running this entire file.
-- 15 existing YC records; description/location changes only, plus last_updated.
-- No inserts, deletes, schema/policy changes, jobs, founder data, or funding updates.
-- UUIDs derive from the fixture's YC profile URLs, matching the original seed.
-- A changed/missing record aborts the complete transaction. Reruns are no-ops.
BEGIN;
DO $cleanup$
DECLARE
    change jsonb;
    current_value text;
    updated_count integer := 0;
BEGIN
    FOR change IN SELECT value FROM jsonb_array_elements($changes$
[
  {
    "startup_id": "916953ab-922a-5856-9142-c7583e99b7ec",
    "name": "AgileMD",
    "field": "description",
    "old_value": "Predictive analytics and clinical pathways for hospitals ",
    "new_value": "Predictive analytics and clinical pathways for hospitals",
    "references": [
      "https://www.ycombinator.com/companies/agilemd"
    ],
    "reason": "Remove trailing whitespace"
  },
  {
    "startup_id": "c892ff0f-fded-5bca-bef9-23ef1bdac29c",
    "name": "Buxfer",
    "field": "description",
    "old_value": "Buxfer helps you make better spending decisions by making it easy to…",
    "new_value": "Personal finance software for tracking accounts, budgets, spending, and investments.",
    "references": [
      "https://www.buxfer.com/about/"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "edd009b5-f737-52c2-8a40-70942b396ed0",
    "name": "CleverDeck",
    "field": "description",
    "old_value": "Collaborate with an artist to commission original artwork you'll live…",
    "new_value": "A spaced-repetition flashcard app for learning foreign-language vocabulary.",
    "references": [
      "https://www.ycombinator.com/companies/cleverdeck"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "1e7b065c-9683-5460-8410-0e1c795d648e",
    "name": "DemocracyOS",
    "field": "description",
    "old_value": "Online space for deliberation, policy making and democratic…",
    "new_value": "An online platform for discussing and voting on political proposals.",
    "references": [
      "https://www.ycombinator.com/companies/democracyos"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "40c9b3da-0002-5bb3-9b4c-280130bdc986",
    "name": "Eligible",
    "field": "description",
    "old_value": "Insurance Billing APIs for Healthcare Businesses ",
    "new_value": "Insurance Billing APIs for Healthcare Businesses",
    "references": [
      "https://www.ycombinator.com/companies/eligible"
    ],
    "reason": "Remove trailing whitespace"
  },
  {
    "startup_id": "9db36e0a-df0e-5717-81ca-9a41b7ee4f3c",
    "name": "GBatteries",
    "field": "description",
    "old_value": "Enabling li-ion batteries to charge ultra fast without compromising…",
    "new_value": "Technology for fast-charging lithium-ion batteries while preserving battery life.",
    "references": [
      "https://www.ycombinator.com/companies/gbatteries"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "db428ac5-1f17-54d7-aaf6-a642c9bb3aae",
    "name": "HealthSherpa",
    "field": "description",
    "old_value": "Private sector Healthcare.gov. ",
    "new_value": "Private sector Healthcare.gov.",
    "references": [
      "https://www.ycombinator.com/companies/healthsherpa"
    ],
    "reason": "Remove trailing whitespace"
  },
  {
    "startup_id": "4d0097e6-c9dd-5e52-895e-7dc65734c8b8",
    "name": "HireArt",
    "field": "location",
    "old_value": "New York City, NY, USA; New York, NY, USA",
    "new_value": "New York City, NY, USA",
    "references": [
      "https://www.ycombinator.com/companies/hireart"
    ],
    "reason": "Deduplicate equivalent New York city labels"
  },
  {
    "startup_id": "f1ed626b-f933-54a4-bb0b-f6194de7ef05",
    "name": "LeadGenius",
    "field": "description",
    "old_value": "LeadGenius is an account-based marketing and lead generation…",
    "new_value": "Custom business-contact data for sales and marketing teams.",
    "references": [
      "https://www.ycombinator.com/companies/leadgenius"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "05bc5d54-8d85-59e0-87f6-e73e925f4199",
    "name": "Lingt",
    "field": "description",
    "old_value": "Lingt provided a web-based platform for learning languages leveraging…",
    "new_value": "Tools for teachers to create and manage online speaking assignments.",
    "references": [
      "https://www.ycombinator.com/companies/lingt"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "17dadbdb-601d-57b3-82b0-e7dc365cc0dd",
    "name": "Medigram",
    "field": "description",
    "old_value": "We are making a HIPAA-compliant, Groupme app for doctors to…",
    "new_value": "Secure messaging and workflow tools for healthcare professionals.",
    "references": [
      "https://www.ycombinator.com/companies/medigram"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "3ac81c53-18ab-5c4c-affe-128732b0f7f6",
    "name": "Medmonk",
    "field": "description",
    "old_value": "A tool for pharmacists to find funding for patients who are unable to…",
    "new_value": "A platform helping pharmacists connect patients with financial assistance for medications.",
    "references": [
      "https://www.ycombinator.com/companies/medmonk"
    ],
    "reason": "Complete source-supported description"
  },
  {
    "startup_id": "c0321d37-71b0-5758-bc44-435e43cd9a93",
    "name": "RentHop",
    "field": "location",
    "old_value": "New York City, NY, USA; New York, NY, USA",
    "new_value": "New York City, NY, USA",
    "references": [
      "https://www.ycombinator.com/companies/renthop"
    ],
    "reason": "Deduplicate equivalent New York city labels"
  },
  {
    "startup_id": "7c078d39-f1a1-5cc1-b43b-f957ad2479af",
    "name": "Shoptiques",
    "field": "location",
    "old_value": "New York City, NY, USA; New York, NY, USA",
    "new_value": "New York City, NY, USA",
    "references": [
      "https://www.ycombinator.com/companies/shoptiques"
    ],
    "reason": "Deduplicate equivalent New York city labels"
  },
  {
    "startup_id": "e6e7d4ec-225d-56a5-b066-9a49ee5d0b10",
    "name": "True Link",
    "field": "description",
    "old_value": "Financial Services for Financial Caregivers. ",
    "new_value": "Financial Services for Financial Caregivers.",
    "references": [
      "https://www.ycombinator.com/companies/true-link"
    ],
    "reason": "Remove trailing whitespace"
  }
]
$changes$::jsonb)
    LOOP
        IF change->>'field' NOT IN ('description', 'location') THEN
            RAISE EXCEPTION 'Unexpected correction field';
        END IF;
        SELECT to_jsonb(s)->>(change->>'field') INTO current_value
        FROM public.startup s
        WHERE s.startup_id = (change->>'startup_id')::uuid
          AND s.name = change->>'name'
        FOR UPDATE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Missing or renamed startup: %', change->>'name';
        END IF;
        IF current_value IS NOT DISTINCT FROM change->>'new_value' THEN
            CONTINUE;
        END IF;
        IF current_value IS DISTINCT FROM change->>'old_value' THEN
            RAISE EXCEPTION 'Record changed since review; no corrections committed: % (%)',
                change->>'name', change->>'field';
        END IF;
        EXECUTE format('UPDATE public.startup SET %I = $1, last_updated = CURRENT_TIMESTAMP WHERE startup_id = $2', change->>'field')
        USING change->>'new_value', (change->>'startup_id')::uuid;
        updated_count := updated_count + 1;
    END LOOP;
    RAISE NOTICE 'Corrected % startup records', updated_count;
END;
$cleanup$;
COMMIT;

-- Verify exact corrected records after the approved transaction.
SELECT startup_id, name, description, location, last_updated
FROM public.startup
WHERE startup_id IN ('916953ab-922a-5856-9142-c7583e99b7ec'::uuid, 'c892ff0f-fded-5bca-bef9-23ef1bdac29c'::uuid, 'edd009b5-f737-52c2-8a40-70942b396ed0'::uuid, '1e7b065c-9683-5460-8410-0e1c795d648e'::uuid, '40c9b3da-0002-5bb3-9b4c-280130bdc986'::uuid, '9db36e0a-df0e-5717-81ca-9a41b7ee4f3c'::uuid, 'db428ac5-1f17-54d7-aaf6-a642c9bb3aae'::uuid, '4d0097e6-c9dd-5e52-895e-7dc65734c8b8'::uuid, 'f1ed626b-f933-54a4-bb0b-f6194de7ef05'::uuid, '05bc5d54-8d85-59e0-87f6-e73e925f4199'::uuid, '17dadbdb-601d-57b3-82b0-e7dc365cc0dd'::uuid, '3ac81c53-18ab-5c4c-affe-128732b0f7f6'::uuid, 'c0321d37-71b0-5758-bc44-435e43cd9a93'::uuid, '7c078d39-f1a1-5cc1-b43b-f957ad2479af'::uuid, 'e6e7d4ec-225d-56a5-b066-9a49ee5d0b10'::uuid)
ORDER BY name;
