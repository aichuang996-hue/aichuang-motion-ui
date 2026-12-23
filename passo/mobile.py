"""以 2160×3840 的竖屏母版生成手机分享版，原样保留 AAC 声音。"""

import argparse
import os
import subprocess
from pathlib import Path


def main():
    arg = argparse.ArgumentParser()
    arg.add_argument("master", type=Path)
    arg.add_argument("target", type=Path)
    args = arg.parse_args()
    from verify import metadata

    if metadata(args.master) != (2160, 3840):
        raise SystemExit("需要竖屏 4K 母版")
    subprocess.run(
        [
            os.environ.get("FFMPEG", "ffmpeg"),
            "-nostdin",
            "-n",
            "-hide_banner",
            "-loglevel",
            "warning",
            "-threads",
            "4",
            "-i",
            str(args.master),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-map_metadata",
            "0",
            "-c:a",
            "copy",
            "-vf",
            "scale=1080:1920:flags=lanczos+accurate_rnd:out_color_matrix=bt709:out_range=tv,setsar=1",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-preset",
            "slow",
            "-threads",
            "6",
            "-g",
            "120",
            "-crf",
            "16",
            "-profile:v",
            "high",
            "-level:v",
            "4.2",
            "-maxrate",
            "23M",
            "-bufsize",
            "46M",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-colorspace",
            "bt709",
            "-bsf:v",
            "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0",
            "-video_track_timescale",
            "60000",
            "-movie_timescale",
            "60000",
            "-movflags",
            "+faststart",
            str(args.target),
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
