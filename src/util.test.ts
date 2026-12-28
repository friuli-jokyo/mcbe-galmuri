import assert from "node:assert/strict";
import { test } from "node:test";
import { Bitmap, Font } from "bdfparser";
import { cropBitmap, generateGridFontImage } from "./util";

const fontSource = `STARTFONT 2.1
FONT test
SIZE 4 75 75
FONTBOUNDINGBOX 4 4 0 0
STARTPROPERTIES 2
FONT_ASCENT 4
FONT_DESCENT 0
ENDPROPERTIES
CHARS 2
STARTCHAR A
ENCODING 65
SWIDTH 1000 0
DWIDTH 4 0
BBX 2 2 1 1
BITMAP
C0
40
ENDCHAR
STARTCHAR B
ENCODING 66
SWIDTH 1000 0
DWIDTH 4 0
BBX 5 5 0 0
BITMAP
F8
F8
F8
F8
F8
ENDCHAR
ENDFONT`;

async function* fontLines() {
    yield* fontSource.split("\n");
}

async function createFont() {
    return new Font().load_filelines(fontLines());
}

function hasVisiblePixels(canvas: ReturnType<typeof generateGridFontImage>, x = 0) {
    assert.ok(canvas);
    const { data } = canvas.getContext("2d").getImageData(x, 0, 4, 4);
    return data.some((_, index) => index % 4 === 3 && data[index] !== 0);
}

test("cropBitmap removes blank margins and preserves both foreground colors", () => {
    const bitmap = new Bitmap([
        "00000",
        "00100",
        "01200",
        "00000",
        "00000"
    ]);

    const cropped = cropBitmap(bitmap);

    assert.deepEqual(cropped.bindata, ["01", "12"]);
    assert.equal(cropped.width(), 2);
    assert.equal(cropped.height(), 2);
});

test("generateGridFontImage renders in-range glyphs in a 16-by-16 grid", async () => {
    const font = await createFont();
    const canvas = generateGridFontImage(font, [[65, 66]]);

    assert.ok(canvas);
    assert.equal(canvas.width, 64);
    assert.equal(canvas.height, 64);
    assert.equal(hasVisiblePixels(canvas), true);
    assert.equal(hasVisiblePixels(canvas, 4), false);
});

test("generateGridFontImage returns null when no glyph can be rendered", async () => {
    const font = await createFont();

    assert.equal(generateGridFontImage(font, [[66]]), null);
    assert.equal(generateGridFontImage(font, [[67]]), null);
});
