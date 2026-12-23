"""Convert the bundled full variable Outfit font to WOFF2 for local testing.

Run from the SDK repository with fonttools[woff] installed. Keep the original
TTF fallback. Review and commit the generated asset and stylesheet together;
this script is not a production build dependency.
"""
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools.ttLib import TTFont


UI = Path(__file__).resolve().parents[1]
FONTS = UI / "src" / "assets" / "fonts"
CSS = UI / "src" / "styles" / "fonts.css"
STEM = "Outfit-VariableFont_wght"
OLD = f'src: url("../assets/fonts/{STEM}.ttf")\n    format("truetype");'
NEW = (
    f'src: url("../assets/fonts/{STEM}.woff2") format("woff2"),\n'
    f'    url("../assets/fonts/{STEM}.ttf") format("truetype");'
)


def signature(font):
    return (
        font.getGlyphOrder(),
        font.getBestCmap(),
        dict(font["hmtx"].metrics),
        [(axis.axisTag, axis.minValue, axis.defaultValue, axis.maxValue)
         for axis in font["fvar"].axes],
        {tag for tag in font.keys() if tag != "GlyphOrder"},
    )


def main():
    css = CSS.read_bytes().decode("utf-8")
    # Accommodate Windows checkouts without changing existing line endings.
    newline = "\r\n" if "\r\n" in css else "\n"
    old, new = OLD.replace("\n", newline), NEW.replace("\n", newline)
    if css.count(new) == 1:
        updated = css
    elif css.count(old) == 1:
        updated = css.replace(old, new)
    else:
        raise RuntimeError("Unexpected Outfit font source; review fonts.css")
    source = FONTS / f"{STEM}.ttf"
    output = FONTS / f"{STEM}.woff2"
    with TemporaryDirectory(prefix="outfit-woff2-", dir=FONTS) as staging:
        target = Path(staging) / output.name
        with TTFont(source, recalcTimestamp=False) as font:
            expected = signature(font)
            if not any(a[0] == "wght" and a[1] == 100 and a[3] == 900
                       for a in expected[3]):
                raise RuntimeError("Unexpected weight axis")
            font.flavor = "woff2"
            font.save(target)
        with TTFont(target) as converted:
            if converted.flavor != "woff2" or signature(converted) != expected:
                raise RuntimeError("WOFF2 glyph, metric, table or variable-axis validation failed")
        if target.stat().st_size >= source.stat().st_size:
            raise RuntimeError("WOFF2 did not reduce file size")
        print(f"Outfit: {source.stat().st_size:,} -> {target.stat().st_size:,} bytes")
        target.replace(output)
        if updated != css:
            staged_css = CSS.with_suffix(".css.woff2.tmp")
            staged_css.write_bytes(updated.encode("utf-8"))
            staged_css.replace(CSS)
    print("WOFF2 ready; original TTF fallback and weight range retained.")
    print("Review both files, run SDK tests and test locally before publishing.")


if __name__ == "__main__":
    main()
