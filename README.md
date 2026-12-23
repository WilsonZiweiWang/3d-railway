# 3D Railway Maps

Interactive 3D maps of the rail networks of mainland China, Hong Kong, Macau,
Taiwan and Japan. Choose a map from the selector.

**Live map: https://wilsonziweiwang.github.io/3d-railway/**

![The whole map with the layer controls](screenshots/overview.jpg)

**Layers pulled apart**

![Side view with each type of rail on its own layer](screenshots/layers.jpg)

**Yangtze River Delta**

![High-speed, conventional and metro lines around Shanghai](screenshots/yangtze-delta.jpg)

## China

- High-speed rail corridors
- Intercity and suburban lines
- Fast and conventional lines shared with freight
- Lines under construction
- Metro and tram lines in 50 cities

Network as of December 2026. Stations are positioned by hand. Across all
layers, lines that reliably match OpenStreetMap track use simplified routes
generated [offline](tools/china/README.md). The browser loads these from
`data/china/routes.js` after `data/china/map.js`. Other lines keep their
approximate, hand-drawn routes.

## Japan

- Shinkansen, JR and private railways
- Metro, tram and light-rail systems
- Lines under construction

The map compares routes from Japan's Ministry of Land, Infrastructure,
Transport and Tourism with OpenStreetMap. Its Sources panel explains how each
route was chosen and lists the data credits. The map shows 559 operating or
suspended lines and 9,041 stations, as of 19 December 2026.

![Japan's railway network, layers and key figures](screenshots/japan.png)

## Using the map

- Drag to orbit, scroll to zoom, right-drag to pan, double-click to centre.
- Switch layers and individual cities on or off, or pull the layers apart.
- Fly to a region, province or city to see its key figures.
- Pick a line from the list to find it on the map.
- Change the language at the top right: English, 中文 (Chinese) or 日本語 (Japanese).

## Running it locally

There is no build step. Keep the whole folder together, because `index.html`
loads the files in `js/`, `lang/` and `data/`. Then open `index.html` in a
browser, or serve the folder:

```sh
python -m http.server 8000
```

Then visit http://localhost:8000. An internet connection is needed because the
page loads [three.js](https://threejs.org/) and a web font from public CDNs.

## Accuracy

These are schematic maps, not survey maps. Station positions and routes are
approximate. China's province and region boundaries are simplified from
[Apache ECharts](https://echarts.apache.org/) map data and are not authoritative,
especially along disputed borders. Japan's routes are compared with track data
from the Ministry of Land, Infrastructure, Transport and Tourism and
OpenStreetMap; when the sources disagree, the route-selection method cannot
establish which one is right. Japan's administrative outlines are simplified,
and disputed islands are not shown. Japan's displayed route lengths are
measured from the drawn geometry, not official operating distances; shared
track is generally drawn once. Japanese and Chinese text has not been
reviewed by native speakers.

The sources for each map are listed under **Sources** at the bottom of that
map. Both maps use data from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
available under the [Open Database Licence (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).

## Contributing

Corrections and missing lines are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) for the code. Third-party material, including three.js, the web
font and boundary data derived from Apache ECharts, keeps its own license.
OpenStreetMap data for both maps is licensed separately under the ODbL.
