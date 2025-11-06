import { createClient } from '@supabase/supabase-js';
import { createReadStream } from 'fs';
import { parse } from 'csv-parse';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Sheet type mappings based on column presence
const SHEET_TYPE_MAPPINGS = {
  campaigns: {
    'AvgEngagement>GlobalAvg_True': ['global_avg_engagement'],
    'Lower Expend Trend than 500': ['min_expenseindex'],
    'AvgEngagement>GlobalAvg_False': ['global_avg_engagement'],
    'AvgCost>GlobalAvg_True': ['global_avg_cost'],
    'Aggregations': ['total_cost', 'total_ctr', 'avg_conversions'],
    'AvgCost>GlobalAvg_False': ['global_avg_cost'],
    'ROAS': ['roas'],
    'Higher Expend Trend than 500': ['max_expenseindex'],
    'Page_Engagement_Trend': ['max_expenseindex']
  },
  ads: {
    'AvgEngagement>Global_Avg_True': ['global_avg_engagements'],
    'Lower Expend Trend than 500': ['min_expenseindex'],
    'AvgEngagement>Global_Avg_False': ['global_avg_engagements'],
    'AvgCost>GlobalAvg_True': ['global_avg_cost'],
    'Aggregation': ['total_cost', 'total_convvalue'],
    'AvgCost>GlobalAvg_False': ['global_avg_cost'],
    'ROAS': ['roas'],
    'Higher Expend Trend than 500': ['max_expenseindex']
  },
  locations: {
    'Lower Expend Trend than 500': ['min_expenseindex'],
    'AvgCost>GlobalAvg_True': ['global_avg_cost'],
    'Aggregation': ['total_cost', 'max_ctr'],
    'AvgCost>GlobalAvg_False': ['global_avg_cost'],
    'ROAS': ['roas'],
    'Higher Expend Trend than 500': ['max_expenseindex']
  },
  keywords: {
    'Lower Expend Trend than 500': ['min_expenseindex'],
    'AvgCost>GlobalAvg_True': ['global_avg_cost'],
    'Aggregations': ['total_cost', 'max_ctr'],
    'AvgCost>GlobalAvg_False': ['global_avg_cost'],
    'ROAS': ['roas'],
    'Higher Expend Trend than 500': ['max_expenseindex'],
    'AvgEngagement>GlobalAvg_False': ['global_avg_engagement_rate'],
    'AvgEngagement>GlobalAvg_True': ['global_avg_engagement_rate']
  }
};

function determineSheetTypes(row, tableType) {
  const sheetTypes = [];
  const mappings = SHEET_TYPE_MAPPINGS[tableType];

  for (const [sheetType, requiredColumns] of Object.entries(mappings)) {
    const hasAllColumns = requiredColumns.every(col => {
      const value = row[col];
      return value !== undefined && value !== null && value !== '';
    });

    if (hasAllColumns) {
      sheetTypes.push(sheetType);
    }
  }

  return sheetTypes;
}

function parseNumeric(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? null : parsed;
}

function parseInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number.parseInt(value);
  return isNaN(parsed) ? null : parsed;
}

async function parseCsvToArray(filePath) {
  return new Promise((resolve, reject) => {
    const records = [];
    createReadStream(filePath)
      .pipe(parse({ columns: true, skip_empty_lines: true, trim: true }))
      .on('data', (data) => records.push(data))
      .on('end', () => resolve(records))
      .on('error', reject);
  });
}

async function importCampaigns() {
  console.log('\n📊 Importing Campaign Report...');

  const records = await parseCsvToArray('./data/Campaign-Report_Insight.csv');
  const campaigns = [];

  for (const row of records) {
    if (!row.Campaign) continue;

    const campaign = {
      campaign_id: row.CampaignID_B || null,
      campaign: row.Campaign,
      clicks: parseInt(row.Clicks_B),
      cost: parseNumeric(row.Cost_B),
      avgcost: parseNumeric(row.Avgcost_B),
      convvalue: parseNumeric(row.Convvalue_B),
      interactions: parseInt(row.Interactions_B),
      interactionrate: parseNumeric(row.Interactionrate_B),
      engagements: parseInt(row.Engagements_B),
      engagementrate: parseNumeric(row.Engagementrate_B),
      ctr: parseNumeric(row.CTR_B),
      conversions: parseNumeric(row.Conversions_B),
      revenue: parseNumeric(row.Revenue_B),
      avgcpc: parseNumeric(row.AvgCPC_B),
      global_average: parseNumeric(row.Global_Average),
      global_avg_engagement: parseNumeric(row.Global_Avg_Engagement),
      global_avg_cost: parseNumeric(row.Global_Avg_Cost),
      total_cost: parseNumeric(row.Total_Cost),
      total_ctr: parseNumeric(row.Total_CTR),
      avg_conversions: parseNumeric(row.Avg_Conversions),
      roas: parseNumeric(row.ROAS),
      min_expenseindex: parseNumeric(row.Min_ExpenseIndex),
      max_expenseindex: parseNumeric(row.Max_ExpenseIndex),
      sheet_types: determineSheetTypes({
        global_avg_engagement: row.Global_Avg_Engagement,
        min_expenseindex: row.Min_ExpenseIndex,
        global_avg_cost: row.Global_Avg_Cost,
        total_cost: row.Total_Cost,
        total_ctr: row.Total_CTR,
        avg_conversions: row.Avg_Conversions,
        roas: row.ROAS,
        max_expenseindex: row.Max_ExpenseIndex
      }, 'campaigns')
    };

    campaigns.push(campaign);
  }

  // Batch insert
  const batchSize = 500;
  for (let i = 0; i < campaigns.length; i += batchSize) {
    const batch = campaigns.slice(i, i + batchSize);
    const { error } = await supabase.from('campaigns').insert(batch);
    if (error) {
      console.error('Error inserting campaigns:', error);
      throw error;
    }
  }

  console.log(`✅ Imported ${campaigns.length} campaigns`);
}

async function importAds() {
  console.log('\n📊 Importing Ad Report...');

  const records = await parseCsvToArray('./data/Ad-Report_Insight.csv');
  const ads = [];

  for (const row of records) {
    if (!row.Campaign) continue;

    const ad = {
      campaign_id: row.Campaign_ID_D || null,
      campaign: row.Campaign,
      ad_id: row.Ad_ID_D || null,
      ad_name: row.Ad_name_D || null,
      ad_group_id: row.Ad_group_ID_D || null,
      ad_group: row.Ad_group_D || null,
      cost: parseNumeric(row.Cost_D),
      avg_cost: parseNumeric(row.Avg_cost_D),
      conv_value: parseNumeric(row.Conv_value_D),
      interactions: parseInt(row.Interactions_D),
      interaction_rate: parseNumeric(row.Interaction_rate_D),
      engagements: parseInt(row.Engagements_D),
      engagement_rate: parseNumeric(row.Engagement_rate_D),
      ctr: parseNumeric(row.CTR_D),
      conversions: parseNumeric(row.Conversions_2_D),
      conversions_by_conv_time: parseNumeric(row.Conversions_by_conv_time_D),
      revenue: parseNumeric(row.Revenue_D),
      impressions: parseInt(row.Impr_D),
      clicks: parseInt(row.Clicks_D),
      final_url: row.Final_URL_D || null,
      global_average: parseNumeric(row.Global_Average),
      global_avg_engagements: parseNumeric(row.Global_Avg_Engagements),
      global_avg_cost: parseNumeric(row.Global_Avg_Cost),
      total_cost: parseNumeric(row.Total_Cost),
      total_convvalue: parseNumeric(row.Total_ConvValue),
      total_interactions: parseInt(row.Total_Interactions),
      total_conversions: parseNumeric(row.Total_Conversions),
      roas: parseNumeric(row.ROAS),
      min_expenseindex: parseNumeric(row.Min_ExpenseIndex),
      max_expenseindex: parseNumeric(row.Max_ExpenseIndex),
      sheet_types: determineSheetTypes({
        global_avg_engagements: row.Global_Avg_Engagements,
        min_expenseindex: row.Min_ExpenseIndex,
        global_avg_cost: row.Global_Avg_Cost,
        total_cost: row.Total_Cost,
        total_convvalue: row.Total_ConvValue,
        roas: row.ROAS,
        max_expenseindex: row.Max_ExpenseIndex
      }, 'ads')
    };

    ads.push(ad);
  }

  // Batch insert
  const batchSize = 500;
  for (let i = 0; i < ads.length; i += batchSize) {
    const batch = ads.slice(i, i + batchSize);
    const { error } = await supabase.from('ads').insert(batch);
    if (error) {
      console.error('Error inserting ads:', error);
      throw error;
    }
  }

  console.log(`✅ Imported ${ads.length} ads`);
}

async function importLocations() {
  console.log('\n📊 Importing Location Report...');

  const records = await parseCsvToArray('./data/Location-Report_Insight.csv');
  const locations = [];

  for (const row of records) {
    if (!row.Location_C) continue;

    const location = {
      location: row.Location_C,
      campaign: row.Campaign || null,
      adgroup: row.Adgroup_C || null,
      cost: parseNumeric(row.Cost_C),
      clicks: parseInt(row.Clicks_C),
      avgcost: parseNumeric(row.Avgcost_C),
      convvalue: parseNumeric(row.Convvalue_C),
      interactions: parseInt(row.Interactions_C),
      interactionrate: parseNumeric(row.Interactionrate_C),
      ctr: parseNumeric(row.CTR_C),
      conversions: parseNumeric(row.Conversions_C),
      avgcpc: parseNumeric(row.AvgCPC_C),
      global_average: parseNumeric(row.Global_Average),
      global_avg_cost: parseNumeric(row.Global_Avg_Cost),
      total_cost: parseNumeric(row.Total_Cost),
      max_ctr: parseNumeric(row.Max_CTR),
      max_conversions: parseNumeric(row.Max_Conversions),
      roas: parseNumeric(row.ROAS),
      min_expenseindex: parseNumeric(row.Min_ExpenseIndex),
      max_expenseindex: parseNumeric(row.Max_ExpenseIndex),
      sheet_types: determineSheetTypes({
        min_expenseindex: row.Min_ExpenseIndex,
        global_avg_cost: row.Global_Avg_Cost,
        total_cost: row.Total_Cost,
        max_ctr: row.Max_CTR,
        roas: row.ROAS,
        max_expenseindex: row.Max_ExpenseIndex
      }, 'locations')
    };

    locations.push(location);
  }

  // Batch insert
  const batchSize = 500;
  for (let i = 0; i < locations.length; i += batchSize) {
    const batch = locations.slice(i, i + batchSize);
    const { error } = await supabase.from('locations').insert(batch);
    if (error) {
      console.error('Error inserting locations:', error);
      throw error;
    }
  }

  console.log(`✅ Imported ${locations.length} locations`);
}

async function importKeywords() {
  console.log('\n📊 Importing Keyword Report...');

  const records = await parseCsvToArray('./data/Keyword-Report_Insight.csv');
  const keywords = [];

  for (const row of records) {
    const keyword = {
      keyword_id: row.KeywordID_A || null,
      keyword: row.Keyword_A || null,
      campaign_id: row.CampaignID_A || null,
      campaign: row.Campaign || null,
      location: row.Location_C || null,
      adgroup: row.Adgroup_C || null,
      cost: parseNumeric(row.Cost_C || row.Cost_A),
      avgcost: parseNumeric(row.Avgcost_C || row.Avgcost_A),
      convvalue: parseNumeric(row.Convvalue_C || row.Convvalue_A),
      interactions: parseInt(row.Interactions_C || row.Interactions_A),
      interactionrate: parseNumeric(row.Interactionrate_C || row.Interactionrate_A),
      engagements: parseInt(row.Engagements_A),
      engagementrate: parseNumeric(row.Engagementrate_A),
      ctr: parseNumeric(row.CTR_C || row.CTR_A),
      conversions: parseNumeric(row.Conversions_C || row.Conversions_A),
      revenue: parseNumeric(row.Revenue_A),
      clicks: parseInt(row.Clicks_C || row.Clicks_A),
      global_average: parseNumeric(row.Global_Average),
      global_avg_engagement_rate: parseNumeric(row.Global_Avg_Engagement_Rate),
      global_avg_cost: parseNumeric(row.Global_Avg_Cost),
      total_cost: parseNumeric(row.Total_Cost),
      max_ctr: parseNumeric(row.Max_CTR),
      max_conversions: parseNumeric(row.Max_Conversions),
      avgcpc: parseNumeric(row.AvgCPC_C),
      roas: parseNumeric(row.ROAS),
      min_expenseindex: parseNumeric(row.Min_ExpenseIndex),
      max_expenseindex: parseNumeric(row.Max_ExpenseIndex),
      sheet_types: determineSheetTypes({
        min_expenseindex: row.Min_ExpenseIndex,
        global_avg_cost: row.Global_Avg_Cost,
        total_cost: row.Total_Cost,
        max_ctr: row.Max_CTR,
        roas: row.ROAS,
        max_expenseindex: row.Max_ExpenseIndex,
        global_avg_engagement_rate: row.Global_Avg_Engagement_Rate
      }, 'keywords')
    };

    keywords.push(keyword);
  }

  // Batch insert
  const batchSize = 500;
  for (let i = 0; i < keywords.length; i += batchSize) {
    const batch = keywords.slice(i, i + batchSize);
    const { error } = await supabase.from('keywords').insert(batch);
    if (error) {
      console.error('Error inserting keywords:', error);
      throw error;
    }
  }

  console.log(`✅ Imported ${keywords.length} keywords`);
}

async function verifyImport() {
  console.log('\n🔍 Verifying import...\n');

  const tables = ['campaigns', 'ads', 'locations', 'keywords'];

  for (const table of tables) {
    const { data, error } = await supabase
      .from(table)
      .select('sheet_types', { count: 'exact' });

    if (error) {
      console.error(`Error checking ${table}:`, error);
      continue;
    }

    // Get unique sheet types
    const sheetTypesSet = new Set();
    data?.forEach(row => {
      row.sheet_types?.forEach(type => sheetTypesSet.add(type));
    });

    console.log(`${table.toUpperCase()}:`);
    console.log(`  Total records: ${data?.length || 0}`);
    console.log(`  Sheet types found: ${Array.from(sheetTypesSet).join(', ')}`);
    console.log('');
  }
}

async function main() {
  try {
    console.log('🚀 Starting import process...\n');

    await importCampaigns();
    await importAds();
    await importLocations();
    await importKeywords();
    await verifyImport();

    console.log('✅ Import completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  }
}

main();
