import csv
import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

supabase_url = os.getenv('VITE_SUPABASE_URL')
supabase_key = os.getenv('VITE_SUPABASE_ANON_KEY')
supabase = create_client(supabase_url, supabase_key)

# First, clear existing campaign data
print("Clearing existing campaign data...")
supabase.table('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000').execute()

# Read and import campaign data
print("Importing campaign data from campaign_representative_samples.csv...")

with open('data/Kexamples/campaign_representative_samples.csv', 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    batch = []

    for row in reader:
        # Skip empty campaigns
        if not row['Campaign'] or row['Campaign'].strip() == '':
            continue

        # Parse CTR (remove % and convert to decimal)
        ctr_str = row['CTR_D'].replace('%', '').strip()
        ctr = float(ctr_str) if ctr_str and ctr_str != '--' else 0

        # Parse other numeric fields
        clicks = int(row['Clicks_D']) if row['Clicks_D'] else 0
        cost = float(row['Total_Cost']) if row['Total_Cost'] else 0
        conversions = float(row['Total_Conversions']) if row['Total_Conversions'] else 0
        roas = float(row['ROAS']) if row['ROAS'] else 0
        avgcpc = float(row['CPC']) if row['CPC'] else 0
        conversion_rate = float(row['Conversion_Rate']) if row['Conversion_Rate'] else 0

        # Calculate revenue from ROAS and cost
        revenue = cost * roas if roas > 0 else 0

        record = {
            'campaign': row['Campaign'],
            'clicks': clicks,
            'ctr': ctr,
            'cost': cost,
            'conversions': conversions,
            'roas': roas,
            'avgcpc': avgcpc,
            'revenue': revenue,
            'engagementrate': conversion_rate
        }

        batch.append(record)

        # Insert in batches of 100
        if len(batch) >= 100:
            supabase.table('campaigns').insert(batch).execute()
            print(f"Inserted {len(batch)} records...")
            batch = []

    # Insert remaining records
    if batch:
        supabase.table('campaigns').insert(batch).execute()
        print(f"Inserted {len(batch)} records...")

print("Campaign data import complete!")

# Verify the import
result = supabase.table('campaigns').select('*', count='exact').execute()
print(f"Total campaigns in database: {result.count}")

# Show sample stats
stats = supabase.table('campaigns').select('*').execute()
total_clicks = sum(c['clicks'] for c in stats.data)
total_cost = sum(c['cost'] for c in stats.data)
total_conversions = sum(c['conversions'] for c in stats.data)
avg_ctr = sum(c['ctr'] for c in stats.data) / len(stats.data) if stats.data else 0

print(f"\nCampaign Statistics:")
print(f"Total Clicks: {total_clicks:,}")
print(f"Total Cost: €{total_cost:,.2f}")
print(f"Total Conversions: {total_conversions:,.2f}")
print(f"Average CTR: {avg_ctr:.2f}%")
