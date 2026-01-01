#!/usr/bin/env python3
"""
Python script to burn captions into video clips using FFmpeg
Alternative to the TypeScript implementation for more control over subtitle styling
"""

import sys
import subprocess
import json
from pathlib import Path

def create_ass_file(captions, output_path):
    """
    Create an ASS (Advanced SubStation Alpha) file with custom styling
    """
    # ASS header with custom styling
    ass_content = """[Script Info]
Title: Shortsy Captions
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.601

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,10,10,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    # Add caption events
    for caption in captions:
        start_time = format_ass_time(caption['start'])
        end_time = format_ass_time(caption['end'])
        text = caption['text'].replace('\n', '\\N')
        ass_content += f"Dialogue: 0,{start_time},{end_time},Default,,0,0,0,,{text}\n"

    # Write to file
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(ass_content)
    
    print(f"✅ ASS subtitle file created: {output_path}")
    return output_path

def format_ass_time(seconds):
    """
    Format seconds to ASS time format (H:MM:SS.CC)
    """
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    centisecs = int((seconds % 1) * 100)
    return f"{hours}:{minutes:02d}:{secs:02d}.{centisecs:02d}"

def burn_subtitles(video_path, subtitle_path, output_path):
    """
    Burn ASS subtitles into video using FFmpeg
    """
    # Escape path for FFmpeg filter
    escaped_sub = str(subtitle_path).replace('\\', '/').replace(':', '\\:')
    
    cmd = [
        'ffmpeg',
        '-i', video_path,
        '-vf', f"ass='{escaped_sub}'",
        '-c:a', 'copy',
        '-preset', 'fast',
        '-y',
        output_path
    ]
    
    print(f"🎬 Burning subtitles into video...")
    result = subprocess.run(cmd, capture_output=True, text=True)
    
    if result.returncode == 0:
        print(f"✅ Subtitles burned successfully: {output_path}")
        return output_path
    else:
        print(f"❌ Error burning subtitles: {result.stderr}")
        sys.exit(1)

def main():
    if len(sys.argv) < 4:
        print("Usage: burn_subs.py <video_path> <captions_json> <output_path>")
        sys.exit(1)
    
    video_path = sys.argv[1]
    captions_json = sys.argv[2]
    output_path = sys.argv[3]
    
    # Load captions
    with open(captions_json, 'r') as f:
        captions = json.load(f)
    
    # Create ASS file
    ass_path = Path(output_path).with_suffix('.ass')
    create_ass_file(captions, ass_path)
    
    # Burn subtitles
    burn_subtitles(video_path, ass_path, output_path)
    
    # Cleanup
    ass_path.unlink()
    Path(captions_json).unlink()

if __name__ == '__main__':
    main()

