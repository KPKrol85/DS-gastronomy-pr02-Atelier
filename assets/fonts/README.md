# Font licensing and provenance

This directory contains the third-party typefaces retained by Atelier No.02.
All of them are licensed under the **SIL Open Font License, Version 1.1**.
The license text and the copyright notices are stored beside the binaries in
[`OFL-1.1.txt`](OFL-1.1.txt).

These fonts are **not** covered by the project's proprietary license.
[`LICENSE.md`](../../LICENSE.md) applies only to material owned by the rights
holder and neither replaces nor relicenses the font software described here.

## Inventory

Only the four variable files are referenced by `css/base/typography.css` and
included in the production package. The build ships them with `OFL-1.1.txt` and
[`THIRD-PARTY-NOTICES.md`](../../THIRD-PARTY-NOTICES.md).

| File | Weight | Subset | Production |
| --- | --- | --- | --- |
| `montserrat-vari-latin.woff2` | 100–900 | `latin` | yes |
| `montserrat-vari-latin-ext.woff2` | 100–900 | `latin-ext` | yes |
| `playfair-display-vari-latin.woff2` | 400–900 | `latin` | yes |
| `playfair-display-vari-latin-ext.woff2` | 400–900 | `latin-ext` | yes |
| `montserrat-400-latin.woff2` | 400 | `latin` | no |
| `montserrat-700-latin.woff2` | 700 | `latin` | no |
| `lato-400-latin.woff2` | 400 | `latin` | no |
| `lato-700-latin.woff2` | 700 | `latin` | no |

## Embedded metadata

Read from the `name`, `head` and `OS/2` tables of the retained files. Every file
has `fsType` 0 (installable embedding).

| Family | Copyright | Version | Vendor ID | License URL |
| --- | --- | --- | --- | --- |
| Montserrat | `Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat)` | 9.000 | `ULA` | <https://openfontlicense.org> |
| Playfair Display | `Copyright 2017 The Playfair Display Project Authors (https://github.com/clauseggers/Playfair-Display), with Reserved Font Name "Playfair Display".` | 1.203 | `FTH` | <http://scripts.sil.org/OFL> |
| Lato | `Copyright (c) 2010-2011 by tyPoland Lukasz Dziedzic with Reserved Font Name "Lato". Licensed under the SIL Open Font License, Version 1.1.` | 1.104 | `tyPL` | <http://scripts.sil.org/OFL> |

Montserrat declares no Reserved Font Name.

## Provenance

On 2026-12-23 all eight files were byte-identical to the files served by Google
Fonts under `https://fonts.gstatic.com/s/`.

| File | Google Fonts directory | SHA-256 |
| --- | --- | --- |
| `montserrat-vari-latin.woff2` | `montserrat/v31` | `06b16db7a969135d48d38c49183be7fb88d4452e2a3011957c7851941f4e4879` |
| `montserrat-vari-latin-ext.woff2` | `montserrat/v31` | `54d9a78b7ff60b689ad9f3017ffac8547b5d871afec733f6c1c3ae36577ee504` |
| `playfair-display-vari-latin.woff2` | `playfairdisplay/v40` | `e0c764a8e9e1cce92163c55bac4b2ad6cd4cf8c696ce2289ab5c41565e65b7e2` |
| `playfair-display-vari-latin-ext.woff2` | `playfairdisplay/v40` | `42898ad49a6b23f32b109243e1df596edf831015ed685f429e4dafbb181d599d` |
| `montserrat-400-latin.woff2` | `montserrat/v31` | `e66bcd2761ab6924b25ce70dafe10e57a39193c4fea1516730bd9cb5240af6c8` |
| `montserrat-700-latin.woff2` | `montserrat/v31` | `f9d9e65b15372cebcafc3acd1e664a564c5c4b23278de4d5760de9a13c530371` |
| `lato-400-latin.woff2` | `lato/v25` | `918b7dc3e2e2d015c16ce08b57bcb64d2253bafc1707658f361e72865498e537` |
| `lato-700-latin.woff2` | `lato/v25` | `c447dd7677b419db7b21dbdfc6277c7816a913ffda76fd2e52702df538de0e49` |

The Google Fonts repository publishes the
[Montserrat](https://github.com/google/fonts/blob/main/ofl/montserrat/OFL.txt),
[Playfair Display](https://github.com/google/fonts/blob/main/ofl/playfairdisplay/OFL.txt) and
[Lato](https://github.com/google/fonts/blob/main/ofl/lato/OFL.txt) families under
the OFL 1.1.

## Limitations

- The repository does not record the original download channel, tool or date.
  Byte identity establishes the origin of the files, not how they were obtained.
- Directory versions such as `v31` belong to the Google Fonts service, not to the
  fonts themselves.
- The Montserrat and Lato copyright lines currently published by Google Fonts
  differ from the embedded ones. `OFL-1.1.txt` reproduces the notices embedded in
  the retained files.
- The license text in `OFL-1.1.txt` matches the Google Fonts copy for Montserrat,
  with one trailing space and the final line ending normalized. The Playfair
  Display and Lato copies differ only in the FAQ address.
