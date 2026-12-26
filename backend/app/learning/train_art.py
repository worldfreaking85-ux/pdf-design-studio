"""Fit print accents and measure column feet from approved full-page JPEGs."""
from pathlib import Path
import argparse
import json
import numpy as np
from PIL import Image
from sklearn.cluster import KMeans


def extract(path):
    with Image.open(path) as image:
        pixels = np.asarray(image.convert("RGB").resize((600, 920)), dtype=float)
    # Exclude margins and the registration marks along the bottom edge.
    body = pixels[120:892, 24:-24]
    ink = body.min(axis=2) < 175
    gaps = []
    for col in np.hsplit(ink, 6):
        lines = np.flatnonzero(col.mean(axis=1) > .08)
        if lines.size:
            gaps.append(float((len(col) - lines[-1] - 1) / len(col)))
    return body[::2, ::2].reshape(-1, 3), gaps


def train(files):
    pages = [extract(p) for p in files]
    pixels = np.concatenate([p for p, _ in pages])
    r, g, b = pixels.T
    colors = {}
    for name, mask in [('warm', (r > g+64) & (r > b+48)), ('cool', (b > r+55) & (b > g+20))]:
        group = pixels[mask]
        if len(group) < 50:
            raise ValueError(f'Not enough {name} pixels')
        fit = KMeans(n_clusters=4, n_init=5, random_state=7).fit(group)
        rgb = fit.cluster_centers_[np.bincount(fit.labels_).argmax()]
        # Darken until the ink contrasts with white and pale paper tints.
        while np.dot(((rgb / 255 + .055) / 1.055) ** 2.4, [.2126,.7152,.0722]) > .14:
            rgb *= .95
        colors[name] = '#' + ''.join(f'{v:02x}' for v in rgb.round().astype(int))
    gaps = [g for _, values in pages for g in values]
    return dict(pages=len(files), footTarget=round(float(np.quantile(gaps, .8)), 4), **colors)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    args = parser.parse_args()
    files = sorted(args.folder.glob('*.jpg'))
    if not files:
        parser.error('Expected full-page .jpg files')
    model = train(files)
    print(model)
    Path(__file__).with_name('art.json').write_text(json.dumps(model, indent=2)+'\n', encoding='utf8')
