/**
 * Caption Templates for Shortsy
 * Pre-designed caption styles for social media shorts
 */

export interface CaptionTemplate {
  id: string;
  name: string;
  description: string;
  style: string; // FFmpeg ASS subtitle style
}

export const CAPTION_TEMPLATES: Record<string, CaptionTemplate> = {
  // 1. Classic Bold (Default - TikTok/Instagram style)
  classic: {
    id: 'classic',
    name: 'Classic Bold',
    description: 'Bold white text with black outline - perfect for TikTok and Instagram',
    style: "FontName=Arial,FontSize=28,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=3,Shadow=2,MarginV=50,Alignment=2"
  },

  // 2. Modern Minimal
  minimal: {
    id: 'minimal',
    name: 'Modern Minimal',
    description: 'Clean, minimalist design with subtle shadow',
    style: "FontName=Helvetica,FontSize=24,Bold=0,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=1,Shadow=1,MarginV=40,Alignment=2"
  },

  // 3. Neon Glow
  neon: {
    id: 'neon',
    name: 'Neon Glow',
    description: 'Vibrant neon text with glowing effect',
    style: "FontName=Arial,FontSize=30,Bold=1,PrimaryColour=&H0000FFFF,OutlineColour=&H00FF00FF,Outline=4,Shadow=3,MarginV=50,Alignment=2"
  },

  // 4. YouTube Style
  youtube: {
    id: 'youtube',
    name: 'YouTube Style',
    description: 'YouTube-inspired captions with semi-transparent background',
    style: "FontName=Arial,FontSize=26,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H80000000,Outline=2,Shadow=1,MarginV=45,Alignment=2"
  },

  // 5. Retro Pop
  retro: {
    id: 'retro',
    name: 'Retro Pop',
    description: 'Bold retro style with thick outline',
    style: "FontName=Impact,FontSize=32,Bold=1,PrimaryColour=&H0000FFFF,OutlineColour=&H00FF0000,Outline=5,Shadow=2,MarginV=55,Alignment=2"
  },

  // 6. Elegant Serif
  elegant: {
    id: 'elegant',
    name: 'Elegant Serif',
    description: 'Sophisticated serif font for professional content',
    style: "FontName=Georgia,FontSize=24,Bold=0,Italic=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,Shadow=2,MarginV=40,Alignment=2"
  },

  // 7. Gaming RGB
  gaming: {
    id: 'gaming',
    name: 'Gaming RGB',
    description: 'RGB-style captions for gaming content',
    style: "FontName=Arial,FontSize=28,Bold=1,PrimaryColour=&H0000FF00,OutlineColour=&H00FF0000,Outline=4,Shadow=3,MarginV=50,Alignment=2"
  },

  // 8. Soft Pastel
  pastel: {
    id: 'pastel',
    name: 'Soft Pastel',
    description: 'Gentle pastel colors for lifestyle content',
    style: "FontName=Arial,FontSize=26,Bold=0,PrimaryColour=&H00FFE4E1,OutlineColour=&H00DDA0DD,Outline=2,Shadow=2,MarginV=45,Alignment=2"
  }
};

/**
 * Get caption template by ID
 */
export function getCaptionTemplate(templateId: string): CaptionTemplate {
  return CAPTION_TEMPLATES[templateId] || CAPTION_TEMPLATES.classic;
}

/**
 * Get all available templates
 */
export function getAllTemplates(): CaptionTemplate[] {
  return Object.values(CAPTION_TEMPLATES);
}

