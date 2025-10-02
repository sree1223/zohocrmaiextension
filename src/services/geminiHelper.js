/**
 * Gemini AI Helper Service
 * Handles AI analysis and content generation for CRM data
 */

export class GeminiHelper {
  static API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
  static API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
  static MODEL = 'gemini-2.0-flash';

  /**
   * Make API call to Gemini
   * @param {string} prompt - The prompt to send
   * @param {object} options - Additional options
   * @returns {Promise<string>} AI response
   */
  static async generateContent(prompt, options = {}) {
    if (!this.API_KEY || this.API_KEY === 'your_gemini_api_key_here') {
      throw new Error('Gemini API key not configured in environment variables');
    }

    try {
      const requestBody = {
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          
        "responseMimeType": "application/json",
          temperature: options.temperature || 0.7,
          maxOutputTokens: options.maxTokens || 1000,
          topP: 0.8,
          topK: 40
        }
      };

      const response = await fetch(`${this.API_BASE_URL}/${this.MODEL}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.API_KEY,
          'Accept': options.responseType === 'json' ? 'application/json' : 'text/plain'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Gemini API error: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('Invalid response from Gemini API');
      }

      const result = data.candidates[0].content.parts[0].text;
      return options.responseType === 'json' ? JSON.parse(result) : result;

    } catch (error) {
      console.error('Gemini API error:', error);
      throw error;
    }
  }

  /**
   * Analyze CRM record data and provide insights
   * @param {object} recordData - CRM record data
   * @param {string} module - CRM module type
   * @returns {Promise<string>} AI analysis
   */
  static async analyzeCrmRecord(recordData, module) {
    const prompt = `
You are a CRM data analyst. Analyze the following ${module} record data and provide actionable insights:

Record Data:
${JSON.stringify(recordData, null, 2)}

Return a JSON object with this exact structure:
{
  "analysis": {
    "keyInsights": [
      {
        "insight": "string",
        "importance": "high/medium/low",
        "confidence": 0.9
      }
    ],
    "nextActions": [
      {
        "action": "string",
        "priority": "high/medium/low",
        "timeline": "string",
        "expectedOutcome": "string"
      }
    ],
    "riskFactors": [
      {
        "risk": "string",
        "severity": "high/medium/low",
        "mitigation": "string",
        "probability": 0.8
      }
    ],
    "opportunities": [
      {
        "opportunity": "string",
        "potential": "high/medium/low",
        "nextSteps": "string",
        "estimatedValue": "string"
      }
    ],
    "dataQuality": {
      "score": 0.9,
      "missingFields": ["string"],
      "improvements": [
        {
          "field": "string",
          "suggestion": "string",
          "priority": "high/medium/low"
        }
      ],
      "completenessScore": 0.8,
      "accuracyScore": 0.9,
      "timelinessScore": 0.7
    }
  },
  "metadata": {
    "analyzedAt": "ISO date string",
    "recordType": "string",
    "overallConfidence": 0.9
  }
}

Rules:
- Provide specific, actionable insights
- Score confidence realistically
- Prioritize items clearly
- Include timelines where relevant
- Use null for missing data`;

    return await this.generateContent(prompt, {
      returnJson: true,
      temperature: 0.3,
      maxTokens: 1500
    });
  }

  /**
   * Generate email content based on CRM data
   * @param {object} recordData - CRM record data
   * @param {string} emailType - Type of email (follow-up, intro, proposal, etc.)
   * @returns {Promise<string>} Generated email content
   */
  static async generateEmail(recordData, emailType = 'follow-up') {
    const prompt = `
Generate a professional ${emailType} email based on this CRM data:

${JSON.stringify(recordData, null, 2)}

Requirements:
- Professional but friendly tone
- Personalized based on available data
- Clear call-to-action
- Concise (under 150 words)
- Ready to send format

Email Type: ${emailType}
    `;

    return await this.generateContent(prompt);
  }

  /**
   * Generate quick task suggestions based on record data
   * @param {object} recordData - CRM record data
   * @param {string} module - CRM module type
   * @returns {Promise<Array>} Array of task suggestions
   */
  static async generateTaskSuggestions(recordData, module) {
    const prompt = `
Based on this ${module} record data, suggest 3-5 specific follow-up tasks:

${JSON.stringify(recordData, null, 2)}

Format as a JSON array of task objects with:
- title: Brief task description
- priority: High/Medium/Low
- dueDate: Suggested timeframe (e.g., "Tomorrow", "Next week", "In 3 days")
- description: Detailed task description

Example format:
[{"title": "Follow up call", "priority": "High", "dueDate": "Tomorrow", "description": "Call to discuss..."}]
    `;

    try {
      const response = await this.generateContent(prompt);
      return JSON.parse(response);
    } catch (error) {
      // Fallback if JSON parsing fails
      return [{
        title: "AI-suggested follow-up",
        priority: "Medium",
        dueDate: "Next week",
        description: response
      }];
    }
  }

  /**
   * Summarize record data in bullet points
   * @param {object} recordData - CRM record data
   * @returns {Promise<string>} Summarized data
   */
  static async summarizeRecord(recordData) {
    const prompt = `
Summarize this CRM record data in clear bullet points:

${JSON.stringify(recordData, null, 2)}

Provide:
• Key contact information
• Important business details
• Current status/stage
• Recent activities (if available)
• Notable data points

Keep it concise and organized.
    `;

    return await this.generateContent(prompt);
  }

  /**
   * Suggest data improvements for incomplete records
   * @param {object} recordData - CRM record data
   * @returns {Promise<string>} Improvement suggestions
   */
  static async suggestDataImprovements(recordData) {
    const prompt = `
Analyze this CRM record for missing or incomplete data and suggest improvements:

${JSON.stringify(recordData, null, 2)}

Identify:
1. Missing critical fields
2. Incomplete information
3. Data quality issues
4. Suggested additional information to collect

Provide actionable recommendations for data enrichment.
    `;

    return await this.generateContent(prompt);
  }

  /**
   * Extract and structure potential leads from webpage content
   * @param {object} pageContent - The webpage content to analyze
   * @returns {Promise<Array>} Array of structured lead data
   */
  static async extractLeadsFromWebpage(pageContent) {
    const prompt = `
You are a lead generation expert. Analyze this webpage content and extract potential business leads, focusing on identifying companies, decision-makers, and business opportunities.

URL: ${pageContent.url}
Title: ${pageContent.title}
Meta Description: ${pageContent.meta?.description || ''}
Meta Keywords: ${pageContent.meta?.keywords || ''}

Page Content:
${pageContent.content}

Extract and structure ALL potential business leads found in this content. For each lead:
1. Look for company names, people names, titles, contact info
2. Identify industry and business context
3. Extract any location or address details
4. Note professional roles and responsibilities
5. Score lead quality based on available information (0.0-1.0)

Format response as a JSON array of lead objects with these fields:
{
  "name": "Person's full name if available",
  "position": "Job title/role",
  "company": "Company name",
  "industry": "Industry/sector",
  "email": "Email if found",
  "phone": "Phone if found",
  "website": "Company website if mentioned",
  "location": "Location/address details",
  "description": "Brief business description",
  "source": "Where in the page this was found",
  "confidence": 0.8 (quality score 0.0-1.0),
  "linkedin": "LinkedIn URL if found"
}

Only include leads where you have high confidence in the data quality. Ensure proper data formatting.
    `;

    try {
      const response = await this.generateContent(prompt);
      return JSON.parse(response);
    } catch (error) {
      console.error('Lead extraction error:', error);
      throw new Error('Failed to extract leads from content: ' + error.message);
    }
  }

  /**
   * Enrich lead data with additional information
   * @param {object} leadData - Basic lead information to enrich
   * @returns {Promise<object>} Enriched lead data
   */
  static async enrichLeadData(leadData) {
    const prompt = `
You are a lead enrichment specialist. Given this basic lead information, provide comprehensive business insights and enriched data:

Original Lead Data:
${JSON.stringify(leadData, null, 2)}

Return a JSON object with this exact structure:
{
  "originalData": {
    // All original lead fields preserved exactly
  },
  "enrichedData": {
    "companyProfile": {
      "industry": { "value": "string", "confidence": 0.9, "source": "string" },
      "size": { "employees": "string", "revenue": "string", "confidence": 0.8 },
      "structure": { "type": "string", "locations": ["string"], "confidence": 0.7 },
      "parentCompany": { "name": "string", "relationship": "string", "confidence": 0.8 },
      "yearsFounded": { "value": "number", "confidence": 0.9 }
    },
    "marketPosition": {
      "segment": { "value": "string", "confidence": 0.8 },
      "competitors": [{ "name": "string", "strength": "string", "confidence": 0.7 }],
      "marketShare": { "value": "string", "confidence": 0.6 },
      "growthStage": { "value": "string", "confidence": 0.7 }
    },
    "technology": {
      "stack": [{ "name": "string", "category": "string", "confidence": 0.8 }],
      "infrastructure": { "type": "string", "details": "string", "confidence": 0.7 },
      "digitalPresence": { "score": 0.8, "platforms": ["string"], "confidence": 0.9 }
    },
    "businessIntelligence": {
      "painPoints": [{ "issue": "string", "priority": "string", "confidence": 0.8 }],
      "opportunities": [{ "description": "string", "potential": "high/medium/low", "confidence": 0.7 }],
      "recentDevelopments": [{ "event": "string", "date": "string", "impact": "string", "confidence": 0.9 }]
    },
    "decisionMaking": {
      "process": { "steps": ["string"], "timeline": "string", "confidence": 0.8 },
      "stakeholders": [{ "role": "string", "influence": "high/medium/low", "confidence": 0.7 }],
      "budgetCycle": { "period": "string", "estimate": "string", "confidence": 0.6 }
    },
    "contactEnhancement": {
      "additionalContacts": [{ "name": "string", "role": "string", "contact": "string", "confidence": 0.8 }],
      "socialProfiles": [{ "platform": "string", "url": "string", "confidence": 0.9 }],
      "background": { "experience": ["string"], "education": ["string"], "confidence": 0.7 }
    },
    "salesIntelligence": {
      "vendors": [{ "name": "string", "product": "string", "confidence": 0.8 }],
      "contracts": [{ "type": "string", "renewal": "string", "confidence": 0.7 }],
      "purchaseHistory": { "frequency": "string", "average": "string", "confidence": 0.6 },
      "preferences": { "communication": "string", "service": "string", "confidence": 0.8 }
    }
  },
  "metadata": {
    "lastEnriched": "ISO date string",
    "overallConfidence": 0.8,
    "dataQuality": "high/medium/low",
    "sourcesUsed": ["string"]
  }
}

Rules:
- Preserve all original data exactly
- Use null for unknown values
- Set realistic confidence scores
- Include source/inference type for each data point
- Clean and normalize all fields`;

    try {
      // Use the new returnJson option with appropriate settings
      return await this.generateContent(prompt, { 
        returnJson: true,
        temperature: 0.2, // Lower temperature for more consistent structure
        maxTokens: 2000   // Increase token limit for detailed enrichment
      });
    } catch (error) {
      console.error('Lead enrichment error:', error);
      throw new Error('Failed to enrich lead data: ' + error.message);
    }
  }


}
