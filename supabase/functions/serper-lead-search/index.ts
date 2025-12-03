import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.79.0";

const SERPER_API_KEY = Deno.env.get("SERPER_API_KEY");

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface LeadSearchRequest {
    csvData: any[];
    category: string;
    subcategory: string;
    searchQuery?: string;
    datasheetId?: string;
}

interface SerperResult {
    title: string;
    link: string;
    snippet: string;
    position: number;
    source?: string;
}

interface LeadContact {
    name: string;
    title: string;
    company: string;
    email: string;
    linkedin_url: string;
    discussion_url: string;
    snippet: string;
    platform: string;
    intent_score: number;
}

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        if (!SERPER_API_KEY) {
            throw new Error("SERPER_API_KEY is not configured");
        }

        const { csvData, category, subcategory, searchQuery, datasheetId }: LeadSearchRequest = await req.json();

        if (!csvData || csvData.length === 0) {
            throw new Error("No CSV data provided");
        }

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        // Extract keywords/brands from CSV data
        const extractedTerms = extractSearchTerms(csvData, category);

        // Use custom search query if provided, otherwise use extracted terms
        const searchTerms = searchQuery ? [searchQuery] : extractedTerms.slice(0, 5);

        console.log('Searching for terms:', searchTerms);

        // Search across multiple platforms
        const platforms = ['linkedin.com', 'reddit.com', 'quora.com'];
        const allLeads: LeadContact[] = [];

        for (const term of searchTerms) {
            for (const platform of platforms) {
                const query = `site:${platform} ${term}`;

                try {
                    const results = await searchSerper(query);

                    for (const result of results) {
                        const contact = extractContactInfo(result, platform);
                        allLeads.push(contact);
                    }
                } catch (error) {
                    console.error(`Error searching ${platform} for ${term}:`, error);
                }

                // Small delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 200));
            }
        }

        // Remove duplicates and limit results
        const uniqueLeads = deduplicateLeads(allLeads).slice(0, 50);

        // Store leads in database
        for (const lead of uniqueLeads) {
            try {
                await supabase.from('lead_contacts').insert({
                    category,
                    subcategory,
                    datasheet_id: datasheetId || null,
                    platform: lead.platform,
                    name: lead.name,
                    title: lead.title,
                    company: lead.company,
                    email: lead.email,
                    linkedin_url: lead.linkedin_url,
                    discussion_url: lead.discussion_url,
                    snippet: lead.snippet,
                    intent_score: lead.intent_score
                });
            } catch (error) {
                console.error('Error storing lead:', error);
            }
        }

        return new Response(
            JSON.stringify({
                success: true,
                leads: uniqueLeads,
                searchTerms,
                totalResults: uniqueLeads.length
            }),
            {
                headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                },
            }
        );
    } catch (error) {
        console.error('Error in serper-lead-search:', error);
        return new Response(
            JSON.stringify({
                success: false,
                error: error.message || 'An error occurred while searching for leads'
            }),
            {
                status: 500,
                headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                },
            }
        );
    }
});

function extractContactInfo(result: SerperResult, platform: string): LeadContact {
    const platformName = getPlatformName(platform);
    let name = '';
    let title = '';
    let company = '';
    let email = '';
    let linkedinUrl = '';

    // Extract info based on platform
    if (platformName === 'LinkedIn') {
        // Extract name from LinkedIn title (usually format: "Name - Title at Company | LinkedIn")
        const titleMatch = result.title.match(/^([^-|]+)/);
        if (titleMatch) {
            name = titleMatch[1].trim().replace(' | LinkedIn', '');
        }

        // Extract title and company from title or snippet
        const jobMatch = result.title.match(/-\s*([^|]+)\s*at\s*([^|]+)/i) ||
            result.snippet.match(/([\w\s]+)\s+at\s+([\w\s&,.-]+)/i);
        if (jobMatch) {
            title = jobMatch[1].trim();
            company = jobMatch[2].trim().replace(' | LinkedIn', '');
        }

        linkedinUrl = result.link;
    } else if (platformName === 'Reddit') {
        // Reddit: Extract username from URL or title
        const userMatch = result.link.match(/\/u(?:ser)?\/([^\/]+)/);
        if (userMatch) {
            name = `u/${userMatch[1]}`;
        }
    } else if (platformName === 'Quora') {
        // Quora: Extract from profile links
        const profileMatch = result.link.match(/profile\/([^\/]+)/);
        if (profileMatch) {
            name = profileMatch[1].replace(/-/g, ' ');
        }
    }

    // Calculate intent score based on keywords in snippet
    const intentScore = calculateIntentScore(result.snippet);

    return {
        name: name || 'Unknown',
        title: title || '',
        company: company || '',
        email: email,
        linkedin_url: linkedinUrl,
        discussion_url: result.link,
        snippet: result.snippet.substring(0, 500),
        platform: platformName,
        intent_score: intentScore
    };
}

function calculateIntentScore(text: string): number {
    const highIntentKeywords = ['looking for', 'need', 'searching', 'recommend', 'buy', 'purchase', 'solution', 'help', 'problem'];
    const mediumIntentKeywords = ['interested', 'considering', 'thinking about', 'anyone use', 'reviews'];

    let score = 5;
    const lowerText = text.toLowerCase();

    for (const keyword of highIntentKeywords) {
        if (lowerText.includes(keyword)) {
            score += 1.5;
        }
    }

    for (const keyword of mediumIntentKeywords) {
        if (lowerText.includes(keyword)) {
            score += 0.5;
        }
    }

    return Math.min(Math.round(score * 10) / 10, 10);
}

function extractSearchTerms(csvData: any[], category: string): string[] {
    const terms = new Set<string>();

    // Extract relevant fields based on category
    csvData.forEach(row => {
        if (category === 'Campaign' && row.Campaign) {
            terms.add(row.Campaign);
        } else if (category === 'Keyword' && row.Keyword_A) {
            // Clean up the keyword - remove brackets and quotes
            let keyword = row.Keyword_A.toString().replace(/[\[\]"]/g, '').trim();
            if (keyword && keyword.length > 2) {
                terms.add(`Infineon ${keyword}`);
            }
        } else if (category === 'Ad' && row.Ad_Name) {
            terms.add(row.Ad_Name);
        } else if (category === 'Location' && row.Location) {
            terms.add(row.Location);
        }
    });

    return Array.from(terms).filter(term => term && term.length > 2);
}

async function searchSerper(query: string): Promise<SerperResult[]> {
    const response = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
            'X-API-KEY': SERPER_API_KEY!,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            q: query,
            num: 10
        })
    });

    if (!response.ok) {
        throw new Error(`Serper API error: ${response.status}`);
    }

    const data = await response.json();
    return data.organic || [];
}

function getPlatformName(domain: string): string {
    if (domain.includes('linkedin')) return 'LinkedIn';
    if (domain.includes('reddit')) return 'Reddit';
    if (domain.includes('quora')) return 'Quora';
    return 'Other';
}

function deduplicateLeads(leads: LeadContact[]): LeadContact[] {
    const seen = new Set<string>();
    return leads.filter(lead => {
        if (seen.has(lead.discussion_url)) {
            return false;
        }
        seen.add(lead.discussion_url);
        return true;
    });
}
