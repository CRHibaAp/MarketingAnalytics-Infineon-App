import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function importCampaigns() {
  console.log('Importing campaigns...');
  const csvContent = fs.readFileSync('./data/Campaign/campaigns_extracted.csv', 'utf-8');
  const records = parse(csvContent, { columns: true, skip_empty_lines: true });

  const campaigns = records.map(r => ({
    campaigns: r.campaigns || '',
    clicks: parseFloat(r.clicks) || 0,
    cost: parseFloat(r.cost) || 0,
    avg_cost: parseFloat(r.avg_cost) || 0,
    conversions: parseFloat(r.conversions) || 0,
    conversion_value: parseFloat(r.conversion_value) || 0,
    interactions: parseFloat(r.interactions) || 0,
    interactions_rate: parseFloat(r.interactions_rate) || 0,
    engagements: parseFloat(r.engagements) || 0,
    engagements_rate: parseFloat(r.engagements_rate) || 0,
    ctr: parseFloat(r.ctr) || 0,
    revenue: parseFloat(r.revenue) || 0,
    avg_cpc: parseFloat(r.avg_cpc) || 0,
    roas: parseFloat(r.roas) || 0,
    roi: parseFloat(r.roi) || 0
  }));

  const batchSize = 100;
  for (let i = 0; i < campaigns.length; i += batchSize) {
    const batch = campaigns.slice(i, i + batchSize);
    const { error } = await supabase.from('campaigns').insert(batch);
    if (error) {
      console.error('Error inserting campaigns:', error);
    } else {
      console.log(`Imported ${Math.min(i + batchSize, campaigns.length)}/${campaigns.length} campaigns`);
    }
  }
  console.log('Campaigns import complete!');
}

async function importLocations() {
  console.log('Importing locations...');
  const csvContent = fs.readFileSync('./data/Location/locations_extracted.csv', 'utf-8');
  const records = parse(csvContent, { columns: true, skip_empty_lines: true });

  const locations = records.map(r => ({
    locations: r.locations || '',
    campaigns: r.campaigns || '',
    cost: parseFloat(r.cost) || 0,
    avg_cost: parseFloat(r.avg_cost) || 0,
    conversions: parseFloat(r.conversions) || 0,
    conversion_value: parseFloat(r.conversion_value) || 0,
    interactions: parseFloat(r.interactions) || 0,
    interactions_rate: parseFloat(r.interactions_rate) || 0,
    ctr: parseFloat(r.ctr) || 0,
    clicks: parseFloat(r.clicks) || 0,
    avg_cpc: parseFloat(r.avg_cpc) || 0,
    roas: parseFloat(r.roas) || 0
  }));

  const batchSize = 100;
  for (let i = 0; i < locations.length; i += batchSize) {
    const batch = locations.slice(i, i + batchSize);
    const { error } = await supabase.from('locations').insert(batch);
    if (error) {
      console.error('Error inserting locations:', error);
    } else {
      console.log(`Imported ${Math.min(i + batchSize, locations.length)}/${locations.length} locations`);
    }
  }
  console.log('Locations import complete!');
}

async function importAds() {
  console.log('Importing ads...');
  const csvContent = fs.readFileSync('./data/Ad/ads_extracted.csv', 'utf-8');
  const records = parse(csvContent, { columns: true, skip_empty_lines: true });

  const ads = records.map(r => ({
    ad_name: r.ad_name || '',
    ad_group: r.ad_group || '',
    campaign: r.campaign || '',
    cost: parseFloat(r.cost) || 0,
    avg_cost: parseFloat(r.avg_cost) || 0,
    conversion: parseFloat(r.conversion) || 0,
    conversion_value: parseFloat(r.conversion_value) || 0,
    interactions: parseFloat(r.interactions) || 0,
    interactions_rate: parseFloat(r.interactions_rate) || 0,
    engagements: parseFloat(r.engagements) || 0,
    engagements_rate: parseFloat(r.engagements_rate) || 0,
    ctr: parseFloat(r.ctr) || 0,
    revenue: parseFloat(r.revenue) || 0,
    roas: parseFloat(r.roas) || 0,
    roi: parseFloat(r.roi) || 0
  }));

  const batchSize = 100;
  for (let i = 0; i < ads.length; i += batchSize) {
    const batch = ads.slice(i, i + batchSize);
    const { error } = await supabase.from('ads').insert(batch);
    if (error) {
      console.error('Error inserting ads:', error);
    } else {
      console.log(`Imported ${Math.min(i + batchSize, ads.length)}/${ads.length} ads`);
    }
  }
  console.log('Ads import complete!');
}

async function importKeywords() {
  console.log('Importing keywords...');
  const csvContent = fs.readFileSync('./data/Keyword/keywords_extracted.csv', 'utf-8');
  const records = parse(csvContent, { columns: true, skip_empty_lines: true });

  const keywords = records.map(r => ({
    keywords: r.keywords || '',
    keywords_id: r.keywords_id || '',
    campaigns: r.campaigns || '',
    cost: parseFloat(r.cost) || 0,
    avg_cost: parseFloat(r.avg_cost) || 0,
    conversions: parseFloat(r.conversions) || 0,
    conversion_value: parseFloat(r.conversion_value) || 0,
    interactions: parseFloat(r.interactions) || 0,
    interactions_rate: parseFloat(r.interactions_rate) || 0,
    engagements: parseFloat(r.engagements) || 0,
    engagements_rate: parseFloat(r.engagements_rate) || 0,
    ctr: parseFloat(r.ctr) || 0,
    revenue: parseFloat(r.revenue) || 0,
    clicks: parseFloat(r.clicks) || 0,
    roas: parseFloat(r.roas) || 0,
    roi: parseFloat(r.roi) || 0
  }));

  const batchSize = 100;
  for (let i = 0; i < keywords.length; i += batchSize) {
    const batch = keywords.slice(i, i + batchSize);
    const { error } = await supabase.from('keywords').insert(batch);
    if (error) {
      console.error('Error inserting keywords:', error);
    } else {
      console.log(`Imported ${Math.min(i + batchSize, keywords.length)}/${keywords.length} keywords`);
    }
  }
  console.log('Keywords import complete!');
}

async function main() {
  console.log('Starting CSV import...');

  try {
    await importCampaigns();
    await importLocations();
    await importAds();
    await importKeywords();

    console.log('\n✅ All data imported successfully!');
  } catch (error) {
    console.error('Error during import:', error);
  }
}

main();
