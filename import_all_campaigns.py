#!/usr/bin/env python3
import csv
import os
from supabase import create_client

supabase_url = os.getenv('VITE_SUPABASE_URL')
supabase_key = os.getenv('VITE_SUPABASE_ANON_KEY')

if not supabase_url or not supabase_key:
    print("Error: Supabase credentials not found")
    exit(1)

supabase = create_client(supabase_url, supabase_key)

def parse_percentage(value):
    if not value or value == '' or value == '--':
        return 0
    return float(str(value).replace('%', ''))

def parse_number(value):
    if not value or value == '' or value == '--':
        return 0
    try:
        return float(str(value).replace(',', ''))
    except:
        return 0

# Delete existing campaigns
print("Clearing existing campaigns...")
supabase.table('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000').execute()

# Import from Higher_Expense_Trend_Than500.csv - this has the most comprehensive data
print("Importing campaigns from Higher_Expense_Trend_Than500.csv...")
campaigns_dict = {}

with open('data/Campaign/Higher_Expense_Trend_Than500.csv', 'r', encoding='utf-8') as file:
    reader = csv.DictReader(file)
    for row in reader:
        campaign_name = row.get('Campaign', '').strip()
        if not campaign_name or campaign_name == '':
            continue

        campaigns_dict[campaign_name] = {
            'campaign': campaign_name,
            'campaign_id': row.get('CampaignID_B', ''),
            'clicks': int(parse_number(row.get('Clicks_B', '0'))),
            'cost': parse_number(row.get('Cost_B', '0')),
            'avgcost': parse_number(row.get('Avgcost_B', '0')),
            'convvalue': parse_number(row.get('Convvalue_B', '0')),
            'interactions': int(parse_number(row.get('Interactions_B', '0'))),
            'interactionrate': parse_percentage(row.get('Interactionrate_B', '0')),
            'engagements': int(parse_number(row.get('Engagements_B', '0'))),
            'engagementrate': parse_percentage(row.get('Engagementrate_B', '0')),
            'ctr': parse_percentage(row.get('CTR_B', '0')),
            'conversions': parse_number(row.get('Conversions_B', '0')),
            'revenue': parse_number(row.get('Revenue_B', '0')),
            'avgcpc': parse_number(row.get('AvgCPC_B', '0')),
        }

print(f"Loaded {len(campaigns_dict)} campaigns from Higher_Expense_Trend file")

# Merge data from ROAS.csv to add ROAS field
print("Merging ROAS data...")
with open('data/Campaign/ROAS.csv', 'r', encoding='utf-8') as file:
    reader = csv.DictReader(file)
    for row in reader:
        campaign_name = row.get('Campaign', '').strip()
        if campaign_name and campaign_name in campaigns_dict:
            campaigns_dict[campaign_name]['roas'] = parse_number(row.get('ROAS', '0'))

# Insert into database
print("Inserting campaigns into database...")
batch = []
count = 0

for campaign in campaigns_dict.values():
    batch.append(campaign)
    count += 1

    if len(batch) >= 100:
        supabase.table('campaigns').insert(batch).execute()
        print(f"Inserted {count} campaigns...")
        batch = []

if batch:
    supabase.table('campaigns').insert(batch).execute()
    print(f"Inserted final {len(batch)} campaigns...")

print(f"\nTotal campaigns imported: {count}")

# Verify
result = supabase.table('campaigns').select('*').execute()
total_clicks = sum(c['clicks'] for c in result.data)
total_cost = sum(c['cost'] for c in result.data)
total_conversions = sum(c['conversions'] for c in result.data)
avg_ctr = sum(c['ctr'] for c in result.data) / len(result.data) if result.data else 0

print(f"\nCampaign Statistics:")
print(f"Total Campaigns: {len(result.data)}")
print(f"Total Clicks: {total_clicks:,}")
print(f"Total Cost: €{total_cost:,.2f}")
print(f"Total Conversions: {total_conversions:,.2f}")
print(f"Average CTR: {avg_ctr:.2f}%")
