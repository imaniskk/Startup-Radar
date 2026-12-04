# Startup directory fixture

`startups_seed.json` is a temporary frontend fixture containing 50 real YC companies.
It does not automatically connect to or seed Supabase. `DiscoverPage.jsx` imports it directly
for the explicit "Use local YC preview data" option. By default, the page loads
from the team's backend at `http://127.0.0.1:8000/startups`; a backend error does
not silently substitute fixture records.

## Source and selection

- Dataset: https://yc-oss.github.io/api/companies/all.json
- Dataset documentation: https://github.com/yc-oss/api
- Original directory: https://www.ycombinator.com/companies
- Retrieved: November 9, 2026 (America/New_York).
- Downloaded dataset SHA-256: `84cc27184850cd51227c77dc07da590a5c69c3816e5e04ea5b27364c16718a36`

YC OSS is an unofficial public dataset derived from YC's directory search index.
The fixture preserves each company's YC profile URL, individual dataset record URL,
YC ID, batch, reported status, and retrieval date in its `source` object.
Retrieval does not independently verify company websites, current operations,
funding rounds, or hiring status.

Companies were eligible when the dataset reported `Active` and supplied a name,
one-line description, industry, location, website with an HTTP(S) scheme, and YC
profile URL. Selection takes the lowest YC IDs within each industry quota:
B2B (10), Healthcare (8), Fintech (8), Industrials (8), Consumer (6), Education (4),
Government (3), and Real Estate and Construction (3). This provides varied filter
values; it is not a ranking or a representative sample. Records are displayed
alphabetically by company name.

## Field conventions

- `id`: `yc-<YC ID>`, a stable local React/save identifier, not a Supabase UUID.
- `name`, `industry`, `industries`, `website`: copied from the source record.
- `description`: originally the source's `one_liner`; reviewed editorial corrections are recorded below and in `source.editorial_review`.
- `location`: originally the source's `all_locations`, including multiple locations or Remote. Equivalent city labels are deduplicated only where recorded below.
- `funding_round`: `null` for every record; funding is unverified. YC batch and
  the dataset's general company stage are not funding rounds.
- `source.retrieved_at`: the date this metadata was downloaded, not a funding or
  company-update verification date.

There are no job listings in this fixture. Any later mock jobs must be clearly
identified as demonstration data. Before a database import, confirm defaults,
constraints, UUID mapping, and industry relationships with the team. The preview
IDs stay local; backend records use `startup_id` for their display/save identity.

The explicit import tools and current permission requirements are documented in
`backend/SEEDING.md`. The SQL import preserves source attribution in this fixture;
the existing database schema has no source fields, and is not changed.


## Targeted metadata review — December 4, 2026

**Database corrections are proposed, not applied.** The local JSON and fresh-database
seed now contain the values below. Supabase retains its existing values until the
owner approves and runs `backend/startup_data_cleanup.sql`. Running the ordinary
insert-only seed does not update existing rows.

This review affects exactly 15 YC startups: 8 complete descriptions, 4 whitespace
trims, and 3 deduplicated locations. IDs, names, industries, websites, funding,
founding dates, demos, jobs, and founder-created records are unchanged. No new
schema, policies, ingestion, or APIs are introduced.

The original November 9 retrieval date is preserved. `source.editorial_review`
records the review date, specific field, reason, and supporting URL. It does not
claim that every other attribute of the company was independently verified.
Descriptions below are concise editorial summaries, not copied headlines.

| Startup | Field | Previous value | Proposed value | Supporting source |
|---|---|---|---|---|
| AgileMD | description | Predictive analytics and clinical pathways for hospitals **[trailing space]** | Predictive analytics and clinical pathways for hospitals | [Source](https://www.ycombinator.com/companies/agilemd) |
| Buxfer | description | Buxfer helps you make better spending decisions by making it easy to… | Personal finance software for tracking accounts, budgets, spending, and investments. | [Source](https://www.buxfer.com/about/) |
| CleverDeck | description | Collaborate with an artist to commission original artwork you'll live… | A spaced-repetition flashcard app for learning foreign-language vocabulary. | [Source](https://www.ycombinator.com/companies/cleverdeck) |
| DemocracyOS | description | Online space for deliberation, policy making and democratic… | An online platform for discussing and voting on political proposals. | [Source](https://www.ycombinator.com/companies/democracyos) |
| Eligible | description | Insurance Billing APIs for Healthcare Businesses **[trailing space]** | Insurance Billing APIs for Healthcare Businesses | [Source](https://www.ycombinator.com/companies/eligible) |
| GBatteries | description | Enabling li-ion batteries to charge ultra fast without compromising… | Technology for fast-charging lithium-ion batteries while preserving battery life. | [Source](https://www.ycombinator.com/companies/gbatteries) |
| HealthSherpa | description | Private sector Healthcare.gov. **[trailing space]** | Private sector Healthcare.gov. | [Source](https://www.ycombinator.com/companies/healthsherpa) |
| HireArt | location | New York City, NY, USA; New York, NY, USA | New York City, NY, USA | [Source](https://www.ycombinator.com/companies/hireart) |
| LeadGenius | description | LeadGenius is an account-based marketing and lead generation… | Custom business-contact data for sales and marketing teams. | [Source](https://www.ycombinator.com/companies/leadgenius) |
| Lingt | description | Lingt provided a web-based platform for learning languages leveraging… | Tools for teachers to create and manage online speaking assignments. | [Source](https://www.ycombinator.com/companies/lingt) |
| Medigram | description | We are making a HIPAA-compliant, Groupme app for doctors to… | Secure messaging and workflow tools for healthcare professionals. | [Source](https://www.ycombinator.com/companies/medigram) |
| Medmonk | description | A tool for pharmacists to find funding for patients who are unable to… | A platform helping pharmacists connect patients with financial assistance for medications. | [Source](https://www.ycombinator.com/companies/medmonk) |
| RentHop | location | New York City, NY, USA; New York, NY, USA | New York City, NY, USA | [Source](https://www.ycombinator.com/companies/renthop) |
| Shoptiques | location | New York City, NY, USA; New York, NY, USA | New York City, NY, USA | [Source](https://www.ycombinator.com/companies/shoptiques) |
| True Link | description | Financial Services for Financial Caregivers. **[trailing space]** | Financial Services for Financial Caregivers. | [Source](https://www.ycombinator.com/companies/true-link) |

CleverDeck's YC headline describes artwork, but the detailed company description
identifies a language-learning flashcard application. The replacement follows
that detailed description and is consistent with its existing Education category.
Location corrections collapse two labels for New York City; they do not remove
any distinct city or Remote entry.

### Reviewing the SQL proposal

The correction file matches each record by its original UUID and name, locks it,
and checks the original field value. If a field was changed by somebody else,
it raises an exception and rolls back the complete transaction. Already-correct
values are skipped, so reruns do not change their timestamps. Only an actual
approved description/location update sets `last_updated` to the transaction time.
The file contains its exact old/new values and a final SELECT for verification.
If the SQL Editor leaves an aborted transaction open after an error, use
`ROLLBACK;` before attempting another operation.

The directory displays the existing `last_updated` in UTC as **Startup record
updated**. Missing or invalid values display **Not available**, including preview
records without a database timestamp. This is a database metadata timestamp,
not proof of an external-source refresh or job availability check.
