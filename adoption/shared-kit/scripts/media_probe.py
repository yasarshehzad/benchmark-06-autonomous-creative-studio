#!/usr/bin/env python3
"""Probe video/audio media with ffprobe + optional EBU R128 loudness. Usage: python3 scripts/media_probe.py <files...> [--json out.json]"""
import sys, subprocess, json, os, re
def probe(path):
    cmd = ['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path]
    d = json.loads(subprocess.check_output(cmd, text=True))
    v = next((s for s in d['streams'] if s.get('codec_type') == 'video'), None)
    a = next((s for s in d['streams'] if s.get('codec_type') == 'audio'), None)
    r = {'file': path, 'bytes': os.path.getsize(path), 'duration_s': round(float(d['format'].get('duration', 0)), 3), 'format': d['format'].get('format_name'), 'bitrate_kbps': round(float(d['format'].get('bit_rate', 0)) / 1000, 1)}
    if v:
        r['video'] = {'codec': v.get('codec_name'), 'profile': v.get('profile'), 'width': v.get('width'), 'height': v.get('height'), 'fps': v.get('r_frame_rate'), 'nb_frames': v.get('nb_frames'), 'pix_fmt': v.get('pix_fmt'), 'duration_s': round(float(v.get('duration', 0)), 3)}
    if a:
        r['audio'] = {'codec': a.get('codec_name'), 'sample_rate': a.get('sample_rate'), 'channels': a.get('channels'), 'duration_s': round(float(a.get('duration', 0)), 3), 'bitrate_kbps': round(float(a.get('bit_rate', 0)) / 1000, 1)}
        try:
            p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, timeout=60)
            tail = p.stderr[-4000:]
            I = re.findall(r'I:\s*(-?[\d.]+) LUFS', tail); LRA = re.findall(r'LRA:\s*(-?[\d.]+) LU', tail); TP = re.findall(r'Peak:\s*(-?[\d.]+) dBFS', tail)
            r['loudness'] = {'integrated_lufs': float(I[-1]) if I else None, 'lra_lu': float(LRA[-1]) if LRA else None, 'true_peak_dbfs': float(TP[-1]) if TP else None}
        except Exception as e: r['loudness'] = {'error': str(e)}
    return r
def main():
    args = sys.argv[1:]; out = None
    if '--json' in args:
        i = args.index('--json'); out = args[i+1]; args = args[:i] + args[i+2:]
    rows = [probe(p) for p in args]
    txt = json.dumps(rows if len(rows) > 1 else rows[0], indent=2)
    if out: os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); open(out, 'w').write(txt)
    print(txt)
if __name__ == '__main__': main()
