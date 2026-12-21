import { requiredEnv } from './environment';

export const geminiApiKey = () => requiredEnv('GEMINI_API_KEY');
export const geminiModel = () => requiredEnv('GEMINI_MODEL');
