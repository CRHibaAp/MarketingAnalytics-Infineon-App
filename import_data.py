#!/usr/bin/env python3
import csv
import os
from supabase import create_client

supabase_url = os.getenv('VITE_SUPABASE_URL')
supabase_key = os.getenv('VITE_SUPABASE_ANON_KEY')

if not supabase_url or not supabase_key:
    print("Error: Supabase credentials not found in environment variables")
    exit(1)

supabase = create_client(supabase_url, supabase_key)


def parse_percentage(value):
    if not value or value == '':
        return 0
    return float(value.replace('%', ''))


def parse_number(value):
    if not value or value == '':
        return 0
    try:
        return float(value.replace(',', ''))
    except:
        return 0


def import_locations():
    print("Importing location data...")
    with open('data/Location-Report_Insight.csv', 'r', encoding='utf-8') as file:
        reader = csv.DictReader(file)
        batch = []
        count = 0

        for row in reader:
            if not row.get('Campaign'):
                continue

            batch.append({
                'location': row.get('Location_C', ''),
                'campaign_name': row.get('Campaign', ''),
                'adgroup': row.get('Adgroup_C', '--'),
                'cost': parse_number(row.get('Cost_C', '0')),
                'clicks': int(parse_number(row.get('Clicks_C', '0'))),
                'avg_cost': parse_number(row.get('Avgcost_C', '0')),
                'conv_value': parse_number(row.get('Convvalue_C', '0')),
                'interactions': int(parse_number(row.get('Interactions_C', '0'))),
                'interaction_rate': parse_percentage(row.get('Interactionrate_C', '0')),
                'ctr': parse_percentage(row.get('CTR_C', '0')),
                'conversions': parse_number(row.get('Conversions_C', '0')),
                'avg_cpc': parse_number(row.get('AvgCPC_C', '0')),
                'expense_index': parse_number(row.get('Min_ExpenseIndex', '0'))
            })

            count += 1
            if len(batch) >= 100:
                try:
                    supabase.table('locations').insert(batch).execute()
                    print(f"Inserted {count} location records")
                    batch = []
                except Exception as e:
                    print(f"Error inserting locations: {e}")

        if batch:
            try:
                supabase.table('locations').insert(batch).execute()
                print(f"Inserted final {len(batch)} location records")
            except Exception as e:
                print(f"Error inserting final locations: {e}")

    print(f"Total locations imported: {count}")


def import_ads():
    print("Importing ad data...")
    with open('data/Ad-Report_Insight.csv', 'r', encoding='utf-8') as file:
        reader = csv.DictReader(file)
        batch = []
        count = 0

        for row in reader:
            if not row.get('Campaign'):
                continue

            batch.append({
                'campaign_id': row.get('Campaign_ID_D', ''),
                'campaign_name': row.get('Campaign', ''),
                'ad_id': row.get('Ad_ID_D', ''),
                'ad_name': row.get('Ad_name_D', '--'),
                'ad_group_id': row.get('Ad_group_ID_D', ''),
                'ad_group': row.get('Ad_group_D', ''),
                'cost': parse_number(row.get('Cost_D', '0')),
                'avg_cost': parse_number(row.get('Avg_cost_D', '0')),
                'conv_value': parse_number(row.get('Conv_value_D', '0')),
                'interactions': int(parse_number(row.get('Interactions_D', '0'))),
                'interaction_rate': parse_percentage(row.get('Interaction_rate_D', '0')),
                'engagements': int(parse_number(row.get('Engagements_D', '0'))),
                'engagement_rate': parse_percentage(row.get('Engagement_rate_D', '0')),
                'ctr': parse_percentage(row.get('CTR_D', '0')),
                'conversions': parse_number(row.get('Conversions_2_D', '0')),
                'revenue': parse_number(row.get('Revenue_D', '0')),
                'impressions': int(parse_number(row.get('Impr_D', '0'))),
                'clicks': int(parse_number(row.get('Clicks_D', '0'))),
                'final_url': row.get('Final_URL_D', '')
            })

            count += 1
            if len(batch) >= 100:
                try:
                    supabase.table('ads').insert(batch).execute()
                    print(f"Inserted {count} ad records")
                    batch = []
                except Exception as e:
                    print(f"Error inserting ads: {e}")

        if batch:
            try:
                supabase.table('ads').insert(batch).execute()
                print(f"Inserted final {len(batch)} ad records")
            except Exception as e:
                print(f"Error inserting final ads: {e}")

    print(f"Total ads imported: {count}")


def import_campaigns():
    print("Importing campaign data...")
    with open('data/Campaign-Report_Insight.csv', 'r', encoding='utf-8') as file:
        reader = csv.DictReader(file)
        batch = []
        count = 0

        for row in reader:
            if not row.get('Campaign'):
                continue

            batch.append({
                'campaign_id': row.get('CampaignID_B', ''),
                'campaign_name': row.get('Campaign', ''),
                'clicks': int(parse_number(row.get('Clicks_B', '0'))),
                'cost': parse_number(row.get('Cost_B', '0')),
                'avg_cost': parse_number(row.get('Avgcost_B', '0')),
                'engagements': int(parse_number(row.get('Engagements_B', '0'))),
                'ctr': parse_percentage(row.get('CTR_B', '0')),
                'expense_index': parse_number(row.get('Max_ExpenseIndex', '0'))
            })

            count += 1
            if len(batch) >= 100:
                try:
                    supabase.table('campaigns').insert(batch).execute()
                    print(f"Inserted {count} campaign records")
                    batch = []
                except Exception as e:
                    print(f"Error inserting campaigns: {e}")

        if batch:
            try:
                supabase.table('campaigns').insert(batch).execute()
                print(f"Inserted final {len(batch)} campaign records")
            except Exception as e:
                print(f"Error inserting final campaigns: {e}")

    print(f"Total campaigns imported: {count}")


if __name__ == '__main__':
    print("Starting data import...")
    print("=" * 50)

    import_campaigns()
    print()
    import_locations()
    print()
    import_ads()

    print()
    print("=" * 50)
    print("Data import completed!")
