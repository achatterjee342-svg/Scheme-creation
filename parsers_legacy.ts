
import { GoogleGenAI, Type } from "@google/genai";
import { GeminiParsedScheme } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const slabSchema = {
  type: Type.OBJECT,
  properties: {
    condition: { type: Type.NUMBER, description: "Quantity or amount trigger value" },
    discount: { type: Type.NUMBER, description: "Numeric discount value" },
    isCash: { type: Type.BOOLEAN, description: "True if 'Rs.' is in the discount" },
    unit: { type: Type.STRING, description: "Unit: PC, CS, Set, Case, Rs" }
  },
  required: ["condition", "discount", "isCash", "unit"],
};

const channelSchema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING },
    applyincases: { type: Type.NUMBER, description: "2 for CS/Case, 0 otherwise" },
    slabs: { type: Type.ARRAY, items: slabSchema }
  },
  required: ["text", "applyincases", "slabs"]
};

const responseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      channels: {
        type: Type.OBJECT,
        properties: {
          Base: channelSchema,
          Ret: channelSchema,
          WS: channelSchema,
          Rural: channelSchema,
          Sub: channelSchema,
          Vikas: channelSchema
        },
        required: ["Base", "Ret", "WS", "Rural", "Sub", "Vikas"]
      },
      hasAdditionalChannels: { type: Type.BOOLEAN, description: "True if text contains non-base channel data" }
    },
    required: ["channels", "hasAdditionalChannels"]
  }
};

export const parseSchemeBatch = async (texts: string[]): Promise<GeminiParsedScheme[]> => {
  if (texts.length === 0) return [];
  
  try {
    const prompt = `Act as an FMCG MDM Analyst. Extract schemes ONLY for the following channels: Base, Ret, WS, Rural, Sub, Vikas.
    
    STRICT CONSTRAINT: 
    - DO NOT extract any data related to the "VAN" channel. 
    - If the input text mentions "VAN", "VAN Scheme", or "VAN only", you MUST IGNORE it completely. 
    - DO NOT include "VAN" in any of the channel text descriptions.
    - The system will NOT take any VAN schemes. Omitting them is mandatory.

    RULES:
    1. Detect if the text ONLY describes a Base scheme. If so, hasAdditionalChannels = false.
    2. Extract multi-slabs if present for the allowed 6 channels.
    3. Triggers: If unit is 'CS' or 'Case', applyincases = 2. Otherwise 0.
    4. Sku vs Cash: If discount uses 'Rs.', mark isCash = true.
    
    Input:
    ${texts.map((t, i) => `${i + 1}. "${t}"`).join('\n')}`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("Gemini Parsing Failure:", error);
    throw error;
  }
};
