/*
  # Lead Generation Enhancement Tables

  1. New Tables
    - `product_datasheets`
      - `id` (uuid, primary key)
      - `category` (text) - Ad, Campaign, Keyword, Location
      - `subcategory` (text) - ROAS, AvgCost, etc.
      - `product_name` (text) - Name of the product/asset
      - `description` (text) - Product description
      - `features` (jsonb) - Product features array
      - `target_market` (text) - Target market description
      - `business_value` (text) - Business value proposition
      - `competitive_advantages` (jsonb) - Array of competitive advantages
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `sales_assets`
      - `id` (uuid, primary key)
      - `datasheet_id` (uuid, foreign key to product_datasheets)
      - `asset_type` (text) - flyer, brochure, presentation, etc.
      - `title` (text)
      - `content` (jsonb) - Generated content with sections
      - `created_at` (timestamptz)
    
    - `competitive_intelligence`
      - `id` (uuid, primary key)
      - `datasheet_id` (uuid, foreign key to product_datasheets)
      - `competitor_name` (text)
      - `strengths` (jsonb) - Array of competitor strengths
      - `weaknesses` (jsonb) - Array of competitor weaknesses
      - `market_position` (text)
      - `our_advantages` (jsonb) - How we're better
      - `recommendations` (text)
      - `created_at` (timestamptz)
    
    - `lead_contacts`
      - `id` (uuid, primary key)
      - `category` (text)
      - `subcategory` (text)
      - `datasheet_id` (uuid, nullable foreign key)
      - `platform` (text) - LinkedIn, Reddit, Quora
      - `name` (text) - Contact name
      - `title` (text) - Job title
      - `company` (text) - Company name
      - `email` (text) - Email if available
      - `linkedin_url` (text)
      - `discussion_url` (text) - Original post/thread URL
      - `snippet` (text) - Context from discussion
      - `intent_score` (numeric) - Purchase intent score 1-10
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their data
*/

CREATE TABLE IF NOT EXISTS product_datasheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  subcategory text NOT NULL,
  product_name text NOT NULL,
  description text DEFAULT '',
  features jsonb DEFAULT '[]'::jsonb,
  target_market text DEFAULT '',
  business_value text DEFAULT '',
  competitive_advantages jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  datasheet_id uuid REFERENCES product_datasheets(id) ON DELETE CASCADE,
  asset_type text NOT NULL DEFAULT 'flyer',
  title text NOT NULL,
  content jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS competitive_intelligence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  datasheet_id uuid REFERENCES product_datasheets(id) ON DELETE CASCADE,
  competitor_name text NOT NULL,
  strengths jsonb DEFAULT '[]'::jsonb,
  weaknesses jsonb DEFAULT '[]'::jsonb,
  market_position text DEFAULT '',
  our_advantages jsonb DEFAULT '[]'::jsonb,
  recommendations text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  subcategory text NOT NULL,
  datasheet_id uuid REFERENCES product_datasheets(id) ON DELETE SET NULL,
  platform text NOT NULL,
  name text DEFAULT '',
  title text DEFAULT '',
  company text DEFAULT '',
  email text DEFAULT '',
  linkedin_url text DEFAULT '',
  discussion_url text NOT NULL,
  snippet text DEFAULT '',
  intent_score numeric DEFAULT 5,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE product_datasheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitive_intelligence ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_contacts ENABLE ROW LEVEL SECURITY;

-- Policies for product_datasheets
CREATE POLICY "Anyone can view product datasheets"
  ON product_datasheets FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert product datasheets"
  ON product_datasheets FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update product datasheets"
  ON product_datasheets FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete product datasheets"
  ON product_datasheets FOR DELETE
  TO authenticated
  USING (true);

-- Policies for sales_assets
CREATE POLICY "Authenticated users can view sales assets"
  ON sales_assets FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert sales assets"
  ON sales_assets FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update sales assets"
  ON sales_assets FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete sales assets"
  ON sales_assets FOR DELETE
  TO authenticated
  USING (true);

-- Policies for competitive_intelligence
CREATE POLICY "Authenticated users can view competitive intelligence"
  ON competitive_intelligence FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert competitive intelligence"
  ON competitive_intelligence FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update competitive intelligence"
  ON competitive_intelligence FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete competitive intelligence"
  ON competitive_intelligence FOR DELETE
  TO authenticated
  USING (true);

-- Policies for lead_contacts
CREATE POLICY "Authenticated users can view lead contacts"
  ON lead_contacts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert lead contacts"
  ON lead_contacts FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update lead contacts"
  ON lead_contacts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete lead contacts"
  ON lead_contacts FOR DELETE
  TO authenticated
  USING (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_product_datasheets_category ON product_datasheets(category, subcategory);
CREATE INDEX IF NOT EXISTS idx_sales_assets_datasheet ON sales_assets(datasheet_id);
CREATE INDEX IF NOT EXISTS idx_competitive_intelligence_datasheet ON competitive_intelligence(datasheet_id);
CREATE INDEX IF NOT EXISTS idx_lead_contacts_category ON lead_contacts(category, subcategory);
CREATE INDEX IF NOT EXISTS idx_lead_contacts_datasheet ON lead_contacts(datasheet_id);