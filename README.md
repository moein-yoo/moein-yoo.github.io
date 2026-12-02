# Moein Yousefinia: personal website

Source for [moein-yoo.github.io](https://moein-yoo.github.io), my personal site: RF and analog circuits, semiconductor devices, and cryogenic CMOS.

The main site is drawn as an engineering schematic. Two alternate, more playful views of the same content live under `/fun/`:

- [Die Shot](https://moein-yoo.github.io/fun/die-shot/): zoom into a chip die under a microscope.
- [Datasheet](https://moein-yoo.github.io/fun/datasheet/): my CV as an IC datasheet.

## Structure

```text
.
├── index.html                 # main site (Schematic)
├── assets/images/profile.jpg
├── fun/die-shot/              # Die Shot view
├── fun/datasheet/             # Datasheet view
├── robots.txt
└── sitemap.xml
```

Each page is a single self-contained HTML file (inline CSS and vanilla JavaScript, no build step, no dependencies).

## Local preview

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Contact

[moein.yoo@gmail.com](mailto:moein.yoo@gmail.com) · [GitHub](https://github.com/moein-yoo) · [LinkedIn](https://www.linkedin.com/in/moein-yousefinia-335269284)
