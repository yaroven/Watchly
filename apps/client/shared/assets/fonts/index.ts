import localFont from "next/font/local";

const poppins = localFont({
  src: [
    { path: "./files/poppins-latin-300-normal.woff2", weight: "300" },
    { path: "./files/poppins-latin-400-normal.woff2", weight: "400" },
    { path: "./files/poppins-latin-500-normal.woff2", weight: "500" },
    { path: "./files/poppins-latin-600-normal.woff2", weight: "600" },
    { path: "./files/poppins-latin-700-normal.woff2", weight: "700" },
  ],
  display: "swap",
  adjustFontFallback: false,
});

const poppinsExtended = localFont({
  src: [
    { path: "./files/poppins-latin-ext-300-normal.woff2", weight: "300" },
    { path: "./files/poppins-latin-ext-400-normal.woff2", weight: "400" },
    { path: "./files/poppins-latin-ext-500-normal.woff2", weight: "500" },
    { path: "./files/poppins-latin-ext-600-normal.woff2", weight: "600" },
    { path: "./files/poppins-latin-ext-700-normal.woff2", weight: "700" },
  ],
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
  display: "swap",
  preload: false,
});

const fredoka = localFont({ src: "./files/fredoka-latin-wght-normal.woff2", weight: "300 700", display: "swap" });

const anton = localFont({ src: "./files/anton-latin-400-normal.woff2", weight: "400", display: "swap", preload: false });

const alumniSans = localFont({
  src: "./files/alumni-sans-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const alumniSansCyrillic = localFont({
  src: "./files/alumni-sans-cyrillic-wght-normal.woff2",
  weight: "100 900",
  declarations: [{ prop: "unicode-range", value: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116" }],
  display: "swap",
  preload: false,
});

const families = (...fonts: { style: { fontFamily: string } }[]) => fonts.map((font) => font.style.fontFamily).join(", ");

export const fontVariables = {
  "--font-body": families(poppins, poppinsExtended),
  "--font-heading": families(fredoka),
  "--font-display": `${families(anton)}, Impact, "Arial Narrow", sans-serif`,
  "--font-tagline": `${families(alumniSans, alumniSansCyrillic)}, "Arial Narrow", sans-serif`,
} as React.CSSProperties;
